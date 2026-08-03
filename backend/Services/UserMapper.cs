using EcoConecta.Api.Models.Dtos;
using EcoConecta.Api.Models.Entities;
using EcoConecta.Api.Repositories;

namespace EcoConecta.Api.Services;

public static class UserMapper
{
    public static string NormalizeEmail(string email) => email.Trim().ToLowerInvariant();

    public static string NormalizeZipCode(string zip)
    {
        var digits = new string(zip.Where(char.IsDigit).ToArray());
        return digits.Length == 8 ? $"{digits[..5]}-{digits[5..]}" : zip.Trim();
    }

    public static UserDto ToDto(User user) => new()
    {
        Id = user.Id,
        Name = user.Name,
        Email = user.Email,
        Phone = user.Phone,
        Role = user.Role,
        Address = new AddressDto
        {
            Street = user.AddressStreet,
            Number = user.AddressNumber,
            Complement = user.AddressComplement,
            Neighborhood = user.AddressNeighborhood,
            ZipCode = user.AddressZipCode,
            City = user.AddressCity,
            State = user.AddressState
        },
        SecretQuestion = user.SecretQuestion,
        PhotoUrl = user.PhotoUrl,
        DocumentNumber = MaskDocument(user.DocumentNumber),
        VehicleType = user.VehicleType,
        VehiclePlate = user.VehiclePlate,
        CooperativeName = user.CooperativeName,
        Bio = user.Bio,
        IsVerified = user.IsVerified,
        RatingAverage = user.RatingAverage,
        RatingCount = user.RatingCount,
        IsActive = user.IsActive,
        CreatedAt = user.CreatedAt,
        LastLoginAt = user.LastLoginAt
    };

    /// <summary>O documento so serve como prova de cadastro; nunca sai completo da API.</summary>
    public static string? MaskDocument(string? document)
    {
        if (string.IsNullOrWhiteSpace(document)) return null;

        var digits = new string(document.Where(char.IsDigit).ToArray());
        if (digits.Length < 5) return new string('*', digits.Length);

        return $"{new string('*', digits.Length - 4)}{digits[^4..]}";
    }

    public static ColetaDto ToDto(ColetaQueryRow row, List<MaterialDto> materials) => new()
    {
        Id = row.Id,
        PublicCode = row.PublicCode,
        Status = row.Status,
        VolumeCategory = row.VolumeCategory,
        Observations = row.Observations,
        ScheduledDate = DateOnly.FromDateTime(row.ScheduledDate),
        ScheduledPeriod = row.ScheduledPeriod,
        CancelReason = row.CancelReason,
        CollectedWeightKg = row.CollectedWeightKg,
        Materials = materials,
        PickupAddress = new AddressDto
        {
            Street = row.PickupStreet,
            Number = row.PickupNumber,
            Complement = row.PickupComplement,
            Neighborhood = row.PickupNeighborhood,
            ZipCode = row.PickupZipCode,
            City = row.PickupCity
        },
        Residente = new UserSummaryDto
        {
            Id = row.ResId,
            Name = row.ResName,
            Phone = row.ResPhone,
            PhotoUrl = row.ResPhotoUrl
        },
        Coletor = row.ColId is null ? null : new UserSummaryDto
        {
            Id = row.ColId.Value,
            Name = row.ColName ?? string.Empty,
            Phone = row.ColPhone,
            PhotoUrl = row.ColPhotoUrl,
            VehicleType = row.ColVehicleType,
            VehiclePlate = row.ColVehiclePlate,
            CooperativeName = row.ColCooperativeName,
            IsVerified = row.ColIsVerified ?? false,
            RatingAverage = row.ColRatingAverage ?? 0,
            RatingCount = row.ColRatingCount ?? 0
        },
        Rating = row.RatingId is null ? null : new RatingDto
        {
            Id = row.RatingId.Value,
            Score = row.RatingScore ?? 0,
            Comment = row.RatingComment,
            CreatedAt = row.RatingCreatedAt ?? default
        },
        CreatedAt = row.CreatedAt,
        AcceptedAt = row.AcceptedAt,
        CompletedAt = row.CompletedAt,
        CancelledAt = row.CancelledAt
    };

    public static MaterialDto ToDto(Material m) => new()
    {
        Id = m.Id,
        Slug = m.Slug,
        Name = m.Name,
        Description = m.Description,
        Icon = m.Icon,
        ColorHex = m.ColorHex,
        IsHighValue = m.IsHighValue
    };

    public static NotificationDto ToDto(Notification n) => new()
    {
        Id = n.Id,
        Title = n.Title,
        Message = n.Message,
        Type = n.Type,
        Link = n.Link,
        ColetaId = n.ColetaId,
        IsRead = n.IsRead,
        CreatedAt = n.CreatedAt
    };
}
