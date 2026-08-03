using EcoConecta.Api.Infrastructure;
using EcoConecta.Api.Models.Dtos;
using EcoConecta.Api.Models.Entities;
using EcoConecta.Api.Services;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;

namespace EcoConecta.Api.Controllers;

[ApiController]
[Route("api/users")]
[Authorize]
public sealed class UsersController(IUserService usersService) : ControllerBase
{
    [HttpGet("me")]
    public async Task<ActionResult<UserDto>> Me(CancellationToken ct)
        => Ok(await usersService.GetProfileAsync(User.GetUserId(), ct));

    [HttpPut("me")]
    public async Task<ActionResult<UserDto>> UpdateMe(UpdateProfileRequest request, CancellationToken ct)
        => Ok(await usersService.UpdateProfileAsync(User.GetUserId(), request, ct));

    /// <summary>RN-07: listagem global de usuarios, exclusiva do Admin Voluntario.</summary>
    [HttpGet]
    [Authorize(Roles = UserRoles.AdminVoluntario)]
    public async Task<ActionResult<PagedResult<UserDto>>> List(
        [FromQuery] string? role,
        [FromQuery] string? term,
        [FromQuery] bool? verified,
        [FromQuery] int page = 1,
        [FromQuery] int pageSize = 20,
        CancellationToken ct = default)
        => Ok(await usersService.SearchAsync(role, term, verified, page, pageSize, ct));

    [HttpPatch("{id:int}/verificacao")]
    [Authorize(Roles = UserRoles.AdminVoluntario)]
    public async Task<ActionResult<UserDto>> SetVerification(int id, [FromBody] SetFlagRequest request, CancellationToken ct)
        => Ok(await usersService.SetVerificationAsync(id, request.Value, User.GetUserId(), ct));

    [HttpPatch("{id:int}/ativacao")]
    [Authorize(Roles = UserRoles.AdminVoluntario)]
    public async Task<ActionResult<UserDto>> SetActive(int id, [FromBody] SetFlagRequest request, CancellationToken ct)
        => Ok(await usersService.SetActiveAsync(id, request.Value, User.GetUserId(), ct));
}

public sealed class SetFlagRequest
{
    public bool Value { get; set; }
}

[ApiController]
[Route("api/dashboard")]
[Authorize]
public sealed class DashboardController(IDashboardService dashboard) : ControllerBase
{
    [HttpGet("residente")]
    [Authorize(Roles = UserRoles.Residente)]
    public async Task<ActionResult<ResidenteDashboardDto>> Residente(CancellationToken ct)
        => Ok(await dashboard.GetResidenteAsync(User.GetUserId(), ct));

    [HttpGet("coletor")]
    [Authorize(Roles = UserRoles.Coletor)]
    public async Task<ActionResult<ColetorDashboardDto>> Coletor(CancellationToken ct)
        => Ok(await dashboard.GetColetorAsync(User.GetUserId(), ct));

    [HttpGet("admin")]
    [Authorize(Roles = UserRoles.AdminVoluntario)]
    public async Task<ActionResult<AdminDashboardDto>> Admin(CancellationToken ct)
        => Ok(await dashboard.GetAdminAsync(ct));
}

[ApiController]
[Route("api/notificacoes")]
[Authorize]
public sealed class NotificacoesController(INotificationService notifications) : ControllerBase
{
    [HttpGet]
    public async Task<ActionResult<IEnumerable<NotificationDto>>> List([FromQuery] bool onlyUnread = false, CancellationToken ct = default)
        => Ok(await notifications.ListAsync(User.GetUserId(), onlyUnread, ct));

    [HttpGet("nao-lidas")]
    public async Task<ActionResult<object>> CountUnread(CancellationToken ct)
        => Ok(new { count = await notifications.CountUnreadAsync(User.GetUserId(), ct) });

    [HttpPost("marcar-lidas")]
    public async Task<IActionResult> MarkRead([FromQuery] int? id, CancellationToken ct)
    {
        await notifications.MarkAsReadAsync(User.GetUserId(), id, ct);
        return NoContent();
    }
}
