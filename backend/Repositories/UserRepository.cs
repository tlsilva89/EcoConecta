using System.Data;
using Dapper;
using EcoConecta.Api.Infrastructure;
using EcoConecta.Api.Models.Entities;

namespace EcoConecta.Api.Repositories;

public interface IUserRepository
{
    Task<User?> GetByEmailAsync(string email, CancellationToken ct = default);
    Task<User?> GetByIdAsync(int id, CancellationToken ct = default);
    Task<bool> EmailExistsAsync(string email, CancellationToken ct = default);
    Task<int> InsertAsync(User user, CancellationToken ct = default);
    Task UpdatePasswordAsync(int userId, string passwordHash, CancellationToken ct = default);
    Task UpdateProfileAsync(User user, CancellationToken ct = default);
    Task TouchLastLoginAsync(int userId, CancellationToken ct = default);
    Task<IReadOnlyList<User>> SearchAsync(string? role, string? term, bool? verified, int offset, int limit, CancellationToken ct = default);
    Task<int> CountAsync(string? role, string? term, bool? verified, CancellationToken ct = default);
    Task SetVerificationAsync(int userId, bool verified, int adminId, CancellationToken ct = default);
    Task SetActiveAsync(int userId, bool isActive, CancellationToken ct = default);
    Task<IReadOnlyList<int>> GetColetorIdsByCityAsync(string city, string neighborhood, CancellationToken ct = default);
}

public sealed class UserRepository(IDbConnectionFactory factory) : IUserRepository
{
    private const string SelectColumns = """
        Id, Name, Email, PasswordHash, Phone, Role,
        AddressStreet, AddressNumber, AddressComplement, AddressNeighborhood,
        AddressZipCode, AddressCity, AddressState,
        SecretQuestion, SecretAnswerHash,
        PhotoUrl, DocumentNumber, VehicleType, VehiclePlate, CooperativeName, Bio,
        IsVerified, VerifiedAt, VerifiedBy, RatingAverage, RatingCount,
        IsActive, LastLoginAt, CreatedAt, UpdatedAt
        """;

    public async Task<User?> GetByEmailAsync(string email, CancellationToken ct = default)
    {
        using var conn = await factory.CreateOpenConnectionAsync(ct);
        return await conn.QuerySingleOrDefaultAsync<User>(
            new CommandDefinition(
                $"SELECT {SelectColumns} FROM Users WHERE Email = @Email",
                new { Email = email }, cancellationToken: ct));
    }

    public async Task<User?> GetByIdAsync(int id, CancellationToken ct = default)
    {
        using var conn = await factory.CreateOpenConnectionAsync(ct);
        return await conn.QuerySingleOrDefaultAsync<User>(
            new CommandDefinition(
                $"SELECT {SelectColumns} FROM Users WHERE Id = @Id",
                new { Id = id }, cancellationToken: ct));
    }

    public async Task<bool> EmailExistsAsync(string email, CancellationToken ct = default)
    {
        using var conn = await factory.CreateOpenConnectionAsync(ct);
        return await conn.ExecuteScalarAsync<bool>(
            new CommandDefinition(
                "SELECT EXISTS(SELECT 1 FROM Users WHERE Email = @Email)",
                new { Email = email }, cancellationToken: ct));
    }

    public async Task<int> InsertAsync(User user, CancellationToken ct = default)
    {
        const string sql = """
            INSERT INTO Users (
                Name, Email, PasswordHash, Phone, Role,
                AddressStreet, AddressNumber, AddressComplement, AddressNeighborhood,
                AddressZipCode, AddressCity, AddressState,
                SecretQuestion, SecretAnswerHash,
                PhotoUrl, DocumentNumber, VehicleType, VehiclePlate, CooperativeName, Bio
            ) VALUES (
                @Name, @Email, @PasswordHash, @Phone, @Role,
                @AddressStreet, @AddressNumber, @AddressComplement, @AddressNeighborhood,
                @AddressZipCode, @AddressCity, @AddressState,
                @SecretQuestion, @SecretAnswerHash,
                @PhotoUrl, @DocumentNumber, @VehicleType, @VehiclePlate, @CooperativeName, @Bio
            )
            RETURNING Id;
            """;

        using var conn = await factory.CreateOpenConnectionAsync(ct);
        return await conn.ExecuteScalarAsync<int>(new CommandDefinition(sql, user, cancellationToken: ct));
    }

    public async Task UpdatePasswordAsync(int userId, string passwordHash, CancellationToken ct = default)
    {
        using var conn = await factory.CreateOpenConnectionAsync(ct);
        await conn.ExecuteAsync(new CommandDefinition(
            "UPDATE Users SET PasswordHash = @PasswordHash WHERE Id = @Id",
            new { Id = userId, PasswordHash = passwordHash }, cancellationToken: ct));
    }

