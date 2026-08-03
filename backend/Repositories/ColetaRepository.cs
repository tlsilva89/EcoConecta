using Dapper;
using EcoConecta.Api.Infrastructure;
using EcoConecta.Api.Models.Entities;

namespace EcoConecta.Api.Repositories;

/// <summary>Linha achatada do JOIN coleta + residente + coletor + avaliacao.</summary>
public sealed class ColetaQueryRow
{
    public int Id { get; set; }
    public string PublicCode { get; set; } = string.Empty;
    public string Status { get; set; } = string.Empty;
    public string VolumeCategory { get; set; } = string.Empty;
    public string? Observations { get; set; }
    public DateTime ScheduledDate { get; set; }
    public string ScheduledPeriod { get; set; } = string.Empty;
    public string? CancelReason { get; set; }
    public decimal? CollectedWeightKg { get; set; }

    public string PickupStreet { get; set; } = string.Empty;
    public string PickupNumber { get; set; } = string.Empty;
    public string? PickupComplement { get; set; }
    public string PickupNeighborhood { get; set; } = string.Empty;
    public string PickupZipCode { get; set; } = string.Empty;
    public string PickupCity { get; set; } = string.Empty;

    public DateTimeOffset CreatedAt { get; set; }
    public DateTimeOffset? AcceptedAt { get; set; }
    public DateTimeOffset? CompletedAt { get; set; }
    public DateTimeOffset? CancelledAt { get; set; }

    public int ResId { get; set; }
    public string ResName { get; set; } = string.Empty;
    public string? ResPhone { get; set; }
    public string? ResPhotoUrl { get; set; }

    public int? ColId { get; set; }
    public string? ColName { get; set; }
    public string? ColPhone { get; set; }
    public string? ColPhotoUrl { get; set; }
    public string? ColVehicleType { get; set; }
    public string? ColVehiclePlate { get; set; }
    public string? ColCooperativeName { get; set; }
    public bool? ColIsVerified { get; set; }
    public decimal? ColRatingAverage { get; set; }
    public int? ColRatingCount { get; set; }

    public int? RatingId { get; set; }
    public short? RatingScore { get; set; }
    public string? RatingComment { get; set; }
    public DateTimeOffset? RatingCreatedAt { get; set; }
}

public sealed class ColetaMaterialRow
{
    public int ColetaId { get; set; }
    public int Id { get; set; }
    public string Slug { get; set; } = string.Empty;
    public string Name { get; set; } = string.Empty;
    public string? Description { get; set; }
    public string Icon { get; set; } = string.Empty;
    public string ColorHex { get; set; } = string.Empty;
    public bool IsHighValue { get; set; }
}

public sealed class ColetaFilter
{
    public int? ResidenteId { get; set; }
    public int? ColetorId { get; set; }
    /// <summary>Coletas pendentes sem dono (mural do coletor).</summary>
    public bool OnlyUnassigned { get; set; }
    public string? Status { get; set; }
    public string? City { get; set; }
    public string? Neighborhood { get; set; }
    public int? MaterialId { get; set; }
    public string? Term { get; set; }
    public int Page { get; set; } = 1;
    public int PageSize { get; set; } = 20;
}

public interface IColetaRepository
{
    Task<int> CreateAsync(Coleta coleta, IEnumerable<int> materialIds, CancellationToken ct = default);
    Task<ColetaQueryRow?> GetByIdAsync(int id, CancellationToken ct = default);
    Task<(IReadOnlyList<ColetaQueryRow> Items, int Total)> SearchAsync(ColetaFilter filter, CancellationToken ct = default);
    Task<IReadOnlyList<ColetaMaterialRow>> GetMaterialsForAsync(IEnumerable<int> coletaIds, CancellationToken ct = default);
    Task<bool> TryAcceptAsync(int coletaId, int coletorId, CancellationToken ct = default);
    Task<bool> TryCompleteAsync(int coletaId, int coletorId, decimal? weightKg, CancellationToken ct = default);
    Task<bool> TryCancelAsync(int coletaId, int residenteId, string? reason, CancellationToken ct = default);
    Task<int> UpsertRatingAsync(int coletaId, int ratedUserId, int ratedByUserId, short score, string? comment, CancellationToken ct = default);
}

