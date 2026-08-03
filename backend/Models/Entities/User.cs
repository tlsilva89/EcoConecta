namespace EcoConecta.Api.Models.Entities;

/// <summary>
/// Espelha a tabela Users. Os nomes das propriedades casam com as colunas do
/// PostgreSQL (comparacao case-insensitive do Dapper), por isso nao ha aliases.
/// </summary>
public class User
{
    public int Id { get; set; }
    public string Name { get; set; } = string.Empty;
    public string Email { get; set; } = string.Empty;
    public string PasswordHash { get; set; } = string.Empty;
    public string? Phone { get; set; }
    public string Role { get; set; } = string.Empty;

    public string AddressStreet { get; set; } = string.Empty;
    public string AddressNumber { get; set; } = string.Empty;
    public string? AddressComplement { get; set; }
    public string AddressNeighborhood { get; set; } = string.Empty;
    public string AddressZipCode { get; set; } = string.Empty;
    public string AddressCity { get; set; } = string.Empty;
    public string? AddressState { get; set; }

    public string SecretQuestion { get; set; } = string.Empty;
    public string SecretAnswerHash { get; set; } = string.Empty;

    public string? PhotoUrl { get; set; }
    public string? DocumentNumber { get; set; }
    public string? VehicleType { get; set; }
    public string? VehiclePlate { get; set; }
    public string? CooperativeName { get; set; }
    public string? Bio { get; set; }
    public bool IsVerified { get; set; }
    public DateTimeOffset? VerifiedAt { get; set; }
    public int? VerifiedBy { get; set; }

    public decimal RatingAverage { get; set; }
    public int RatingCount { get; set; }

    public bool IsActive { get; set; }
    public DateTimeOffset? LastLoginAt { get; set; }
    public DateTimeOffset CreatedAt { get; set; }
    public DateTimeOffset UpdatedAt { get; set; }
}
