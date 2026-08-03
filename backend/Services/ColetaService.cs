using EcoConecta.Api.Infrastructure;
using EcoConecta.Api.Models.Dtos;
using EcoConecta.Api.Models.Entities;
using EcoConecta.Api.Repositories;

namespace EcoConecta.Api.Services;

public interface IColetaService
{
    Task<ColetaDto> CreateAsync(int residenteId, CreateColetaRequest request, CancellationToken ct = default);
    Task<ColetaDto> GetByIdAsync(int coletaId, int userId, string role, CancellationToken ct = default);
    Task<PagedResult<ColetaDto>> ListAsync(ColetaFilter filter, int userId, string role, CancellationToken ct = default);
    Task<PagedResult<ColetaDto>> ListMuralAsync(ColetaFilter filter, CancellationToken ct = default);
    Task<ColetaDto> AcceptAsync(int coletaId, int coletorId, CancellationToken ct = default);
    Task<ColetaDto> CompleteAsync(int coletaId, int coletorId, CompleteColetaRequest request, CancellationToken ct = default);
    Task<ColetaDto> CancelAsync(int coletaId, int residenteId, CancelColetaRequest request, CancellationToken ct = default);
    Task<ColetaDto> RateAsync(int coletaId, int residenteId, RateColetaRequest request, CancellationToken ct = default);
}

