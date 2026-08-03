namespace EcoConecta.Api.Models.Entities;

public class Coleta
{
    public int Id { get; set; }
    public string PublicCode { get; set; } = string.Empty;
    public int ResidenteId { get; set; }
    public int? ColetorId { get; set; }

    public string VolumeCategory { get; set; } = string.Empty;
    public string? Observations { get; set; }

    public DateOnly ScheduledDate { get; set; }
    public string ScheduledPeriod { get; set; } = string.Empty;

    public string Status { get; set; } = ColetaStatus.Pendente;
    public string? CancelReason { get; set; }

    public string PickupStreet { get; set; } = string.Empty;
    public string PickupNumber { get; set; } = string.Empty;
    public string? PickupComplement { get; set; }
    public string PickupNeighborhood { get; set; } = string.Empty;
    public string PickupZipCode { get; set; } = string.Empty;
    public string PickupCity { get; set; } = string.Empty;

    public decimal? CollectedWeightKg { get; set; }

    public DateTimeOffset CreatedAt { get; set; }
    public DateTimeOffset UpdatedAt { get; set; }
    public DateTimeOffset? AcceptedAt { get; set; }
    public DateTimeOffset? CompletedAt { get; set; }
    public DateTimeOffset? CancelledAt { get; set; }
}

/// <summary>Maquina de estados da RN-08.</summary>
public static class ColetaStatus
{
    public const string Pendente = "Pendente";
    public const string EmAndamento = "EmAndamento";
    public const string Concluida = "Concluida";
    public const string Cancelada = "Cancelada";

    public static readonly string[] All = [Pendente, EmAndamento, Concluida, Cancelada];

    /// <summary>Transicoes permitidas. Qualquer outra e rejeitada pelo service.</summary>
    public static bool CanTransition(string from, string to) => (from, to) switch
    {
        (Pendente, EmAndamento) => true,
        (Pendente, Cancelada) => true,
        (EmAndamento, Concluida) => true,
        (EmAndamento, Cancelada) => true,
        _ => false
    };
}

public static class UserRoles
{
    public const string AdminVoluntario = "AdminVoluntario";
    public const string Residente = "Residente";
    public const string Coletor = "Coletor";

    public static readonly string[] All = [AdminVoluntario, Residente, Coletor];
}