public sealed class ColetaRepository(IDbConnectionFactory factory) : IColetaRepository
{
    private const string BaseSelect = """
        SELECT
            c.Id, c.PublicCode, c.Status, c.VolumeCategory, c.Observations,
            c.ScheduledDate, c.ScheduledPeriod, c.CancelReason, c.CollectedWeightKg,
            c.PickupStreet, c.PickupNumber, c.PickupComplement,
            c.PickupNeighborhood, c.PickupZipCode, c.PickupCity,
            c.CreatedAt, c.AcceptedAt, c.CompletedAt, c.CancelledAt,
            r.Id AS ResId, r.Name AS ResName, r.Phone AS ResPhone, r.PhotoUrl AS ResPhotoUrl,
            col.Id AS ColId, col.Name AS ColName, col.Phone AS ColPhone, col.PhotoUrl AS ColPhotoUrl,
            col.VehicleType AS ColVehicleType, col.VehiclePlate AS ColVehiclePlate,
            col.CooperativeName AS ColCooperativeName, col.IsVerified AS ColIsVerified,
            col.RatingAverage AS ColRatingAverage, col.RatingCount AS ColRatingCount,
            rt.Id AS RatingId, rt.Score AS RatingScore, rt.Comment AS RatingComment, rt.CreatedAt AS RatingCreatedAt
        FROM Coletas c
        INNER JOIN Users r ON r.Id = c.ResidenteId
        LEFT JOIN Users col ON col.Id = c.ColetorId
        LEFT JOIN Ratings rt ON rt.ColetaId = c.Id
        """;

    public async Task<int> CreateAsync(Coleta coleta, IEnumerable<int> materialIds, CancellationToken ct = default)
    {
        // PublicCode fica por conta do DEFAULT da tabela (sequence dedicada).
        const string insertColeta = """
            INSERT INTO Coletas (
                ResidenteId, VolumeCategory, Observations,
                ScheduledDate, ScheduledPeriod, Status,
                PickupStreet, PickupNumber, PickupComplement,
                PickupNeighborhood, PickupZipCode, PickupCity
            ) VALUES (
                @ResidenteId, @VolumeCategory, @Observations,
                @ScheduledDate, @ScheduledPeriod, 'Pendente',
                @PickupStreet, @PickupNumber, @PickupComplement,
                @PickupNeighborhood, @PickupZipCode, @PickupCity
            )
            RETURNING Id;
            """;

        using var conn = await factory.CreateOpenConnectionAsync(ct);
        using var tx = conn.BeginTransaction();

        var id = await conn.ExecuteScalarAsync<int>(new CommandDefinition(insertColeta, new
        {
            coleta.ResidenteId,
            coleta.VolumeCategory,
            coleta.Observations,
            ScheduledDate = coleta.ScheduledDate.ToDateTime(TimeOnly.MinValue),
            coleta.ScheduledPeriod,
            coleta.PickupStreet,
            coleta.PickupNumber,
            coleta.PickupComplement,
            coleta.PickupNeighborhood,
            coleta.PickupZipCode,
            coleta.PickupCity
        }, tx, cancellationToken: ct));

        await conn.ExecuteAsync(new CommandDefinition(
            "INSERT INTO ColetaMaterials (ColetaId, MaterialId) VALUES (@ColetaId, @MaterialId)",
            materialIds.Distinct().Select(m => new { ColetaId = id, MaterialId = m }), tx, cancellationToken: ct));

        await conn.ExecuteAsync(new CommandDefinition("""
            INSERT INTO ColetaStatusHistory (ColetaId, FromStatus, ToStatus, ChangedByUserId, Note)
            VALUES (@ColetaId, NULL, 'Pendente', @UserId, 'Solicitacao criada pelo residente')
            """, new { ColetaId = id, UserId = coleta.ResidenteId }, tx, cancellationToken: ct));

        tx.Commit();
        return id;
    }

    public async Task<ColetaQueryRow?> GetByIdAsync(int id, CancellationToken ct = default)
    {
        using var conn = await factory.CreateOpenConnectionAsync(ct);
        return await conn.QuerySingleOrDefaultAsync<ColetaQueryRow>(
            new CommandDefinition($"{BaseSelect} WHERE c.Id = @Id", new { Id = id }, cancellationToken: ct));
    }

