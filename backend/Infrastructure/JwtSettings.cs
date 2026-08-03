namespace EcoConecta.Api.Infrastructure;

public sealed class JwtSettings
{
    public const string SectionName = "Jwt";

    public string Issuer { get; set; } = "EcoConecta";
    public string Audience { get; set; } = "EcoConecta.Web";
    public string SecretKey { get; set; } = string.Empty;
    public int ExpirationHours { get; set; } = 8;
}
