using System.ComponentModel.DataAnnotations;

namespace EcoConecta.Api.Models.Dtos;

public class CreateColetaRequest
{
    [Required(ErrorMessage = "Selecione ao menos um material.")]
    [MinLength(1, ErrorMessage = "Selecione ao menos um material.")]
    public List<int> MaterialIds { get; set; } = [];

    [Required(ErrorMessage = "Informe o volume estimado.")]
    public string VolumeCategory { get; set; } = string.Empty;

    [StringLength(1000)]
    public string? Observations { get; set; }

    [Required(ErrorMessage = "Escolha a data da coleta.")]
    public DateOnly ScheduledDate { get; set; }

    [Required(ErrorMessage = "Escolha o periodo.")]
    public string ScheduledPeriod { get; set; } = string.Empty;

    /// <summary>Quando nulo, usa o endereco cadastrado no perfil do residente.</summary>
    public AddressDto? PickupAddress { get; set; }
}

public class CancelColetaRequest
{
    [StringLength(255)] public string? Reason { get; set; }
}

public class CompleteColetaRequest
{
    [Range(0.1, 100000, ErrorMessage = "Informe um peso valido em kg.")]
    public decimal? CollectedWeightKg { get; set; }
}

public class RateColetaRequest
{
    [Range(1, 5, ErrorMessage = "A nota deve ficar entre 1 e 5.")]
    public short Score { get; set; }

    [StringLength(500)] public string? Comment { get; set; }
}

public class MaterialDto
{
    public int Id { get; set; }
    public string Slug { get; set; } = string.Empty;
    public string Name { get; set; } = string.Empty;
    public string? Description { get; set; }
    public string Icon { get; set; } = string.Empty;
    public string ColorHex { get; set; } = string.Empty;
    public bool IsHighValue { get; set; }
}

/// <summary>Resumo publico de um usuario exibido dentro de uma coleta.</summary>
public class UserSummaryDto
{
    public int Id { get; set; }
    public string Name { get; set; } = string.Empty;
    public string? Phone { get; set; }
    public string? PhotoUrl { get; set; }
    public string? VehicleType { get; set; }
    public string? VehiclePlate { get; set; }
    public string? CooperativeName { get; set; }
    public bool IsVerified { get; set; }
    public decimal RatingAverage { get; set; }
    public int RatingCount { get; set; }
}

public class ColetaDto
{
    public int Id { get; set; }
    public string PublicCode { get; set; } = string.Empty;
    public string Status { get; set; } = string.Empty;
    public string VolumeCategory { get; set; } = string.Empty;
    public string? Observations { get; set; }
    public DateOnly ScheduledDate { get; set; }
    public string ScheduledPeriod { get; set; } = string.Empty;
    public string? CancelReason { get; set; }
    public decimal? CollectedWeightKg { get; set; }

    public List<MaterialDto> Materials { get; set; } = [];
    public AddressDto PickupAddress { get; set; } = new();

    public UserSummaryDto Residente { get; set; } = new();
    public UserSummaryDto? Coletor { get; set; }

    public RatingDto? Rating { get; set; }

    public DateTimeOffset CreatedAt { get; set; }
    public DateTimeOffset? AcceptedAt { get; set; }
    public DateTimeOffset? CompletedAt { get; set; }
    public DateTimeOffset? CancelledAt { get; set; }
}

public class RatingDto
{
    public int Id { get; set; }
    public short Score { get; set; }
    public string? Comment { get; set; }
    public DateTimeOffset CreatedAt { get; set; }
}

public class NotificationDto
{
    public int Id { get; set; }
    public string Title { get; set; } = string.Empty;
    public string Message { get; set; } = string.Empty;
    public string Type { get; set; } = "info";
    public string? Link { get; set; }
    public int? ColetaId { get; set; }
    public bool IsRead { get; set; }
    public DateTimeOffset CreatedAt { get; set; }
}

// --- Dashboards ---

public class ResidenteDashboardDto
{
    public int TotalColetas { get; set; }
    public int Pendentes { get; set; }
    public int EmAndamento { get; set; }
    public int Concluidas { get; set; }
    public int Canceladas { get; set; }
    public decimal TotalKgReciclado { get; set; }
    public decimal Co2EvitadoKg { get; set; }
    public List<ColetaDto> ProximasColetas { get; set; } = [];
    public List<MaterialStatDto> MateriaisMaisDescartados { get; set; } = [];
}

public class ColetorDashboardDto
{
    public int OportunidadesAbertas { get; set; }
    public int MinhasEmAndamento { get; set; }
    public int ConcluidasNoMes { get; set; }
    public int TotalConcluidas { get; set; }
    public decimal TotalKgColetado { get; set; }
    public decimal RatingAverage { get; set; }
    public int RatingCount { get; set; }
    public List<ColetaDto> AgendaDeHoje { get; set; } = [];
}

public class AdminDashboardDto
{
    public int TotalUsuarios { get; set; }
    public int TotalResidentes { get; set; }
    public int TotalColetores { get; set; }
    public int TotalAdmins { get; set; }
    public int ColetoresPendentesVerificacao { get; set; }

    public int TotalColetas { get; set; }
    public int Pendentes { get; set; }
    public int EmAndamento { get; set; }
    public int Concluidas { get; set; }
    public int Canceladas { get; set; }

    public decimal TotalKgReciclado { get; set; }
    public decimal Co2EvitadoKg { get; set; }
    public decimal TaxaConclusao { get; set; }
    public double TempoMedioAceiteHoras { get; set; }

    public List<MaterialStatDto> MateriaisMaisDescartados { get; set; } = [];
    public List<PeriodStatDto> ColetasPorMes { get; set; } = [];
    public List<RegionStatDto> TopBairros { get; set; } = [];
}

public class MaterialStatDto
{
    public string Slug { get; set; } = string.Empty;
    public string Name { get; set; } = string.Empty;
    public string ColorHex { get; set; } = string.Empty;
    public string Icon { get; set; } = string.Empty;
    public int Total { get; set; }
}

public class PeriodStatDto
{
    public string Period { get; set; } = string.Empty; // yyyy-MM
    public int Total { get; set; }
    public int Concluidas { get; set; }
}

public class RegionStatDto
{
    public string Neighborhood { get; set; } = string.Empty;
    public string City { get; set; } = string.Empty;
    public int Total { get; set; }
}

public class PagedResult<T>
{
    public List<T> Items { get; set; } = [];
    public int Page { get; set; }
    public int PageSize { get; set; }
    public int TotalItems { get; set; }
    public int TotalPages => PageSize <= 0 ? 0 : (int)Math.Ceiling(TotalItems / (double)PageSize);
}
