using System.ComponentModel.DataAnnotations;

namespace EcoConecta.Api.Models.Dtos;

public class AddressDto
{
    [Required(ErrorMessage = "A rua e obrigatoria.")]
    [StringLength(255, MinimumLength = 3)]
    public string Street { get; set; } = string.Empty;

    [Required(ErrorMessage = "O numero e obrigatorio.")]
    [StringLength(50)]
    public string Number { get; set; } = string.Empty;

    [StringLength(150)]
    public string? Complement { get; set; }

    [Required(ErrorMessage = "O bairro e obrigatorio.")]
    [StringLength(150, MinimumLength = 2)]
    public string Neighborhood { get; set; } = string.Empty;

    // RN-04: CEP validado no formato brasileiro (com ou sem hifen)
    [Required(ErrorMessage = "O CEP e obrigatorio.")]
    [RegularExpression(@"^\d{5}-?\d{3}$", ErrorMessage = "CEP invalido. Use o formato 00000-000.")]
    public string ZipCode { get; set; } = string.Empty;

    [Required(ErrorMessage = "A cidade e obrigatoria.")]
    [StringLength(150, MinimumLength = 2)]
    public string City { get; set; } = string.Empty;

    [RegularExpression(@"^[A-Za-z]{2}$", ErrorMessage = "UF invalida.")]
    public string? State { get; set; }
}

public class RegisterRequest
{
    [Required(ErrorMessage = "O nome completo e obrigatorio.")]
    [StringLength(150, MinimumLength = 3)]
    public string Name { get; set; } = string.Empty;

    [Required(ErrorMessage = "O e-mail e obrigatorio.")]
    [EmailAddress(ErrorMessage = "E-mail invalido.")]
    [StringLength(150)]
    public string Email { get; set; } = string.Empty;

    [Phone(ErrorMessage = "Telefone invalido.")]
    [StringLength(20)]
    public string? Phone { get; set; }

    [Required(ErrorMessage = "A senha e obrigatoria.")]
    [StringLength(100, MinimumLength = 8, ErrorMessage = "A senha deve ter ao menos 8 caracteres.")]
    public string Password { get; set; } = string.Empty;

    [Required(ErrorMessage = "Confirme a senha.")]
    [Compare(nameof(Password), ErrorMessage = "As senhas nao conferem.")]
    public string ConfirmPassword { get; set; } = string.Empty;

    [Required(ErrorMessage = "Selecione um perfil.")]
    public string Role { get; set; } = string.Empty;

    [Required(ErrorMessage = "O endereco e obrigatorio.")]
    public AddressDto Address { get; set; } = new();

    [Required(ErrorMessage = "Escolha uma pergunta secreta.")]
    [StringLength(255)]
    public string SecretQuestion { get; set; } = string.Empty;

    [Required(ErrorMessage = "Informe a resposta secreta.")]
    [StringLength(255, MinimumLength = 2)]
    public string SecretAnswer { get; set; } = string.Empty;

    // --- Dados de confianca (obrigatorios para Coletor, conforme a pesquisa) ---
    public string? PhotoUrl { get; set; }
    [StringLength(20)] public string? DocumentNumber { get; set; }
    [StringLength(30)] public string? VehicleType { get; set; }
    [StringLength(10)] public string? VehiclePlate { get; set; }
    [StringLength(150)] public string? CooperativeName { get; set; }
    [StringLength(500)] public string? Bio { get; set; }
}

public class LoginRequest
{
    [Required(ErrorMessage = "Informe o e-mail.")]
    [EmailAddress(ErrorMessage = "E-mail invalido.")]
    public string Email { get; set; } = string.Empty;

    [Required(ErrorMessage = "Informe a senha.")]
    public string Password { get; set; } = string.Empty;
}

/// <summary>Passo 1 da recuperacao: descobre qual pergunta secreta o usuario escolheu.</summary>
public class SecretQuestionRequest
{
    [Required][EmailAddress] public string Email { get; set; } = string.Empty;
}

public class SecretQuestionResponse
{
    public string Email { get; set; } = string.Empty;
    public string SecretQuestion { get; set; } = string.Empty;
}

/// <summary>Passo 2: e-mail + resposta secreta exata liberam a nova senha (RN-03).</summary>
public class RecoverPasswordRequest
{
    [Required][EmailAddress] public string Email { get; set; } = string.Empty;

    [Required(ErrorMessage = "Selecione a pergunta secreta.")]
    public string SecretQuestion { get; set; } = string.Empty;

    [Required(ErrorMessage = "Informe a resposta secreta.")]
    public string SecretAnswer { get; set; } = string.Empty;

    [Required(ErrorMessage = "Informe a nova senha.")]
    [StringLength(100, MinimumLength = 8, ErrorMessage = "A senha deve ter ao menos 8 caracteres.")]
    public string NewPassword { get; set; } = string.Empty;

    [Required][Compare(nameof(NewPassword), ErrorMessage = "As senhas nao conferem.")]
    public string ConfirmPassword { get; set; } = string.Empty;
}

public class ChangePasswordRequest
{
    [Required] public string CurrentPassword { get; set; } = string.Empty;
    [Required][StringLength(100, MinimumLength = 8)] public string NewPassword { get; set; } = string.Empty;
    [Required][Compare(nameof(NewPassword), ErrorMessage = "As senhas nao conferem.")]
    public string ConfirmPassword { get; set; } = string.Empty;
}

public class UpdateProfileRequest
{
    [Required][StringLength(150, MinimumLength = 3)] public string Name { get; set; } = string.Empty;
    [Phone][StringLength(20)] public string? Phone { get; set; }
    [Required] public AddressDto Address { get; set; } = new();
    public string? PhotoUrl { get; set; }
    [StringLength(20)] public string? DocumentNumber { get; set; }
    [StringLength(30)] public string? VehicleType { get; set; }
    [StringLength(10)] public string? VehiclePlate { get; set; }
    [StringLength(150)] public string? CooperativeName { get; set; }
    [StringLength(500)] public string? Bio { get; set; }
}

public class UserDto
{
    public int Id { get; set; }
    public string Name { get; set; } = string.Empty;
    public string Email { get; set; } = string.Empty;
    public string? Phone { get; set; }
    public string Role { get; set; } = string.Empty;
    public AddressDto Address { get; set; } = new();
    public string SecretQuestion { get; set; } = string.Empty;
    public string? PhotoUrl { get; set; }
    public string? DocumentNumber { get; set; }
    public string? VehicleType { get; set; }
    public string? VehiclePlate { get; set; }
    public string? CooperativeName { get; set; }
    public string? Bio { get; set; }
    public bool IsVerified { get; set; }
    public decimal RatingAverage { get; set; }
    public int RatingCount { get; set; }
    public bool IsActive { get; set; }
    public DateTimeOffset CreatedAt { get; set; }
    public DateTimeOffset? LastLoginAt { get; set; }
}

public class AuthResponse
{
    public string Token { get; set; } = string.Empty;
    public DateTimeOffset ExpiresAt { get; set; }
    public UserDto User { get; set; } = new();
}
