using System.Reflection;
using DentalAtlas.Api.Models;
using DentalAtlas.Api.Services;
using Microsoft.AspNetCore.Http.HttpResults;

namespace DentalAtlas.Api.Endpoints;

/// <summary>The REST API under /api (docs/SPEC.md §4.1).</summary>
public static class DentalApiEndpoints
{
    /// <summary>Cache policy for the static catalogs (content changes only with a new deployment).</summary>
    private const string CatalogCache = "public, max-age=300";

    public static IEndpointRouteBuilder MapDentalApi(this IEndpointRouteBuilder app)
    {
        var api = app.MapGroup("/api");

        var teeth = api.MapGroup("/teeth").WithTags("Dinți").WithCacheControl(CatalogCache);
        teeth.MapGet("", GetTeeth)
            .WithName("GetTeeth")
            .WithSummary("Lista dinților unei dentiții (permanent, primary sau all), sortată după numărul FDI.");
        teeth.MapGet("/{fdi:int}", GetTooth)
            .WithName("GetTooth")
            .WithSummary("Un dinte, după numărul FDI (11–48 permanenți, 51–85 temporari).");

        var layers = api.MapGroup("/layers").WithTags("Straturi").WithCacheControl(CatalogCache);
        layers.MapGet("", (IToothRepository repo) => TypedResults.Ok(repo.GetLayers()))
            .WithName("GetLayers")
            .WithSummary("Cele 9 straturi anatomice, de la gingie (1) la nervi (9).");
        layers.MapGet("/{key}", GetLayer)
            .WithName("GetLayer")
            .WithSummary("Un strat anatomic, după cheie (de exemplu enamel, pdl, nerves).");

        api.MapGet("/overview", (IToothRepository repo) => TypedResults.Ok(repo.GetOverview()))
            .WithTags("Prezentare")
            .WithName("GetOverview")
            .WithSummary("Statistici, tipuri de dinți, curiozități și sisteme de numerotare.")
            .WithCacheControl(CatalogCache);

        api.MapGet("/quiz", GetQuiz)
            .WithTags("Quiz")
            .WithName("GetQuiz")
            .WithSummary("Un set aleator de întrebări unice; cu seed, setul este determinist.")
            .WithCacheControl("no-store");

        api.MapGet("/health", () => TypedResults.Ok(new HealthInfo("ok", AppVersion)))
            .WithTags("Sistem")
            .WithName("GetHealth")
            .WithSummary("Starea serviciului.")
            .WithCacheControl("no-store");

        // Unknown /api/* routes must answer with a JSON 404 instead of falling through to the SPA's index.html.
        api.Map("/{**path}", (string? path) => TypedResults.Problem(
                statusCode: StatusCodes.Status404NotFound,
                title: "Resursa nu există",
                detail: $"Ruta „/api/{path}” nu există."))
            .ExcludeFromDescription();

        return app;
    }

    private static Results<Ok<IReadOnlyList<Tooth>>, ProblemHttpResult> GetTeeth(IToothRepository repo, string? dentition = "permanent")
    {
        Dentition? filter;
        switch (dentition?.Trim().ToLowerInvariant())
        {
            case null or "" or "permanent": filter = Dentition.Permanent; break;
            case "primary": filter = Dentition.Primary; break;
            case "all": filter = null; break;
            default:
                return TypedResults.Problem(
                    statusCode: StatusCodes.Status400BadRequest,
                    title: "Dentiție invalidă",
                    detail: $"Valoarea „{dentition}” nu este validă. Valori acceptate: permanent, primary, all.");
        }
        return TypedResults.Ok(repo.GetTeeth(filter));
    }

    private static Results<Ok<Tooth>, ProblemHttpResult> GetTooth(int fdi, IToothRepository repo) =>
        repo.GetTooth(fdi) is { } tooth
            ? TypedResults.Ok(tooth)
            : TypedResults.Problem(
                statusCode: StatusCodes.Status404NotFound,
                title: "Dintele nu există",
                detail: $"Nu există niciun dinte cu numărul FDI {fdi}.");

    private static Results<Ok<ToothLayer>, ProblemHttpResult> GetLayer(string key, IToothRepository repo) =>
        repo.GetLayer(key) is { } layer
            ? TypedResults.Ok(layer)
            : TypedResults.Problem(
                statusCode: StatusCodes.Status404NotFound,
                title: "Stratul nu există",
                detail: $"Nu există niciun strat cu cheia „{key}”.");

    private static Ok<IReadOnlyList<QuizQuestion>> GetQuiz(IToothRepository repo, int count = 8, int? seed = null) =>
        TypedResults.Ok(repo.GetQuiz(count, seed));

    private static readonly string AppVersion =
        (typeof(DentalApiEndpoints).Assembly.GetCustomAttribute<AssemblyInformationalVersionAttribute>()?.InformationalVersion ?? "1.0.0")
        .Split('+')[0];

    /// <summary>Sets Cache-Control on successful responses (errors are never cached).</summary>
    private static TBuilder WithCacheControl<TBuilder>(this TBuilder builder, string value) where TBuilder : IEndpointConventionBuilder =>
        builder.AddEndpointFilter(async (context, next) =>
        {
            var result = await next(context);
            // Results<T1, T2> unions wrap the actual result.
            var actual = result is INestedHttpResult nested ? nested.Result : result;
            if (actual is not IStatusCodeHttpResult { StatusCode: >= 400 })
                context.HttpContext.Response.Headers.CacheControl = value;
            return result;
        });
}
