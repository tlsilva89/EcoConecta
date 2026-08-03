using Dapper;
using EcoConecta.Api.Infrastructure;
using EcoConecta.Api.Models.Dtos;

namespace EcoConecta.Api.Repositories;

public sealed class StatusCounts
{
    public int Total { get; set; }
    public int Pendente { get; set; }
    public int EmAndamento { get; set; }
    public int Concluida { get; set; }
    public int Cancelada { get; set; }
    public decimal TotalKg { get; set; }
}

public sealed class UserCounts
{
    public int Total { get; set; }
    public int Residentes { get; set; }
    public int Coletores { get; set; }
    public int Admins { get; set; }
    public int ColetoresNaoVerificados { get; set; }
}

public interface IStatsRepository
{
    Task<StatusCounts> GetColetaCountsAsync(int? residenteId, int? coletorId, CancellationToken ct = default);
    Task<UserCounts> GetUserCountsAsync(CancellationToken ct = default);
    Task<IReadOnlyList<MaterialStatDto>> GetTopMaterialsAsync(int? residenteId, int limit, CancellationToken ct = default);
    Task<IReadOnlyList<PeriodStatDto>> GetColetasPorMesAsync(int months, CancellationToken ct = default);
    Task<IReadOnlyList<RegionStatDto>> GetTopBairrosAsync(int limit, CancellationToken ct = default);
    Task<double> GetAvgAcceptHoursAsync(CancellationToken ct = default);
    Task<int> CountConcluidasNoMesAsync(int coletorId, CancellationToken ct = default);
}

public sealed class StatsRepository(IDbConnectionFactory factory) : IStatsRepository
{
    public async Task<StatusCounts> GetColetaCountsAsync(int? residenteId, int? coletorId, CancellationToken ct = default)
    {
        const string sql = """
            SELECT
                COUNT(*)::int AS Total,
                COUNT(*) FILTER (WHERE Status = 'Pendente')::int AS Pendente,
                COUNT(*) FILTER (WHERE Status = 'EmAndamento')::int AS EmAndamento,
                COUNT(*) FILTER (WHERE Status = 'Concluida')::int AS Concluida,
                COUNT(*) FILTER (WHERE Status = 'Cancelada')::int AS Cancelada,
                COALESCE(SUM(CollectedWeightKg) FILTER (WHERE Status = 'Concluida'), 0) AS TotalKg
            FROM Coletas
            WHERE (@ResidenteId IS NULL OR ResidenteId = @ResidenteId)
              AND (@ColetorId IS NULL OR ColetorId = @ColetorId)
            """;

        using var conn = await factory.CreateOpenConnectionAsync(ct);
        return await conn.QuerySingleAsync<StatusCounts>(new CommandDefinition(sql,
            new { ResidenteId = residenteId, ColetorId = coletorId }, cancellationToken: ct));
    }

    public async Task<UserCounts> GetUserCountsAsync(CancellationToken ct = default)
    {
        const string sql = """
            SELECT
                COUNT(*)::int AS Total,
                COUNT(*) FILTER (WHERE Role = 'Residente')::int AS Residentes,
                COUNT(*) FILTER (WHERE Role = 'Coletor')::int AS Coletores,
                COUNT(*) FILTER (WHERE Role = 'AdminVoluntario')::int AS Admins,
                COUNT(*) FILTER (WHERE Role = 'Coletor' AND IsVerified = FALSE)::int AS ColetoresNaoVerificados
            FROM Users
            """;

        using var conn = await factory.CreateOpenConnectionAsync(ct);
        return await conn.QuerySingleAsync<UserCounts>(new CommandDefinition(sql, cancellationToken: ct));
    }

    public async Task<IReadOnlyList<MaterialStatDto>> GetTopMaterialsAsync(int? residenteId, int limit, CancellationToken ct = default)
    {
        const string sql = """
            SELECT m.Slug, m.Name, m.ColorHex, m.Icon, COUNT(*)::int AS Total
            FROM ColetaMaterials cm
            INNER JOIN Materials m ON m.Id = cm.MaterialId
            INNER JOIN Coletas c ON c.Id = cm.ColetaId
            WHERE c.Status <> 'Cancelada'
              AND (@ResidenteId IS NULL OR c.ResidenteId = @ResidenteId)
            GROUP BY m.Slug, m.Name, m.ColorHex, m.Icon
            ORDER BY Total DESC
            LIMIT @Limit
            """;

        using var conn = await factory.CreateOpenConnectionAsync(ct);
        var rows = await conn.QueryAsync<MaterialStatDto>(new CommandDefinition(sql,
            new { ResidenteId = residenteId, Limit = limit }, cancellationToken: ct));
        return rows.AsList();
    }

    public async Task<IReadOnlyList<PeriodStatDto>> GetColetasPorMesAsync(int months, CancellationToken ct = default)
    {
        const string sql = """
            SELECT
                TO_CHAR(DATE_TRUNC('month', CreatedAt), 'YYYY-MM') AS Period,
                COUNT(*)::int AS Total,
                COUNT(*) FILTER (WHERE Status = 'Concluida')::int AS Concluidas
            FROM Coletas
            WHERE CreatedAt >= DATE_TRUNC('month', CURRENT_DATE) - MAKE_INTERVAL(months => @Months - 1)
            GROUP BY 1
            ORDER BY 1
            """;

        using var conn = await factory.CreateOpenConnectionAsync(ct);
        var rows = await conn.QueryAsync<PeriodStatDto>(new CommandDefinition(sql,
            new { Months = months }, cancellationToken: ct));
        return rows.AsList();
    }

    public async Task<IReadOnlyList<RegionStatDto>> GetTopBairrosAsync(int limit, CancellationToken ct = default)
    {
        const string sql = """
            SELECT PickupNeighborhood AS Neighborhood, PickupCity AS City, COUNT(*)::int AS Total
            FROM Coletas
            GROUP BY PickupNeighborhood, PickupCity
            ORDER BY Total DESC
            LIMIT @Limit
            """;

        using var conn = await factory.CreateOpenConnectionAsync(ct);
        var rows = await conn.QueryAsync<RegionStatDto>(new CommandDefinition(sql, new { Limit = limit }, cancellationToken: ct));
        return rows.AsList();
    }

    /// <summary>Tempo medio entre a criacao do chamado e o aceite de um coletor.</summary>
    public async Task<double> GetAvgAcceptHoursAsync(CancellationToken ct = default)
    {
        const string sql = """
            SELECT COALESCE(AVG(EXTRACT(EPOCH FROM (AcceptedAt - CreatedAt)) / 3600.0), 0)
            FROM Coletas WHERE AcceptedAt IS NOT NULL
            """;

        using var conn = await factory.CreateOpenConnectionAsync(ct);
        return await conn.ExecuteScalarAsync<double>(new CommandDefinition(sql, cancellationToken: ct));
    }

    public async Task<int> CountConcluidasNoMesAsync(int coletorId, CancellationToken ct = default)
    {
        const string sql = """
            SELECT COUNT(*)::int FROM Coletas
            WHERE ColetorId = @ColetorId AND Status = 'Concluida'
              AND CompletedAt >= DATE_TRUNC('month', CURRENT_DATE)
            """;

        using var conn = await factory.CreateOpenConnectionAsync(ct);
        return await conn.ExecuteScalarAsync<int>(new CommandDefinition(sql, new { ColetorId = coletorId }, cancellationToken: ct));
    }
}
