using System.Net;
using System.Text.Json;
using Microsoft.AspNetCore.Mvc.Testing;

namespace DentalAtlas.Tests;

public class ApiTests(WebApplicationFactory<Program> factory) : IClassFixture<WebApplicationFactory<Program>>
{
    private readonly HttpClient _client = factory.CreateClient();

    private async Task<(HttpResponseMessage Response, JsonElement Json)> GetJson(string url)
    {
        var response = await _client.GetAsync(url);
        var body = await response.Content.ReadAsStringAsync();
        using var doc = JsonDocument.Parse(body);
        return (response, doc.RootElement.Clone());
    }

    [Theory]
    [InlineData("/api/teeth", 32)]
    [InlineData("/api/teeth?dentition=permanent", 32)]
    [InlineData("/api/teeth?dentition=primary", 20)]
    [InlineData("/api/teeth?dentition=all", 52)]
    public async Task Teeth_endpoint_filters_by_dentition(string url, int expected)
    {
        var (response, json) = await GetJson(url);

        Assert.Equal(HttpStatusCode.OK, response.StatusCode);
        Assert.Equal("application/json", response.Content.Headers.ContentType?.MediaType);
        Assert.Equal(expected, json.GetArrayLength());

        var fdis = json.EnumerateArray().Select(t => t.GetProperty("fdi").GetInt32()).ToList();
        Assert.Equal(fdis.Order(), fdis);
        Assert.Contains("max-age", response.Headers.CacheControl?.ToString());
    }

    [Fact]
    public async Task Tooth_16_serializes_with_the_frontend_contract()
    {
        var (response, t) = await GetJson("/api/teeth/16");

        Assert.Equal(HttpStatusCode.OK, response.StatusCode);
        Assert.Equal(16, t.GetProperty("fdi").GetInt32());
        Assert.Equal("3", t.GetProperty("universal").GetString());
        Assert.Equal("6┘", t.GetProperty("palmer").GetString());
        Assert.Equal("permanent", t.GetProperty("dentition").GetString());
        Assert.Equal("upper", t.GetProperty("jaw").GetString());
        Assert.Equal("right", t.GetProperty("side").GetString());
        Assert.Equal("molar", t.GetProperty("type").GetString());
        Assert.Equal("first-molar", t.GetProperty("kind").GetString());
        Assert.Equal("Primul molar superior drept", t.GetProperty("name").GetString());
        Assert.Equal(JsonValueKind.Null, t.GetProperty("exfoliation").ValueKind);
        Assert.Equal(3, t.GetProperty("roots").GetProperty("count").GetInt32());
        Assert.True(t.GetProperty("dimensions").GetProperty("totalLength").GetDouble() > 20);

        var layerKeys = t.GetProperty("layerNotes").EnumerateArray().Select(n => n.GetProperty("layer").GetString()).ToList();
        Assert.Contains("enamel", layerKeys);
        Assert.Contains("nerves", layerKeys);
    }

    [Fact]
    public async Task Json_does_not_escape_diacritics_or_palmer_symbols()
    {
        var body = await _client.GetStringAsync("/api/teeth/26");

        Assert.Contains("„", body);
        Assert.Contains("stâng", body);
        Assert.Contains("└6", body);
        Assert.DoesNotContain("\\u", body);
    }

    [Theory]
    [InlineData("/api/teeth/99")]
    [InlineData("/api/teeth/19")]
    [InlineData("/api/layers/crown")]
    [InlineData("/api/unknown")]
    [InlineData("/api/teeth/16/extra")]
    public async Task Unknown_resources_return_problem_json_404(string url)
    {
        var response = await _client.GetAsync(url);

        Assert.Equal(HttpStatusCode.NotFound, response.StatusCode);
        Assert.Equal("application/problem+json", response.Content.Headers.ContentType?.MediaType);
        Assert.Null(response.Headers.CacheControl?.MaxAge);
    }

    [Fact]
    public async Task Invalid_dentition_returns_problem_json_400()
    {
        var (response, json) = await GetJson("/api/teeth?dentition=adult");

        Assert.Equal(HttpStatusCode.BadRequest, response.StatusCode);
        Assert.Equal("application/problem+json", response.Content.Headers.ContentType?.MediaType);
        Assert.Equal(400, json.GetProperty("status").GetInt32());
    }

