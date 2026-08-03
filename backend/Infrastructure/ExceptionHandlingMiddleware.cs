using System.Net;
using System.Text.Json;
using Microsoft.AspNetCore.Mvc;

namespace EcoConecta.Api.Infrastructure;

public sealed class ExceptionHandlingMiddleware(RequestDelegate next, ILogger<ExceptionHandlingMiddleware> logger)
{
    private static readonly JsonSerializerOptions JsonOptions =
        new(JsonSerializerDefaults.Web);

    public async Task InvokeAsync(HttpContext context)
    {
        try
        {
            await next(context);
        }
        catch (AppException ex)
        {
            logger.LogInformation("Regra de negocio violada: {Message}", ex.Message);
            await WriteProblemAsync(context, ex.StatusCode, ex.Message);
        }
        catch (Exception ex)
        {
            logger.LogError(ex, "Erro nao tratado em {Path}", context.Request.Path);
            await WriteProblemAsync(context, HttpStatusCode.InternalServerError,
                "Ocorreu um erro inesperado. Tente novamente em instantes.");
        }
    }

    private static async Task WriteProblemAsync(HttpContext context, HttpStatusCode status, string detail)
    {
        if (context.Response.HasStarted) return;

        context.Response.Clear();
        context.Response.StatusCode = (int)status;
        context.Response.ContentType = "application/problem+json";

        var problem = new ProblemDetails
        {
            Status = (int)status,
            Title = ReasonFor(status),
            Detail = detail,
            Instance = context.Request.Path
        };

        await context.Response.WriteAsync(JsonSerializer.Serialize(problem, JsonOptions));
    }

    private static string ReasonFor(HttpStatusCode status) => status switch
    {
        HttpStatusCode.BadRequest => "Requisicao invalida",
        HttpStatusCode.Unauthorized => "Nao autenticado",
        HttpStatusCode.Forbidden => "Acesso negado",
        HttpStatusCode.NotFound => "Nao encontrado",
        HttpStatusCode.Conflict => "Conflito",
        _ => "Erro interno"
    };
}
