using System.Text.Encodings.Web;
using System.Text.Json;
using System.Text.Json.Serialization;
using DentalAtlas.Api.Endpoints;
using DentalAtlas.Api.Services;
using Microsoft.AspNetCore.ResponseCompression;

var builder = WebApplication.CreateBuilder(args);

builder.Services.AddProblemDetails();
builder.Services.AddOpenApi();
builder.Services.AddSingleton<IToothRepository, ToothRepository>();

// JSON contract (docs/SPEC.md §4): camelCase (web defaults), enums as kebab-case strings ("first-molar"),
// and no \u-escaping of non-ASCII text such as en dashes or the Palmer symbols ┘└┐┌.
builder.Services.ConfigureHttpJsonOptions(options =>
{
    options.SerializerOptions.Converters.Add(new JsonStringEnumConverter(JsonNamingPolicy.KebabCaseLower));
    options.SerializerOptions.Encoder = JavaScriptEncoder.UnsafeRelaxedJsonEscaping;
});

builder.Services.AddResponseCompression(options =>
{
    options.EnableForHttps = true;
    options.Providers.Add<BrotliCompressionProvider>();
    options.Providers.Add<GzipCompressionProvider>();
    options.MimeTypes = ResponseCompressionDefaults.MimeTypes.Concat(["application/problem+json", "image/svg+xml"]);
});

const string DevCorsPolicy = "vite-dev-servers";
builder.Services.AddCors(options => options.AddPolicy(DevCorsPolicy, policy => policy
    .SetIsOriginAllowed(origin =>
        Uri.TryCreate(origin, UriKind.Absolute, out var uri)
        && uri.Host is "localhost" or "127.0.0.1"
        && uri.Port is >= 5173 and <= 5199)
    .AllowAnyHeader()
    .AllowAnyMethod()));

var app = builder.Build();

if (!app.Environment.IsDevelopment())
{
    app.UseExceptionHandler();
    app.UseHsts();
}
app.UseStatusCodePages();
app.UseResponseCompression();

if (app.Environment.IsDevelopment())
{
    app.UseCors(DevCorsPolicy);
}

// Static SPA (built by Vite into wwwroot). Files under /assets/ are content-hashed => cached forever;
// everything else (index.html, favicon) is revalidated on every visit.
app.UseDefaultFiles();
app.UseStaticFiles(new StaticFileOptions { OnPrepareResponse = ctx => SetStaticCacheHeaders(ctx.Context) });

app.MapOpenApi();
app.MapDentalApi();
app.MapFallbackToFile("index.html", new StaticFileOptions
{
    OnPrepareResponse = ctx => ctx.Context.Response.Headers.CacheControl = "no-cache",
});

app.Run();

static void SetStaticCacheHeaders(HttpContext context) =>
    context.Response.Headers.CacheControl = context.Request.Path.StartsWithSegments("/assets")
        ? "public, max-age=31536000, immutable"
        : "no-cache";

/// <summary>Entry point; public so that integration tests can use WebApplicationFactory&lt;Program&gt;.</summary>
public partial class Program { }