public sealed class ColetaService(
    IColetaRepository coletas,
    IUserRepository users,
    IMaterialRepository materials,
    INotificationRepository notifications,
    ILogger<ColetaService> logger) : IColetaService
{
    private static readonly string[] Volumes = ["Pequeno", "Medio", "Grande"];
    private static readonly string[] Periods = ["Manha", "Tarde", "Noite"];

    public async Task<ColetaDto> CreateAsync(int residenteId, CreateColetaRequest request, CancellationToken ct = default)
    {
        var residente = await users.GetByIdAsync(residenteId, ct)
            ?? throw AppException.NotFound("Usuario nao encontrado.");

        if (!Volumes.Contains(request.VolumeCategory))
            throw AppException.BadRequest("Volume invalido.");

        if (!Periods.Contains(request.ScheduledPeriod))
            throw AppException.BadRequest("Periodo invalido.");

        var today = DateOnly.FromDateTime(DateTime.Now);
        if (request.ScheduledDate < today)
            throw AppException.BadRequest("Escolha uma data a partir de hoje.");

        if (request.ScheduledDate > today.AddMonths(3))
            throw AppException.BadRequest("A data deve estar dentro dos proximos 3 meses.");

        var validMaterialIds = await materials.FilterExistingIdsAsync(request.MaterialIds, ct);
        if (validMaterialIds.Count == 0)
            throw AppException.BadRequest("Selecione ao menos um material valido.");

        // Endereco alternativo e opcional: por padrao usamos o do cadastro do residente.
        var address = request.PickupAddress;

        var coleta = new Coleta
        {
            ResidenteId = residenteId,
            VolumeCategory = request.VolumeCategory,
            Observations = string.IsNullOrWhiteSpace(request.Observations) ? null : request.Observations.Trim(),
            ScheduledDate = request.ScheduledDate,
            ScheduledPeriod = request.ScheduledPeriod,
            PickupStreet = address?.Street.Trim() ?? residente.AddressStreet,
            PickupNumber = address?.Number.Trim() ?? residente.AddressNumber,
            PickupComplement = address?.Complement?.Trim() ?? residente.AddressComplement,
            PickupNeighborhood = address?.Neighborhood.Trim() ?? residente.AddressNeighborhood,
            PickupZipCode = address is null ? residente.AddressZipCode : UserMapper.NormalizeZipCode(address.ZipCode),
            PickupCity = address?.City.Trim() ?? residente.AddressCity
        };

        var id = await coletas.CreateAsync(coleta, validMaterialIds, ct);
        logger.LogInformation("Coleta {ColetaId} criada pelo residente {UserId}", id, residenteId);

        await NotifyColetoresDaRegiaoAsync(id, coleta, ct);

        return await LoadDtoAsync(id, ct);
    }

    public async Task<ColetaDto> GetByIdAsync(int coletaId, int userId, string role, CancellationToken ct = default)
    {
        var row = await coletas.GetByIdAsync(coletaId, ct)
            ?? throw AppException.NotFound("Coleta nao encontrada.");

        EnsureCanView(row, userId, role);
        return await BuildDtoAsync(row, ct);
    }

    public async Task<PagedResult<ColetaDto>> ListAsync(ColetaFilter filter, int userId, string role, CancellationToken ct = default)
    {
        // RN-05/RN-06: o escopo e imposto aqui, nao confiamos no filtro que chega do cliente.
        switch (role)
        {
            case UserRoles.Residente:
                filter.ResidenteId = userId;
                filter.ColetorId = null;
                filter.OnlyUnassigned = false;
                break;
            case UserRoles.Coletor:
                filter.ColetorId = userId;
                filter.ResidenteId = null;
                filter.OnlyUnassigned = false;
                break;
            case UserRoles.AdminVoluntario:
                // RN-07: leitura global para auditoria.
                break;
            default:
                throw AppException.Forbidden("Perfil sem permissao para listar coletas.");
        }

        return await SearchAsync(filter, ct);
    }

    /// <summary>Mural do coletor: apenas chamados pendentes e sem dono (RN-06).</summary>
    public async Task<PagedResult<ColetaDto>> ListMuralAsync(ColetaFilter filter, CancellationToken ct = default)
    {
        filter.OnlyUnassigned = true;
        filter.Status = ColetaStatus.Pendente;
        filter.ResidenteId = null;
        filter.ColetorId = null;
        return await SearchAsync(filter, ct);
    }

    public async Task<ColetaDto> AcceptAsync(int coletaId, int coletorId, CancellationToken ct = default)
    {
        var coletor = await users.GetByIdAsync(coletorId, ct)
            ?? throw AppException.NotFound("Coletor nao encontrado.");

        if (coletor.Role != UserRoles.Coletor)
            throw AppException.Forbidden("Apenas coletores podem aceitar coletas.");

        var row = await coletas.GetByIdAsync(coletaId, ct)
            ?? throw AppException.NotFound("Coleta nao encontrada.");

        if (row.Status != ColetaStatus.Pendente)
            throw AppException.Conflict("Esta coleta ja foi aceita por outro coletor.");

        // RN-09: o aceite real acontece dentro da transacao; um dos concorrentes perde.
        if (!await coletas.TryAcceptAsync(coletaId, coletorId, ct))
            throw AppException.Conflict("Esta coleta acabou de ser aceita por outro coletor.");

        await notifications.CreateManyAsync([new Notification
        {
            UserId = row.ResId,
            Title = "Coletor a caminho!",
            Message = $"{coletor.Name} aceitou sua coleta {row.PublicCode} e vai buscar o material.",
            Type = "success",
            ColetaId = coletaId,
            Link = $"/coletas/{coletaId}"
        }], ct);

        logger.LogInformation("Coleta {ColetaId} aceita pelo coletor {UserId}", coletaId, coletorId);
        return await LoadDtoAsync(coletaId, ct);
    }

    public async Task<ColetaDto> CompleteAsync(int coletaId, int coletorId, CompleteColetaRequest request, CancellationToken ct = default)
    {
        var row = await coletas.GetByIdAsync(coletaId, ct)
            ?? throw AppException.NotFound("Coleta nao encontrada.");

        if (row.ColId != coletorId)
            throw AppException.Forbidden("Voce nao e o responsavel por esta coleta.");

        if (!ColetaStatus.CanTransition(row.Status, ColetaStatus.Concluida))
            throw AppException.Conflict($"Nao e possivel concluir uma coleta com status {row.Status}.");

        if (!await coletas.TryCompleteAsync(coletaId, coletorId, request.CollectedWeightKg, ct))
            throw AppException.Conflict("Nao foi possivel concluir a coleta. Atualize a pagina e tente de novo.");

        await notifications.CreateManyAsync([new Notification
        {
            UserId = row.ResId,
            Title = "Coleta concluida",
            Message = $"A coleta {row.PublicCode} foi finalizada. Que tal avaliar o coletor?",
            Type = "success",
            ColetaId = coletaId,
            Link = $"/coletas/{coletaId}"
        }], ct);

        return await LoadDtoAsync(coletaId, ct);
    }

    public async Task<ColetaDto> CancelAsync(int coletaId, int residenteId, CancelColetaRequest request, CancellationToken ct = default)
    {
        var row = await coletas.GetByIdAsync(coletaId, ct)
            ?? throw AppException.NotFound("Coleta nao encontrada.");

        if (row.ResId != residenteId)
            throw AppException.Forbidden("Voce so pode cancelar as suas proprias coletas.");

        // RN-05: cancelamento apenas enquanto ninguem tiver aceitado.
        if (row.Status != ColetaStatus.Pendente)
        {
            throw AppException.Conflict(row.Status == ColetaStatus.EmAndamento
                ? "Um coletor ja aceitou esta coleta. Entre em contato com ele para reagendar."
                : $"Esta coleta ja esta {row.Status.ToLowerInvariant()}.");
        }

        if (!await coletas.TryCancelAsync(coletaId, residenteId, request.Reason?.Trim(), ct))
            throw AppException.Conflict("Nao foi possivel cancelar. A coleta pode ter sido aceita agora mesmo.");

        return await LoadDtoAsync(coletaId, ct);
    }

    public async Task<ColetaDto> RateAsync(int coletaId, int residenteId, RateColetaRequest request, CancellationToken ct = default)
    {
        var row = await coletas.GetByIdAsync(coletaId, ct)
            ?? throw AppException.NotFound("Coleta nao encontrada.");

        if (row.ResId != residenteId)
            throw AppException.Forbidden("Apenas quem solicitou a coleta pode avaliar.");

        if (row.Status != ColetaStatus.Concluida || row.ColId is null)
            throw AppException.Conflict("So e possivel avaliar apos a conclusao da coleta.");

        await coletas.UpsertRatingAsync(coletaId, row.ColId.Value, residenteId, request.Score,
            string.IsNullOrWhiteSpace(request.Comment) ? null : request.Comment.Trim(), ct);

        await notifications.CreateManyAsync([new Notification
        {
            UserId = row.ColId.Value,
            Title = "Voce recebeu uma avaliacao",
            Message = $"A coleta {row.PublicCode} recebeu {request.Score} de 5 estrelas.",
            Type = request.Score >= 4 ? "success" : "info",
            ColetaId = coletaId,
            Link = $"/coletas/{coletaId}"
        }], ct);

        return await LoadDtoAsync(coletaId, ct);
    }

    // ---------------------------------------------------------------------

    private async Task<PagedResult<ColetaDto>> SearchAsync(ColetaFilter filter, CancellationToken ct)
    {
        var (rows, total) = await coletas.SearchAsync(filter, ct);
        var materialsByColeta = await LoadMaterialsAsync(rows.Select(r => r.Id), ct);

        return new PagedResult<ColetaDto>
        {
            Items = [.. rows.Select(r => UserMapper.ToDto(r, materialsByColeta.GetValueOrDefault(r.Id, [])))],
            Page = Math.Max(1, filter.Page),
            PageSize = Math.Clamp(filter.PageSize, 1, 100),
            TotalItems = total
        };
    }

    private async Task<ColetaDto> LoadDtoAsync(int coletaId, CancellationToken ct)
    {
        var row = await coletas.GetByIdAsync(coletaId, ct)
            ?? throw AppException.NotFound("Coleta nao encontrada.");
        return await BuildDtoAsync(row, ct);
    }

    private async Task<ColetaDto> BuildDtoAsync(ColetaQueryRow row, CancellationToken ct)
    {
        var map = await LoadMaterialsAsync([row.Id], ct);
        return UserMapper.ToDto(row, map.GetValueOrDefault(row.Id, []));
    }

    private async Task<Dictionary<int, List<MaterialDto>>> LoadMaterialsAsync(IEnumerable<int> ids, CancellationToken ct)
    {
        var rows = await coletas.GetMaterialsForAsync(ids, ct);

        return rows
            .GroupBy(r => r.ColetaId)
            .ToDictionary(g => g.Key, g => g.Select(r => new MaterialDto
            {
                Id = r.Id,
                Slug = r.Slug,
                Name = r.Name,
                Description = r.Description,
                Icon = r.Icon,
                ColorHex = r.ColorHex,
                IsHighValue = r.IsHighValue
            }).ToList());
    }

    private static void EnsureCanView(ColetaQueryRow row, int userId, string role)
    {
        var allowed = role switch
        {
            UserRoles.AdminVoluntario => true,                                   // RN-07
            UserRoles.Residente => row.ResId == userId,                          // RN-05
            // O coletor ve o que e dele ou o que ainda esta no mural (RN-06)
            UserRoles.Coletor => row.ColId == userId || row.Status == ColetaStatus.Pendente,
            _ => false
        };

        if (!allowed) throw AppException.Forbidden("Voce nao tem acesso a esta coleta.");
    }

    private async Task NotifyColetoresDaRegiaoAsync(int coletaId, Coleta coleta, CancellationToken ct)
    {
        var coletorIds = await users.GetColetorIdsByCityAsync(coleta.PickupCity, coleta.PickupNeighborhood, ct);
        if (coletorIds.Count == 0) return;

        var payload = coletorIds.Select(id => new Notification
        {
            UserId = id,
            Title = "Nova coleta disponivel",
            Message = $"{coleta.PickupNeighborhood} - volume {coleta.VolumeCategory.ToLowerInvariant()}. Confira no mural.",
            Type = "info",
            ColetaId = coletaId,
            Link = "/mural"
        });

        await notifications.CreateManyAsync(payload, ct);
    }
}
