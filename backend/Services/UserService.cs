using EcoConecta.Api.Infrastructure;
using EcoConecta.Api.Models.Dtos;
using EcoConecta.Api.Models.Entities;
using EcoConecta.Api.Repositories;

namespace EcoConecta.Api.Services;

public interface IUserService
{
    Task<UserDto> GetProfileAsync(int userId, CancellationToken ct = default);
    Task<UserDto> UpdateProfileAsync(int userId, UpdateProfileRequest request, CancellationToken ct = default);
    Task<PagedResult<UserDto>> SearchAsync(string? role, string? term, bool? verified, int page, int pageSize, CancellationToken ct = default);
    Task<UserDto> SetVerificationAsync(int coletorId, bool verified, int adminId, CancellationToken ct = default);
    Task<UserDto> SetActiveAsync(int userId, bool isActive, int adminId, CancellationToken ct = default);
}

public sealed class UserService(
    IUserRepository users,
    INotificationRepository notifications) : IUserService
{
    public async Task<UserDto> GetProfileAsync(int userId, CancellationToken ct = default)
    {
        var user = await users.GetByIdAsync(userId, ct)
            ?? throw AppException.NotFound("Usuario nao encontrado.");
        return UserMapper.ToDto(user);
    }

    public async Task<UserDto> UpdateProfileAsync(int userId, UpdateProfileRequest request, CancellationToken ct = default)
    {
        var user = await users.GetByIdAsync(userId, ct)
            ?? throw AppException.NotFound("Usuario nao encontrado.");

        if (user.Role == UserRoles.Coletor)
        {
            if (string.IsNullOrWhiteSpace(request.VehicleType) || !VehicleTypes.All.Contains(request.VehicleType))
                throw AppException.BadRequest("Informe um tipo de veiculo valido.");

            if (VehicleTypes.RequiresPlate(request.VehicleType) && string.IsNullOrWhiteSpace(request.VehiclePlate))
                throw AppException.BadRequest("Informe a placa do veiculo.");
        }

        // O documento e mascarado na saida da API; se o cliente devolver a mascara,
        // preservamos o valor original em vez de gravar asteriscos.
        var incomingDocument = request.DocumentNumber?.Trim();
        var documentChanged = !string.IsNullOrWhiteSpace(incomingDocument) && !incomingDocument.Contains('*');

        user.Name = request.Name.Trim();
        user.Phone = Sanitize(request.Phone);
        user.AddressStreet = request.Address.Street.Trim();
        user.AddressNumber = request.Address.Number.Trim();
        user.AddressComplement = Sanitize(request.Address.Complement);
        user.AddressNeighborhood = request.Address.Neighborhood.Trim();
        user.AddressZipCode = UserMapper.NormalizeZipCode(request.Address.ZipCode);
        user.AddressCity = request.Address.City.Trim();
        user.AddressState = request.Address.State?.Trim().ToUpperInvariant();
        user.PhotoUrl = Sanitize(request.PhotoUrl);
        user.DocumentNumber = documentChanged ? incomingDocument : user.DocumentNumber;
        user.VehicleType = Sanitize(request.VehicleType);
        user.VehiclePlate = request.VehiclePlate?.Trim().ToUpperInvariant();
        user.CooperativeName = Sanitize(request.CooperativeName);
        user.Bio = Sanitize(request.Bio);

        await users.UpdateProfileAsync(user, ct);
        return UserMapper.ToDto(user);
    }

    public async Task<PagedResult<UserDto>> SearchAsync(string? role, string? term, bool? verified,
        int page, int pageSize, CancellationToken ct = default)
    {
        if (role is not null && !UserRoles.All.Contains(role))
            throw AppException.BadRequest("Perfil invalido.");

        page = Math.Max(1, page);
        pageSize = Math.Clamp(pageSize, 1, 100);
        term = string.IsNullOrWhiteSpace(term) ? null : term.Trim();

        var items = await users.SearchAsync(role, term, verified, (page - 1) * pageSize, pageSize, ct);
        var total = await users.CountAsync(role, term, verified, ct);

        return new PagedResult<UserDto>
        {
            Items = [.. items.Select(UserMapper.ToDto)],
            Page = page,
            PageSize = pageSize,
            TotalItems = total
        };
    }

    /// <summary>
    /// Selo de verificacao do coletor: resposta direta ao medo de receber estranhos
    /// em casa levantado na pesquisa. So o AdminVoluntario concede ou revoga.
    /// </summary>
    public async Task<UserDto> SetVerificationAsync(int coletorId, bool verified, int adminId, CancellationToken ct = default)
    {
        var user = await users.GetByIdAsync(coletorId, ct)
            ?? throw AppException.NotFound("Usuario nao encontrado.");

        if (user.Role != UserRoles.Coletor)
            throw AppException.BadRequest("Apenas coletores passam por verificacao.");

        await users.SetVerificationAsync(coletorId, verified, adminId, ct);

        await notifications.CreateManyAsync([new Notification
        {
            UserId = coletorId,
            Title = verified ? "Cadastro verificado" : "Verificacao removida",
            Message = verified
                ? "Seu cadastro foi validado pela equipe. O selo de verificado ja aparece para os moradores."
                : "Sua verificacao foi suspensa. Revise seus dados de cadastro e fale com a equipe.",
            Type = verified ? "success" : "warning",
            Link = "/perfil"
        }], ct);

        var updated = await users.GetByIdAsync(coletorId, ct)!;
        return UserMapper.ToDto(updated!);
    }

    public async Task<UserDto> SetActiveAsync(int userId, bool isActive, int adminId, CancellationToken ct = default)
    {
        var user = await users.GetByIdAsync(userId, ct)
            ?? throw AppException.NotFound("Usuario nao encontrado.");

        if (userId == adminId)
            throw AppException.BadRequest("Voce nao pode desativar a propria conta.");

        await users.SetActiveAsync(userId, isActive, ct);
        user.IsActive = isActive;
        return UserMapper.ToDto(user);
    }

    private static string? Sanitize(string? value)
        => string.IsNullOrWhiteSpace(value) ? null : value.Trim();
}

public interface INotificationService
{
    Task<IReadOnlyList<NotificationDto>> ListAsync(int userId, bool onlyUnread, CancellationToken ct = default);
    Task<int> CountUnreadAsync(int userId, CancellationToken ct = default);
    Task MarkAsReadAsync(int userId, int? id, CancellationToken ct = default);
}

public sealed class NotificationService(INotificationRepository repository) : INotificationService
{
    public async Task<IReadOnlyList<NotificationDto>> ListAsync(int userId, bool onlyUnread, CancellationToken ct = default)
    {
        var rows = await repository.GetForUserAsync(userId, onlyUnread, 30, ct);
        return [.. rows.Select(UserMapper.ToDto)];
    }

    public Task<int> CountUnreadAsync(int userId, CancellationToken ct = default)
        => repository.CountUnreadAsync(userId, ct);

    public Task MarkAsReadAsync(int userId, int? id, CancellationToken ct = default)
        => repository.MarkAsReadAsync(userId, id, ct);
}
