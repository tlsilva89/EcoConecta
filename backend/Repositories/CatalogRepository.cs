using Dapper;
using EcoConecta.Api.Infrastructure;
using EcoConecta.Api.Models.Entities;

namespace EcoConecta.Api.Repositories;

public interface IMaterialRepository
{
    Task<IReadOnlyList<Material>> GetActiveAsync(CancellationToken ct = default);
    Task<IReadOnlyList<int>> FilterExistingIdsAsync(IEnumerable<int> ids, CancellationToken ct = default);
}

public sealed class MaterialRepository(IDbConnectionFactory factory) : IMaterialRepository
{
    public async Task<IReadOnlyList<Material>> GetActiveAsync(CancellationToken ct = default)
    {
        using var conn = await factory.CreateOpenConnectionAsync(ct);
        var rows = await conn.QueryAsync<Material>(new CommandDefinition(
            """
            SELECT Id, Slug, Name, Description, Icon, ColorHex, IsHighValue, AvgKgPerUnit, SortOrder, IsActive
            FROM Materials WHERE IsActive = TRUE ORDER BY SortOrder
            """, cancellationToken: ct));
        return rows.AsList();
    }

    public async Task<IReadOnlyList<int>> FilterExistingIdsAsync(IEnumerable<int> ids, CancellationToken ct = default)
    {
        var array = ids.Distinct().ToArray();
        if (array.Length == 0) return [];

        using var conn = await factory.CreateOpenConnectionAsync(ct);
        var rows = await conn.QueryAsync<int>(new CommandDefinition(
            "SELECT Id FROM Materials WHERE Id = ANY(@Ids) AND IsActive = TRUE",
            new { Ids = array }, cancellationToken: ct));
        return rows.AsList();
    }
}

public interface INotificationRepository
{
    Task CreateManyAsync(IEnumerable<Notification> notifications, CancellationToken ct = default);
    Task<IReadOnlyList<Notification>> GetForUserAsync(int userId, bool onlyUnread, int limit, CancellationToken ct = default);
    Task<int> CountUnreadAsync(int userId, CancellationToken ct = default);
    Task MarkAsReadAsync(int userId, int? notificationId, CancellationToken ct = default);
}

public sealed class NotificationRepository(IDbConnectionFactory factory) : INotificationRepository
{
    public async Task CreateManyAsync(IEnumerable<Notification> notifications, CancellationToken ct = default)
    {
        var list = notifications.ToList();
        if (list.Count == 0) return;

        using var conn = await factory.CreateOpenConnectionAsync(ct);
        await conn.ExecuteAsync(new CommandDefinition("""
            INSERT INTO Notifications (UserId, Title, Message, Type, Link, ColetaId)
            VALUES (@UserId, @Title, @Message, @Type, @Link, @ColetaId)
            """, list, cancellationToken: ct));
    }

    public async Task<IReadOnlyList<Notification>> GetForUserAsync(int userId, bool onlyUnread, int limit, CancellationToken ct = default)
    {
        using var conn = await factory.CreateOpenConnectionAsync(ct);
        var rows = await conn.QueryAsync<Notification>(new CommandDefinition("""
            SELECT Id, UserId, Title, Message, Type, Link, ColetaId, IsRead, CreatedAt
            FROM Notifications
            WHERE UserId = @UserId AND (@OnlyUnread = FALSE OR IsRead = FALSE)
            ORDER BY CreatedAt DESC
            LIMIT @Limit
            """, new { UserId = userId, OnlyUnread = onlyUnread, Limit = Math.Clamp(limit, 1, 100) }, cancellationToken: ct));
        return rows.AsList();
    }

    public async Task<int> CountUnreadAsync(int userId, CancellationToken ct = default)
    {
        using var conn = await factory.CreateOpenConnectionAsync(ct);
        return await conn.ExecuteScalarAsync<int>(new CommandDefinition(
            "SELECT COUNT(*) FROM Notifications WHERE UserId = @UserId AND IsRead = FALSE",
            new { UserId = userId }, cancellationToken: ct));
    }

    public async Task MarkAsReadAsync(int userId, int? notificationId, CancellationToken ct = default)
    {
        using var conn = await factory.CreateOpenConnectionAsync(ct);
        await conn.ExecuteAsync(new CommandDefinition("""
            UPDATE Notifications SET IsRead = TRUE
            WHERE UserId = @UserId AND (@Id IS NULL OR Id = @Id)
            """, new { UserId = userId, Id = notificationId }, cancellationToken: ct));
    }
}
