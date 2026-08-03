using EcoConecta.Api.Infrastructure;
using EcoConecta.Api.Models.Dtos;
using EcoConecta.Api.Models.Entities;
using EcoConecta.Api.Repositories;

namespace EcoConecta.Api.Services;

public interface IDashboardService
{
    Task<ResidenteDashboardDto> GetResidenteAsync(int residenteId, CancellationToken ct = default);
    Task<ColetorDashboardDto> GetColetorAsync(int coletorId, CancellationToken ct = default);
    Task<AdminDashboardDto> GetAdminAsync(CancellationToken ct = default);
}

public sealed class DashboardService(
    IStatsRepository stats,
    IColetaRepository coletas,
    IUserRepository users,
    IColetaService coletaService) : IDashboardService
{
    /// <summary>
    /// Fator de conversao usado para estimar o impacto ambiental exibido nos paineis:
    /// ~1,5 kg de CO2 evitado por kg de material reciclado em vez de aterrado
    /// (media ponderada das categorias do catalogo). E uma estimativa de comunicacao,
    /// nao um numero contabil.
    /// </summary>
    private const decimal Co2FactorPerKg = 1.5m;

    public async Task<ResidenteDashboardDto> GetResidenteAsync(int residenteId, CancellationToken ct = default)
    {
        var counts = await stats.GetColetaCountsAsync(residenteId, null, ct);
        var topMaterials = await stats.GetTopMaterialsAsync(residenteId, 5, ct);

        var proximas = await coletaService.ListAsync(
            new ColetaFilter { ResidenteId = residenteId, Page = 1, PageSize = 5 },
            residenteId, UserRoles.Residente, ct);

        return new ResidenteDashboardDto
        {
            TotalColetas = counts.Total,
            Pendentes = counts.Pendente,
            EmAndamento = counts.EmAndamento,
            Concluidas = counts.Concluida,
            Canceladas = counts.Cancelada,
            TotalKgReciclado = counts.TotalKg,
            Co2EvitadoKg = Math.Round(counts.TotalKg * Co2FactorPerKg, 1),
            ProximasColetas = [.. proximas.Items.Where(c => c.Status is ColetaStatus.Pendente or ColetaStatus.EmAndamento)],
            MateriaisMaisDescartados = [.. topMaterials]
        };
    }

    public async Task<ColetorDashboardDto> GetColetorAsync(int coletorId, CancellationToken ct = default)
    {
        var coletor = await users.GetByIdAsync(coletorId, ct)
            ?? throw AppException.NotFound("Coletor nao encontrado.");

        var counts = await stats.GetColetaCountsAsync(null, coletorId, ct);
        var concluidasNoMes = await stats.CountConcluidasNoMesAsync(coletorId, ct);

        // Oportunidades no mural, restritas a cidade do coletor.
        var (_, oportunidades) = await coletas.SearchAsync(new ColetaFilter
        {
            OnlyUnassigned = true,
            Status = ColetaStatus.Pendente,
            City = coletor.AddressCity,
            Page = 1,
            PageSize = 1
        }, ct);

        var emAndamento = await coletaService.ListAsync(
            new ColetaFilter { ColetorId = coletorId, Status = ColetaStatus.EmAndamento, Page = 1, PageSize = 10 },
            coletorId, UserRoles.Coletor, ct);

        return new ColetorDashboardDto
        {
            OportunidadesAbertas = oportunidades,
            MinhasEmAndamento = counts.EmAndamento,
            ConcluidasNoMes = concluidasNoMes,
            TotalConcluidas = counts.Concluida,
            TotalKgColetado = counts.TotalKg,
            RatingAverage = coletor.RatingAverage,
            RatingCount = coletor.RatingCount,
            AgendaDeHoje = [.. emAndamento.Items]
        };
    }

    public async Task<AdminDashboardDto> GetAdminAsync(CancellationToken ct = default)
    {
        var userCounts = await stats.GetUserCountsAsync(ct);
        var coletaCounts = await stats.GetColetaCountsAsync(null, null, ct);
        var topMaterials = await stats.GetTopMaterialsAsync(null, 8, ct);
        var porMes = await stats.GetColetasPorMesAsync(6, ct);
        var bairros = await stats.GetTopBairrosAsync(6, ct);
        var avgAccept = await stats.GetAvgAcceptHoursAsync(ct);

        // Chamados cancelados nao entram no denominador: medimos entrega, nao desistencia.
        var finalizaveis = coletaCounts.Total - coletaCounts.Cancelada;

        return new AdminDashboardDto
        {
            TotalUsuarios = userCounts.Total,
            TotalResidentes = userCounts.Residentes,
            TotalColetores = userCounts.Coletores,
            TotalAdmins = userCounts.Admins,
            ColetoresPendentesVerificacao = userCounts.ColetoresNaoVerificados,

            TotalColetas = coletaCounts.Total,
            Pendentes = coletaCounts.Pendente,
            EmAndamento = coletaCounts.EmAndamento,
            Concluidas = coletaCounts.Concluida,
            Canceladas = coletaCounts.Cancelada,

            TotalKgReciclado = coletaCounts.TotalKg,
            Co2EvitadoKg = Math.Round(coletaCounts.TotalKg * Co2FactorPerKg, 1),
            TaxaConclusao = finalizaveis == 0 ? 0 : Math.Round(coletaCounts.Concluida * 100m / finalizaveis, 1),
            TempoMedioAceiteHoras = Math.Round(avgAccept, 1),

            MateriaisMaisDescartados = [.. topMaterials],
            ColetasPorMes = [.. porMes],
            TopBairros = [.. bairros]
        };
    }
}
