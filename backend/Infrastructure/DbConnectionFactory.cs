using System.Data;
using Npgsql;

namespace EcoConecta.Api.Infrastructure;

public interface IDbConnectionFactory
{
    Task<IDbConnection> CreateOpenConnectionAsync(CancellationToken ct = default);
}

/// <summary>
/// Fabrica de conexoes PostgreSQL. Nao usamos EF/Migrations: o schema vem do
/// script em /db e as queries sao escritas a mao com Dapper.
/// </summary>
public sealed class DbConnectionFactory : IDbConnectionFactory
{
    private readonly NpgsqlDataSource _dataSource;

    public DbConnectionFactory(IConfiguration configuration)
    {
        var connectionString = configuration.GetConnectionString("Postgres")
            ?? throw new InvalidOperationException("ConnectionStrings:Postgres nao configurada.");

        var builder = new NpgsqlDataSourceBuilder(connectionString);
        _dataSource = builder.Build();
    }

    public async Task<IDbConnection> CreateOpenConnectionAsync(CancellationToken ct = default)
        => await _dataSource.OpenConnectionAsync(ct);
}
