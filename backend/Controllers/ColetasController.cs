using EcoConecta.Api.Infrastructure;
using EcoConecta.Api.Models.Dtos;
using EcoConecta.Api.Models.Entities;
using EcoConecta.Api.Repositories;
using EcoConecta.Api.Services;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;

namespace EcoConecta.Api.Controllers;

[ApiController]
[Route("api/coletas")]
[Authorize]
public sealed class ColetasController(IColetaService coletas) : ControllerBase
{
    /// <summary>
    /// Lista as coletas do usuario logado. O escopo e aplicado no service conforme o
    /// perfil: residente ve as suas, coletor ve as que aceitou, admin ve todas.
    /// </summary>
    [HttpGet]
    public async Task<ActionResult<PagedResult<ColetaDto>>> List(
        [FromQuery] string? status,
        [FromQuery] string? city,
        [FromQuery] string? neighborhood,
        [FromQuery] int? materialId,
        [FromQuery] string? term,
        [FromQuery] int page = 1,
        [FromQuery] int pageSize = 20,
        CancellationToken ct = default)
    {
        ValidateStatus(status);

        var filter = new ColetaFilter
        {
            Status = status,
            City = city,
            Neighborhood = neighborhood,
            MaterialId = materialId,
            Term = string.IsNullOrWhiteSpace(term) ? null : term.Trim(),
            Page = page,
            PageSize = pageSize
        };

        return Ok(await coletas.ListAsync(filter, User.GetUserId(), User.GetRole(), ct));
    }

    /// <summary>Mural de oportunidades do coletor: somente chamados pendentes e sem dono.</summary>
    [HttpGet("mural")]
    [Authorize(Roles = UserRoles.Coletor)]
    public async Task<ActionResult<PagedResult<ColetaDto>>> Mural(
        [FromQuery] string? city,
        [FromQuery] string? neighborhood,
        [FromQuery] int? materialId,
        [FromQuery] string? term,
        [FromQuery] int page = 1,
        [FromQuery] int pageSize = 20,
        CancellationToken ct = default)
    {
        var filter = new ColetaFilter
        {
            City = city,
            Neighborhood = neighborhood,
            MaterialId = materialId,
            Term = string.IsNullOrWhiteSpace(term) ? null : term.Trim(),
            Page = page,
            PageSize = pageSize
        };

        return Ok(await coletas.ListMuralAsync(filter, ct));
    }

    [HttpGet("{id:int}")]
    public async Task<ActionResult<ColetaDto>> GetById(int id, CancellationToken ct)
        => Ok(await coletas.GetByIdAsync(id, User.GetUserId(), User.GetRole(), ct));

    [HttpPost]
    [Authorize(Roles = UserRoles.Residente)]
    public async Task<ActionResult<ColetaDto>> Create(CreateColetaRequest request, CancellationToken ct)
    {
        var created = await coletas.CreateAsync(User.GetUserId(), request, ct);
        return CreatedAtAction(nameof(GetById), new { id = created.Id }, created);
    }

    /// <summary>RN-09: apenas um coletor consegue aceitar; os demais recebem 409.</summary>
    [HttpPost("{id:int}/aceitar")]
    [Authorize(Roles = UserRoles.Coletor)]
    public async Task<ActionResult<ColetaDto>> Accept(int id, CancellationToken ct)
        => Ok(await coletas.AcceptAsync(id, User.GetUserId(), ct));

    [HttpPost("{id:int}/concluir")]
    [Authorize(Roles = UserRoles.Coletor)]
    public async Task<ActionResult<ColetaDto>> Complete(int id, CompleteColetaRequest request, CancellationToken ct)
        => Ok(await coletas.CompleteAsync(id, User.GetUserId(), request, ct));

    [HttpPost("{id:int}/cancelar")]
    [Authorize(Roles = UserRoles.Residente)]
    public async Task<ActionResult<ColetaDto>> Cancel(int id, CancelColetaRequest request, CancellationToken ct)
        => Ok(await coletas.CancelAsync(id, User.GetUserId(), request, ct));

    [HttpPost("{id:int}/avaliar")]
    [Authorize(Roles = UserRoles.Residente)]
    public async Task<ActionResult<ColetaDto>> Rate(int id, RateColetaRequest request, CancellationToken ct)
        => Ok(await coletas.RateAsync(id, User.GetUserId(), request, ct));

    private static void ValidateStatus(string? status)
    {
        if (status is not null && !ColetaStatus.All.Contains(status))
            throw AppException.BadRequest("Status invalido.");
    }
}

[ApiController]
[Route("api/materiais")]
public sealed class MateriaisController(IMaterialRepository materials) : ControllerBase
{
    [HttpGet]
    [AllowAnonymous]
    public async Task<ActionResult<IEnumerable<MaterialDto>>> List(CancellationToken ct)
    {
        var rows = await materials.GetActiveAsync(ct);
        return Ok(rows.Select(UserMapper.ToDto));
    }
}