    public async Task UpdateProfileAsync(User user, CancellationToken ct = default)
    {
        const string sql = """
            UPDATE Users SET
                Name = @Name,
                Phone = @Phone,
                AddressStreet = @AddressStreet,
                AddressNumber = @AddressNumber,
                AddressComplement = @AddressComplement,
                AddressNeighborhood = @AddressNeighborhood,
                AddressZipCode = @AddressZipCode,
                AddressCity = @AddressCity,
                AddressState = @AddressState,
                PhotoUrl = @PhotoUrl,
                DocumentNumber = @DocumentNumber,
                VehicleType = @VehicleType,
                VehiclePlate = @VehiclePlate,
                CooperativeName = @CooperativeName,
                Bio = @Bio
            WHERE Id = @Id
            """;

        using var conn = await factory.CreateOpenConnectionAsync(ct);
        await conn.ExecuteAsync(new CommandDefinition(sql, user, cancellationToken: ct));
    }

    public async Task TouchLastLoginAsync(int userId, CancellationToken ct = default)
    {
        using var conn = await factory.CreateOpenConnectionAsync(ct);
        await conn.ExecuteAsync(new CommandDefinition(
            "UPDATE Users SET LastLoginAt = CURRENT_TIMESTAMP WHERE Id = @Id",
            new { Id = userId }, cancellationToken: ct));
    }

    public async Task<IReadOnlyList<User>> SearchAsync(string? role, string? term, bool? verified,
        int offset, int limit, CancellationToken ct = default)
    {
        var sql = $"""
            SELECT {SelectColumns} FROM Users
            WHERE (@Role IS NULL OR Role = @Role)
              AND (@Verified IS NULL OR IsVerified = @Verified)
              AND (@Term IS NULL OR Name ILIKE @Like OR Email ILIKE @Like
                   OR AddressNeighborhood ILIKE @Like OR AddressCity ILIKE @Like)
            ORDER BY CreatedAt DESC
            OFFSET @Offset LIMIT @Limit
            """;

        using var conn = await factory.CreateOpenConnectionAsync(ct);
        var rows = await conn.QueryAsync<User>(new CommandDefinition(sql,
            new { Role = role, Term = term, Like = $"%{term}%", Verified = verified, Offset = offset, Limit = limit },
            cancellationToken: ct));
        return rows.AsList();
    }

    public async Task<int> CountAsync(string? role, string? term, bool? verified, CancellationToken ct = default)
    {
        const string sql = """
            SELECT COUNT(*) FROM Users
            WHERE (@Role IS NULL OR Role = @Role)
              AND (@Verified IS NULL OR IsVerified = @Verified)
              AND (@Term IS NULL OR Name ILIKE @Like OR Email ILIKE @Like
                   OR AddressNeighborhood ILIKE @Like OR AddressCity ILIKE @Like)
            """;

        using var conn = await factory.CreateOpenConnectionAsync(ct);
        return await conn.ExecuteScalarAsync<int>(new CommandDefinition(sql,
            new { Role = role, Term = term, Like = $"%{term}%", Verified = verified }, cancellationToken: ct));
    }

    public async Task SetVerificationAsync(int userId, bool verified, int adminId, CancellationToken ct = default)
    {
        const string sql = """
            UPDATE Users SET
                IsVerified = @Verified,
                VerifiedAt = CASE WHEN @Verified THEN CURRENT_TIMESTAMP ELSE NULL END,
                VerifiedBy = CASE WHEN @Verified THEN @AdminId ELSE NULL END
            WHERE Id = @Id AND Role = 'Coletor'
            """;

        using var conn = await factory.CreateOpenConnectionAsync(ct);
        await conn.ExecuteAsync(new CommandDefinition(sql,
            new { Id = userId, Verified = verified, AdminId = adminId }, cancellationToken: ct));
    }

    public async Task SetActiveAsync(int userId, bool isActive, CancellationToken ct = default)
    {
        using var conn = await factory.CreateOpenConnectionAsync(ct);
        await conn.ExecuteAsync(new CommandDefinition(
            "UPDATE Users SET IsActive = @IsActive WHERE Id = @Id",
            new { Id = userId, IsActive = isActive }, cancellationToken: ct));
    }

    /// <summary>
    /// Coletores da regiao para notificar quando surge uma coleta.
    /// Prioriza o mesmo bairro, mas inclui toda a cidade (a maioria atende varios bairros).
    /// </summary>
    public async Task<IReadOnlyList<int>> GetColetorIdsByCityAsync(string city, string neighborhood, CancellationToken ct = default)
    {
        const string sql = """
            SELECT Id FROM Users
            WHERE Role = 'Coletor' AND IsActive = TRUE AND AddressCity ILIKE @City
            ORDER BY (AddressNeighborhood ILIKE @Neighborhood) DESC, RatingAverage DESC
            LIMIT 200
            """;

        using var conn = await factory.CreateOpenConnectionAsync(ct);
        var rows = await conn.QueryAsync<int>(new CommandDefinition(sql,
            new { City = city, Neighborhood = neighborhood }, cancellationToken: ct));
        return rows.AsList();
    }
}
