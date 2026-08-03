using EcoConecta.Api.Infrastructure;
using EcoConecta.Api.Models.Dtos;
using EcoConecta.Api.Models.Entities;
using EcoConecta.Api.Repositories;

namespace EcoConecta.Api.Services;

public interface IAuthService
{
    Task<AuthResponse> RegisterAsync(RegisterRequest request, CancellationToken ct = default);
    Task<AuthResponse> LoginAsync(LoginRequest request, CancellationToken ct = default);
    Task<SecretQuestionResponse> GetSecretQuestionAsync(string email, CancellationToken ct = default);
    Task RecoverPasswordAsync(RecoverPasswordRequest request, CancellationToken ct = default);
    Task ChangePasswordAsync(int userId, ChangePasswordRequest request, CancellationToken ct = default);
}

public sealed class AuthService(
    IUserRepository users,
    IPasswordHasher hasher,
    ITokenService tokens,
    ILogger<AuthService> logger) : IAuthService
{
    /// <summary>As 5 opcoes fixas exigidas na tela de cadastro.</summary>
    public static readonly string[] SecretQuestions =
    [
        "Qual o nome do seu primeiro animal de estimacao?",
        "Qual a cidade em que sua mae nasceu?",
        "Qual o nome do seu melhor amigo de infancia?",
        "Qual o seu prato de comida favorito?",
        "Qual o nome da sua primeira escola?"
    ];

    public async Task<AuthResponse> RegisterAsync(RegisterRequest request, CancellationToken ct = default)
    {
        // RN-04: e-mail sempre normalizado em minusculas antes de qualquer verificacao.
        var email = UserMapper.NormalizeEmail(request.Email);

        if (!UserRoles.All.Contains(request.Role))
            throw AppException.BadRequest("Perfil invalido.");

        if (!SecretQuestions.Contains(request.SecretQuestion))
            throw AppException.BadRequest("Pergunta secreta invalida.");

        // RN-01: unicidade de cadastro -> 409 Conflict
        if (await users.EmailExistsAsync(email, ct))
            throw AppException.Conflict("Ja existe uma conta cadastrada com este e-mail.");

        // Requisito critico da pesquisa: o coletor entra na casa das pessoas, entao
        // documento, veiculo e foto sao obrigatorios para ele (nao para o residente).
        if (request.Role == UserRoles.Coletor)
        {
            if (string.IsNullOrWhiteSpace(request.DocumentNumber))
                throw AppException.BadRequest("Coletores precisam informar CPF ou CNPJ.");
            if (string.IsNullOrWhiteSpace(request.VehicleType))
                throw AppException.BadRequest("Coletores precisam informar o tipo de veiculo.");
            if (!VehicleTypes.All.Contains(request.VehicleType))
                throw AppException.BadRequest("Tipo de veiculo invalido.");
            if (VehicleTypes.RequiresPlate(request.VehicleType) && string.IsNullOrWhiteSpace(request.VehiclePlate))
                throw AppException.BadRequest("Informe a placa do veiculo.");
            if (string.IsNullOrWhiteSpace(request.PhotoUrl))
                throw AppException.BadRequest("A foto de perfil e obrigatoria para coletores.");
        }

        var user = new User
        {
            Name = request.Name.Trim(),
            Email = email,
            // RN-02: hash Argon2 antes de qualquer persistencia
            PasswordHash = hasher.Hash(request.Password),
            Phone = Sanitize(request.Phone),
            Role = request.Role,
            AddressStreet = request.Address.Street.Trim(),
            AddressNumber = request.Address.Number.Trim(),
            AddressComplement = Sanitize(request.Address.Complement),
            AddressNeighborhood = request.Address.Neighborhood.Trim(),
            AddressZipCode = UserMapper.NormalizeZipCode(request.Address.ZipCode),
            AddressCity = request.Address.City.Trim(),
            AddressState = request.Address.State?.Trim().ToUpperInvariant(),
            SecretQuestion = request.SecretQuestion,
            SecretAnswerHash = hasher.Hash(hasher.NormalizeSecretAnswer(request.SecretAnswer)),
            PhotoUrl = Sanitize(request.PhotoUrl),
            DocumentNumber = Sanitize(request.DocumentNumber),
            VehicleType = Sanitize(request.VehicleType),
            VehiclePlate = request.VehiclePlate?.Trim().ToUpperInvariant(),
            CooperativeName = Sanitize(request.CooperativeName),
            Bio = Sanitize(request.Bio)
        };

        user.Id = await users.InsertAsync(user, ct);
        logger.LogInformation("Novo usuario {UserId} cadastrado como {Role}", user.Id, user.Role);

        var (token, expiresAt) = tokens.CreateToken(user);
        return new AuthResponse { Token = token, ExpiresAt = expiresAt, User = UserMapper.ToDto(user) };
    }

    public async Task<AuthResponse> LoginAsync(LoginRequest request, CancellationToken ct = default)
    {
        var email = UserMapper.NormalizeEmail(request.Email);
        var user = await users.GetByEmailAsync(email, ct);

        // Mensagem unica para e-mail inexistente e senha errada: nao entregamos
        // a um atacante a informacao de quais e-mails existem na base.
        if (user is null || !hasher.Verify(user.PasswordHash, request.Password))
            throw AppException.Unauthorized("E-mail ou senha incorretos.");

        if (!user.IsActive)
            throw AppException.Forbidden("Esta conta esta desativada. Fale com um administrador.");

        await users.TouchLastLoginAsync(user.Id, ct);
        user.LastLoginAt = DateTimeOffset.UtcNow;

        var (token, expiresAt) = tokens.CreateToken(user);
        return new AuthResponse { Token = token, ExpiresAt = expiresAt, User = UserMapper.ToDto(user) };
    }

    /// <summary>
    /// RN-03, passo 1. Se o e-mail nao existir devolvemos uma pergunta plausivel em vez
    /// de 404, para o fluxo nao virar um enumerador de contas.
    /// </summary>
    public async Task<SecretQuestionResponse> GetSecretQuestionAsync(string email, CancellationToken ct = default)
    {
        var normalized = UserMapper.NormalizeEmail(email);
        var user = await users.GetByEmailAsync(normalized, ct);

        var question = user?.SecretQuestion ?? DeterministicDecoyQuestion(normalized);
        return new SecretQuestionResponse { Email = normalized, SecretQuestion = question };
    }

    /// <summary>RN-03, passo 2: e-mail + pergunta + hash da resposta devem bater.</summary>
    public async Task RecoverPasswordAsync(RecoverPasswordRequest request, CancellationToken ct = default)
    {
        var email = UserMapper.NormalizeEmail(request.Email);
        var user = await users.GetByEmailAsync(email, ct);

        var normalizedAnswer = hasher.NormalizeSecretAnswer(request.SecretAnswer);

        if (user is null
            || user.SecretQuestion != request.SecretQuestion
            || !hasher.Verify(user.SecretAnswerHash, normalizedAnswer))
        {
            logger.LogWarning("Tentativa de recuperacao falhou para {Email}", email);
            throw AppException.BadRequest("Os dados informados nao conferem com o cadastro.");
        }

        if (!user.IsActive)
            throw AppException.Forbidden("Esta conta esta desativada. Fale com um administrador.");

        await users.UpdatePasswordAsync(user.Id, hasher.Hash(request.NewPassword), ct);
        logger.LogInformation("Senha redefinida via pergunta secreta para o usuario {UserId}", user.Id);
    }

    public async Task ChangePasswordAsync(int userId, ChangePasswordRequest request, CancellationToken ct = default)
    {
        var user = await users.GetByIdAsync(userId, ct)
            ?? throw AppException.NotFound("Usuario nao encontrado.");

        if (!hasher.Verify(user.PasswordHash, request.CurrentPassword))
            throw AppException.BadRequest("A senha atual esta incorreta.");

        await users.UpdatePasswordAsync(userId, hasher.Hash(request.NewPassword), ct);
    }

    private static string? Sanitize(string? value)
        => string.IsNullOrWhiteSpace(value) ? null : value.Trim();

    /// <summary>Sempre a mesma pergunta falsa para o mesmo e-mail, senao a variacao denuncia o decoy.</summary>
    private static string DeterministicDecoyQuestion(string email)
    {
        var hash = System.Security.Cryptography.SHA256.HashData(System.Text.Encoding.UTF8.GetBytes(email));
        return SecretQuestions[hash[0] % SecretQuestions.Length];
    }
}

public static class VehicleTypes
{
    public static readonly string[] All =
        ["Carroca", "Bicicleta", "Moto", "Carro", "Caminhonete", "Caminhao", "APe"];

    public static bool RequiresPlate(string vehicleType)
        => vehicleType is "Moto" or "Carro" or "Caminhonete" or "Caminhao";
}
