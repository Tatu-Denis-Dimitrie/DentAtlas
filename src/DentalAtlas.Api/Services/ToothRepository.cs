using DentalAtlas.Api.Data;
using DentalAtlas.Api.Models;

namespace DentalAtlas.Api.Services;

/// <summary>Read-only access to the dental catalogs.</summary>
public interface IToothRepository
{
    /// <summary>Teeth of one dentition (or all 52 when <paramref name="dentition"/> is null), ordered by FDI.</summary>
    IReadOnlyList<Tooth> GetTeeth(Dentition? dentition);

    Tooth? GetTooth(int fdi);

    /// <summary>The 9 layers ordered from the outermost to the innermost.</summary>
    IReadOnlyList<ToothLayer> GetLayers();

    /// <summary>A layer by its JSON key ("enamel", "pdl"…).</summary>
    ToothLayer? GetLayer(string key);

    Overview GetOverview();

    int QuizQuestionCount { get; }

    /// <summary>
    /// A sample of <paramref name="count"/> distinct quiz questions (clamped to 1…total).
    /// The same <paramref name="seed"/> always returns the same sample; without a seed the sample is random.
    /// </summary>
    IReadOnlyList<QuizQuestion> GetQuiz(int count, int? seed);
}

/// <summary>In-memory implementation over the static, immutable catalogs.</summary>
public sealed class ToothRepository : IToothRepository
{
    private readonly IReadOnlyList<Tooth> _permanent = ToothCatalog.All.Where(t => t.Dentition == Dentition.Permanent).ToArray();
    private readonly IReadOnlyList<Tooth> _primary = ToothCatalog.All.Where(t => t.Dentition == Dentition.Primary).ToArray();

    public IReadOnlyList<Tooth> GetTeeth(Dentition? dentition) => dentition switch
    {
        Dentition.Permanent => _permanent,
        Dentition.Primary => _primary,
        _ => ToothCatalog.All,
    };

    public Tooth? GetTooth(int fdi) => ToothCatalog.Find(fdi);

    public IReadOnlyList<ToothLayer> GetLayers() => LayerCatalog.All;

    public ToothLayer? GetLayer(string key) => LayerCatalog.Find(key);

    public Overview GetOverview() => OverviewCatalog.Overview;

    public int QuizQuestionCount => QuizCatalog.All.Count;

    public IReadOnlyList<QuizQuestion> GetQuiz(int count, int? seed)
    {
        var all = QuizCatalog.All;
        var n = Math.Clamp(count, 1, all.Count);
        var random = seed is { } s ? new Random(s) : Random.Shared;

        // Partial Fisher–Yates shuffle over the indices: n distinct questions.
        var indices = Enumerable.Range(0, all.Count).ToArray();
        for (var i = 0; i < n; i++)
        {
            var j = random.Next(i, indices.Length);
            (indices[i], indices[j]) = (indices[j], indices[i]);
        }
        return indices.Take(n).Select(i => all[i]).ToArray();
    }
}
