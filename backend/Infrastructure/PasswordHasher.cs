using Isopoh.Cryptography.Argon2;

namespace EcoConecta.Api.Infrastructure;

/// <summary>RN-02: senha e resposta secreta nunca sao persistidas em texto plano.</summary>
public interface IPasswordHasher
{
    string Hash(string plainText);
    bool Verify(string hash, string plainText);
    /// <summary>Normaliza a resposta secreta antes do hash (case/acentos/espacos).</summary>
    string NormalizeSecretAnswer(string answer);
}

public sealed class Argon2PasswordHasher : IPasswordHasher
{
    private readonly Argon2Config _config = new()
    {
        Type = Argon2Type.HybridAddressing,   // Argon2id
        Version = Argon2Version.Nineteen,
        TimeCost = 3,
        MemoryCost = 65536,                   // 64 MB
        Lanes = 4,
        Threads = Math.Min(4, Environment.ProcessorCount),
        HashLength = 32
    };

    public string Hash(string plainText)
    {
        ArgumentException.ThrowIfNullOrWhiteSpace(plainText);

        var salt = new byte[16];
        System.Security.Cryptography.RandomNumberGenerator.Fill(salt);

        var config = new Argon2Config
        {
            Type = _config.Type,
            Version = _config.Version,
            TimeCost = _config.TimeCost,
            MemoryCost = _config.MemoryCost,
            Lanes = _config.Lanes,
            Threads = _config.Threads,
            HashLength = _config.HashLength,
            Password = System.Text.Encoding.UTF8.GetBytes(plainText),
            Salt = salt
        };

        using var argon2 = new Argon2(config);
        using var hash = argon2.Hash();
        return config.EncodeString(hash.Buffer);
    }

    public bool Verify(string hash, string plainText)
    {
        if (string.IsNullOrWhiteSpace(hash) || string.IsNullOrEmpty(plainText)) return false;

        try
        {
            return Argon2.Verify(hash, plainText);
        }
        catch
        {
            return false;
        }
    }

    /// <summary>
    /// "  São Paulo " e "sao paulo" devem liberar a recuperacao igualmente: o usuario
    /// nao deve ser punido por acento ou caixa meses depois do cadastro.
    /// </summary>
    public string NormalizeSecretAnswer(string answer)
    {
        if (string.IsNullOrWhiteSpace(answer)) return string.Empty;

        var normalized = answer.Trim().ToLowerInvariant().Normalize(System.Text.NormalizationForm.FormD);
        var sb = new System.Text.StringBuilder(normalized.Length);

        foreach (var c in normalized)
        {
            if (System.Globalization.CharUnicodeInfo.GetUnicodeCategory(c)
                != System.Globalization.UnicodeCategory.NonSpacingMark)
            {
                sb.Append(c);
            }
        }

        // colapsa espacos internos repetidos
        return string.Join(' ', sb.ToString()
            .Normalize(System.Text.NormalizationForm.FormC)
            .Split(' ', StringSplitOptions.RemoveEmptyEntries | StringSplitOptions.TrimEntries));
    }
}
