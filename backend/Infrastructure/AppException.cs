using System.Net;

namespace EcoConecta.Api.Infrastructure;

/// <summary>
/// Erro de regra de negocio. O middleware converte em ProblemDetails com o
/// status adequado, evitando try/catch espalhado pelos controllers.
/// </summary>
public class AppException(HttpStatusCode statusCode, string message) : Exception(message)
{
    public HttpStatusCode StatusCode { get; } = statusCode;

    public static AppException BadRequest(string message) => new(HttpStatusCode.BadRequest, message);
    public static AppException Unauthorized(string message) => new(HttpStatusCode.Unauthorized, message);
    public static AppException Forbidden(string message) => new(HttpStatusCode.Forbidden, message);
    public static AppException NotFound(string message) => new(HttpStatusCode.NotFound, message);
    public static AppException Conflict(string message) => new(HttpStatusCode.Conflict, message);
}
