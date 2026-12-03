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

        var teeth = api.MapGroup("/teeth").WithTags("Teeth").WithCacheControl(CatalogCache);
        teeth.MapGet("", GetTeeth)
            .WithName("GetTeeth")
            .WithSummary("Teeth of a dentition (permanent, primary or all), sorted by FDI number.");
        teeth.MapGet("/{fdi:int}", GetTooth)
            .WithName("GetTooth")
            .WithSummary("A single tooth by FDI number (11–48 permanent, 51–85 primary).");

        var layers = api.MapGroup("/layers").WithTags("Layers").WithCacheControl(CatalogCache);
        layers.MapGet("", (IToothRepository repo) => TypedResults.Ok(repo.GetLayers()))
            .WithName("GetLayers")
            .WithSummary("The 9 anatomical layers, from the gingiva (1) to the nerves (9).");
        layers.MapGet("/{key}", GetLayer)
            .WithName("GetLayer")
            .WithSummary("A single anatomical layer by key (for example enamel, pdl, nerves).");

        api.MapGet("/overview", (IToothRepository repo) => TypedResults.Ok(repo.GetOverview()))
            .WithTags("Overview")
            .WithName("GetOverview")
            .WithSummary("Statistics, tooth types, facts and numbering systems.")
            .WithCacheControl(CatalogCache);

        api.MapGet("/quiz", GetQuiz)
            .WithTags("Quiz")
            .WithName("GetQuiz")
            .WithSummary("A random set of unique questions; with a seed the set is deterministic.")
            .WithCacheControl("no-store");

        api.MapGet("/health", () => TypedResults.Ok(new HealthInfo("ok", AppVersion)))
            .WithTags("System")
            .WithName("GetHealth")
            .WithSummary("Service status.")
            .WithCacheControl("no-store");

        // Unknown /api/* routes must answer with a JSON 404 instead of falling through to the SPA's index.html.
        api.Map("/{**path}", (string? path) => TypedResults.Problem(
                statusCode: StatusCodes.Status404NotFound,
                title: "Resource not found",
                detail: $"The route /api/{path} does not exist."))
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
                    title: "Invalid dentition",
                    detail: $"'{dentition}' is not a valid dentition. Accepted values: permanent, primary, all.");
        }
        return TypedResults.Ok(repo.GetTeeth(filter));
    }

    private static Results<Ok<Tooth>, ProblemHttpResult> GetTooth(int fdi, IToothRepository repo) =>
        repo.GetTooth(fdi) is { } tooth
            ? TypedResults.Ok(tooth)
            : TypedResults.Problem(
                statusCode: StatusCodes.Status404NotFound,
                title: "Tooth not found",
                detail: $"There is no tooth with FDI number {fdi}.");

    private static Results<Ok<ToothLayer>, ProblemHttpResult> GetLayer(string key, IToothRepository repo) =>
        repo.GetLayer(key) is { } layer
            ? TypedResults.Ok(layer)
            : TypedResults.Problem(
                statusCode: StatusCodes.Status404NotFound,
                title: "Layer not found",
                detail: $"There is no layer with the key '{key}'.");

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