    [Fact]
    public async Task Layers_are_ordered_and_findable_by_key()
    {
        var (response, layers) = await GetJson("/api/layers");
        Assert.Equal(HttpStatusCode.OK, response.StatusCode);
        Assert.Equal(9, layers.GetArrayLength());
        Assert.Equal(
            ["gingiva", "bone", "pdl", "cementum", "enamel", "dentin", "pulp", "vessels", "nerves"],
            layers.EnumerateArray().Select(l => l.GetProperty("key").GetString()!).ToArray());
        Assert.Equal("support", layers[0].GetProperty("category").GetString());

        var (r2, pdl) = await GetJson("/api/layers/pdl");
        Assert.Equal(HttpStatusCode.OK, r2.StatusCode);
        Assert.Equal("#f4a7b9", pdl.GetProperty("color").GetString());
    }

    [Fact]
    public async Task Overview_contains_types_and_numbering_systems()
    {
        var (response, o) = await GetJson("/api/overview");

        Assert.Equal(HttpStatusCode.OK, response.StatusCode);
        Assert.Equal("DentAtlas", o.GetProperty("title").GetString());
        Assert.Equal(4, o.GetProperty("toothTypes").GetArrayLength());
        Assert.Equal("incisor", o.GetProperty("toothTypes")[0].GetProperty("type").GetString());
        Assert.Equal(
            ["fdi", "universal", "palmer"],
            o.GetProperty("numberingSystems").EnumerateArray().Select(s => s.GetProperty("key").GetString()!).ToArray());
    }

    [Fact]
    public async Task Quiz_respects_count_and_is_deterministic_with_a_seed()
    {
        var (response, a) = await GetJson("/api/quiz?count=5&seed=42");
        var (_, b) = await GetJson("/api/quiz?count=5&seed=42");

        Assert.Equal(HttpStatusCode.OK, response.StatusCode);
        Assert.Equal("no-store", response.Headers.CacheControl?.ToString());
        var idsA = a.EnumerateArray().Select(q => q.GetProperty("id").GetInt32()).ToList();
        var idsB = b.EnumerateArray().Select(q => q.GetProperty("id").GetInt32()).ToList();
        Assert.Equal(5, idsA.Count);
        Assert.Equal(idsA, idsB);
        Assert.Equal(5, idsA.Distinct().Count());
    }

    [Theory]
    [InlineData("/api/quiz", 8)]
    [InlineData("/api/quiz?count=0", 1)]
    [InlineData("/api/quiz?count=1000", -1)]
    public async Task Quiz_count_is_clamped(string url, int expected)
    {
        var (_, quiz) = await GetJson(url);
        if (expected > 0) Assert.Equal(expected, quiz.GetArrayLength());
        else Assert.Equal(DentalAtlas.Api.Data.QuizCatalog.All.Count, quiz.GetArrayLength());
    }

    [Fact]
    public async Task Health_reports_ok()
    {
        var (response, json) = await GetJson("/api/health");

        Assert.Equal(HttpStatusCode.OK, response.StatusCode);
        Assert.Equal("ok", json.GetProperty("status").GetString());
        Assert.False(string.IsNullOrWhiteSpace(json.GetProperty("version").GetString()));
    }

    [Fact]
    public async Task OpenApi_document_is_available()
    {
        var (response, doc) = await GetJson("/openapi/v1.json");

        Assert.Equal(HttpStatusCode.OK, response.StatusCode);
        var paths = doc.GetProperty("paths");
        Assert.True(paths.TryGetProperty("/api/teeth", out _));
        Assert.True(paths.TryGetProperty("/api/teeth/{fdi}", out _));
    }

    [Fact]
    public async Task Spa_routes_fall_back_to_index_html()
    {
        var response = await _client.GetAsync("/despre/orice-ruta");

        Assert.Equal(HttpStatusCode.OK, response.StatusCode);
        Assert.Equal("text/html", response.Content.Headers.ContentType?.MediaType);
        Assert.Equal("no-cache", response.Headers.CacheControl?.ToString());
    }
}