    public async Task<(IReadOnlyList<ColetaQueryRow> Items, int Total)> SearchAsync(ColetaFilter filter, CancellationToken ct = default)
    {
        const string where = """
            WHERE (@ResidenteId IS NULL OR c.ResidenteId = @ResidenteId)
              AND (@ColetorId IS NULL OR c.ColetorId = @ColetorId)
              AND (@OnlyUnassigned = FALSE OR (c.ColetorId IS NULL AND c.Status = 'Pendente'))
              AND (@Status IS NULL OR c.Status = @Status)
              AND (@City IS NULL OR c.PickupCity ILIKE @City)
              AND (@Neighborhood IS NULL OR c.PickupNeighborhood ILIKE @Neighborhood)
              AND (@MaterialId IS NULL OR EXISTS (
                    SELECT 1 FROM ColetaMaterials cm WHERE cm.ColetaId = c.Id AND cm.MaterialId = @MaterialId))
              AND (@Term IS NULL OR c.PublicCode ILIKE @Like OR c.PickupNeighborhood ILIKE @Like
                   OR c.PickupCity ILIKE @Like OR r.Name ILIKE @Like OR c.Observations ILIKE @Like)
            """;

        var page = Math.Max(1, filter.Page);
        var pageSize = Math.Clamp(filter.PageSize, 1, 100);

        var parameters = new
        {
            filter.ResidenteId,
            filter.ColetorId,
            filter.OnlyUnassigned,
            filter.Status,
            filter.City,
            filter.Neighborhood,
            filter.MaterialId,
            filter.Term,
            Like = $"%{filter.Term}%",
            Offset = (page - 1) * pageSize,
            Limit = pageSize
        };

        // Pendentes primeiro e por data de agendamento: e o que o coletor precisa ver no topo.
        var listSql = $"""
            {BaseSelect}
            {where}
            ORDER BY
                CASE c.Status WHEN 'EmAndamento' THEN 0 WHEN 'Pendente' THEN 1 ELSE 2 END,
                c.ScheduledDate ASC, c.CreatedAt DESC
            OFFSET @Offset LIMIT @Limit
            """;

        var countSql = $"""
            SELECT COUNT(*) FROM Coletas c
            INNER JOIN Users r ON r.Id = c.ResidenteId
            {where}
            """;

        using var conn = await factory.CreateOpenConnectionAsync(ct);
        var items = (await conn.QueryAsync<ColetaQueryRow>(new CommandDefinition(listSql, parameters, cancellationToken: ct))).AsList();
        var total = await conn.ExecuteScalarAsync<int>(new CommandDefinition(countSql, parameters, cancellationToken: ct));

        return (items, total);
    }

    public async Task<IReadOnlyList<ColetaMaterialRow>> GetMaterialsForAsync(IEnumerable<int> coletaIds, CancellationToken ct = default)
    {
        var ids = coletaIds.Distinct().ToArray();
        if (ids.Length == 0) return [];

        const string sql = """
            SELECT cm.ColetaId, m.Id, m.Slug, m.Name, m.Description, m.Icon, m.ColorHex, m.IsHighValue
            FROM ColetaMaterials cm
            INNER JOIN Materials m ON m.Id = cm.MaterialId
            WHERE cm.ColetaId = ANY(@Ids)
            ORDER BY m.SortOrder
            """;

        using var conn = await factory.CreateOpenConnectionAsync(ct);
        var rows = await conn.QueryAsync<ColetaMaterialRow>(new CommandDefinition(sql, new { Ids = ids }, cancellationToken: ct));
        return rows.AsList();
    }

    /// <summary>
    /// RN-09: aceite exclusivo. A linha e travada com FOR UPDATE e o UPDATE so aplica
    /// se o status ainda for 'Pendente' — o segundo coletor recebe false.
    /// </summary>
    public async Task<bool> TryAcceptAsync(int coletaId, int coletorId, CancellationToken ct = default)
    {
        using var conn = await factory.CreateOpenConnectionAsync(ct);
        using var tx = conn.BeginTransaction();

        var currentStatus = await conn.ExecuteScalarAsync<string?>(new CommandDefinition(
            "SELECT Status FROM Coletas WHERE Id = @Id FOR UPDATE",
            new { Id = coletaId }, tx, cancellationToken: ct));

        if (currentStatus is null || currentStatus != ColetaStatus.Pendente)
        {
            tx.Rollback();
            return false;
        }

        var affected = await conn.ExecuteAsync(new CommandDefinition("""
            UPDATE Coletas
               SET Status = 'EmAndamento', ColetorId = @ColetorId, AcceptedAt = CURRENT_TIMESTAMP
             WHERE Id = @Id AND Status = 'Pendente' AND ColetorId IS NULL
            """, new { Id = coletaId, ColetorId = coletorId }, tx, cancellationToken: ct));

        if (affected == 0)
        {
            tx.Rollback();
            return false;
        }

        await conn.ExecuteAsync(new CommandDefinition("""
            INSERT INTO ColetaStatusHistory (ColetaId, FromStatus, ToStatus, ChangedByUserId, Note)
            VALUES (@ColetaId, 'Pendente', 'EmAndamento', @UserId, 'Coleta aceita pelo coletor')
            """, new { ColetaId = coletaId, UserId = coletorId }, tx, cancellationToken: ct));

        tx.Commit();
        return true;
    }

