using EcoConecta.Api.Infrastructure;
using EcoConecta.Api.Models.Dtos;
using EcoConecta.Api.Models.Entities;
using EcoConecta.Api.Services;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;

namespace EcoConecta.Api.Controllers;

[ApiController]
[Route("api/auth")]
public sealed class AuthController(IAuthService auth) : ControllerBase
{
    /// <summary>Opcoes fixas de pergunta secreta e de perfil consumidas pela tela de cadastro.</summary>
    [HttpGet("options")]
    [AllowAnonymous]
    public IActionResult GetOptions() => Ok(new
    {
        secretQuestions = AuthService.SecretQuestions,
        roles = new[]
        {
            new { value = UserRoles.Residente, label = "Residente", description = "Tenho material reciclavel para doar" },
            new { value = UserRoles.Coletor, label = "Coletor", description = "Sou catador ou cooperativa e recolho material" },
            new { value = UserRoles.AdminVoluntario, label = "Admin Voluntario", description = "Acompanho e audito a operacao do projeto" }
        },
        vehicleTypes = new[]
        {
            new { value = "APe", label = "A pe / carrinho de mao", requiresPlate = false },
            new { value = "Carroca", label = "Carroca", requiresPlate = false },
            new { value = "Bicicleta", label = "Bicicleta", requiresPlate = false },
            new { value = "Moto", label = "Moto", requiresPlate = true },
            new { value = "Carro", label = "Carro", requiresPlate = true },
            new { value = "Caminhonete", label = "Caminhonete", requiresPlate = true },
            new { value = "Caminhao", label = "Caminhao", requiresPlate = true }
        }
    });

    [HttpPost("register")]
    [AllowAnonymous]
    [ProducesResponseType(typeof(AuthResponse), StatusCodes.Status201Created)]
    [ProducesResponseType(StatusCodes.Status409Conflict)]
    public async Task<ActionResult<AuthResponse>> Register(RegisterRequest request, CancellationToken ct)
    {
        var response = await auth.RegisterAsync(request, ct);
        return StatusCode(StatusCodes.Status201Created, response);
    }

    [HttpPost("login")]
    [AllowAnonymous]
    [ProducesResponseType(typeof(AuthResponse), StatusCodes.Status200OK)]
    [ProducesResponseType(StatusCodes.Status401Unauthorized)]
    public async Task<ActionResult<AuthResponse>> Login(LoginRequest request, CancellationToken ct)
        => Ok(await auth.LoginAsync(request, ct));

    /// <summary>Passo 1 da recuperacao de senha: devolve a pergunta secreta do e-mail informado.</summary>
    [HttpPost("secret-question")]
    [AllowAnonymous]
    public async Task<ActionResult<SecretQuestionResponse>> SecretQuestion(SecretQuestionRequest request, CancellationToken ct)
        => Ok(await auth.GetSecretQuestionAsync(request.Email, ct));

    /// <summary>Passo 2: valida a resposta secreta e grava a nova senha (RN-03).</summary>
    [HttpPost("recover-password")]
    [AllowAnonymous]
    public async Task<IActionResult> RecoverPassword(RecoverPasswordRequest request, CancellationToken ct)
    {
        await auth.RecoverPasswordAsync(request, ct);
        return Ok(new { message = "Senha redefinida com sucesso. Faca login com a nova senha." });
    }

    [HttpPost("change-password")]
    [Authorize]
    public async Task<IActionResult> ChangePassword(ChangePasswordRequest request, CancellationToken ct)
    {
        await auth.ChangePasswordAsync(User.GetUserId(), request, ct);
        return Ok(new { message = "Senha alterada com sucesso." });
    }
}