    public async Task<bool> TryCompleteAsync(int coletaId, int coletorId, decimal? weightKg, CancellationToken ct = default)
    {
        using var conn = await factory.CreateOpenConnectionAsync(ct);
        using var tx = conn.BeginTransaction();

        var affected = await conn.ExecuteAsync(new CommandDefinition("""
            UPDATE Coletas
               SET Status = 'Concluida',
                   CompletedAt = CURRENT_TIMESTAMP,
                   CollectedWeightKg = COALESCE(@WeightKg, CollectedWeightKg)
             WHERE Id = @Id AND Status = 'EmAndamento' AND ColetorId = @ColetorId
            """, new { Id = coletaId, ColetorId = coletorId, WeightKg = weightKg }, tx, cancellationToken: ct));

        if (affected == 0)
        {
            tx.Rollback();
            return false;
        }

        await conn.ExecuteAsync(new CommandDefinition("""
            INSERT INTO ColetaStatusHistory (ColetaId, FromStatus, ToStatus, ChangedByUserId, Note)
            VALUES (@ColetaId, 'EmAndamento', 'Concluida', @UserId, 'Material recolhido')
            """, new { ColetaId = coletaId, UserId = coletorId }, tx, cancellationToken: ct));

        tx.Commit();
        return true;
    }

    /// <summary>RN-05: o residente so cancela enquanto ninguem tiver aceitado.</summary>
    public async Task<bool> TryCancelAsync(int coletaId, int residenteId, string? reason, CancellationToken ct = default)
    {
        using var conn = await factory.CreateOpenConnectionAsync(ct);
        using var tx = conn.BeginTransaction();

        var affected = await conn.ExecuteAsync(new CommandDefinition("""
            UPDATE Coletas
               SET Status = 'Cancelada', CancelledAt = CURRENT_TIMESTAMP, CancelReason = @Reason
             WHERE Id = @Id AND ResidenteId = @ResidenteId AND Status = 'Pendente'
            """, new { Id = coletaId, ResidenteId = residenteId, Reason = reason }, tx, cancellationToken: ct));

        if (affected == 0)
        {
            tx.Rollback();
            return false;
        }

        await conn.ExecuteAsync(new CommandDefinition("""
            INSERT INTO ColetaStatusHistory (ColetaId, FromStatus, ToStatus, ChangedByUserId, Note)
            VALUES (@ColetaId, 'Pendente', 'Cancelada', @UserId, @Note)
            """, new { ColetaId = coletaId, UserId = residenteId, Note = reason ?? "Cancelada pelo residente" },
            tx, cancellationToken: ct));

        tx.Commit();
        return true;
    }

    public async Task<int> UpsertRatingAsync(int coletaId, int ratedUserId, int ratedByUserId,
        short score, string? comment, CancellationToken ct = default)
    {
        const string sql = """
            INSERT INTO Ratings (ColetaId, RatedUserId, RatedByUserId, Score, Comment)
            VALUES (@ColetaId, @RatedUserId, @RatedByUserId, @Score, @Comment)
            ON CONFLICT (ColetaId) DO UPDATE
                SET Score = EXCLUDED.Score, Comment = EXCLUDED.Comment, CreatedAt = CURRENT_TIMESTAMP
            RETURNING Id;
            """;

        using var conn = await factory.CreateOpenConnectionAsync(ct);
        return await conn.ExecuteScalarAsync<int>(new CommandDefinition(sql,
            new { ColetaId = coletaId, RatedUserId = ratedUserId, RatedByUserId = ratedByUserId, Score = score, Comment = comment },
            cancellationToken: ct));
    }
}
