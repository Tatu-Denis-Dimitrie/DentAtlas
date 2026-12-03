using System.Collections.Frozen;
using DentalAtlas.Api.Models;

namespace DentalAtlas.Api.Data;

/// <summary>
/// The 52 teeth (32 permanent + 20 primary), built once from the per-kind templates and immutable afterwards.
/// </summary>
public static class ToothCatalog
{
    private static readonly Lazy<Catalog> Instance = new(Build);

    /// <summary>All teeth ordered by FDI number.</summary>
    public static IReadOnlyList<Tooth> All => Instance.Value.Teeth;

    public static Tooth? Find(int fdi) => Instance.Value.ByFdi.GetValueOrDefault(fdi);

    internal static IReadOnlyList<ToothTemplate> Templates =>
        [.. PermanentUpperTeeth.Templates, .. PermanentLowerTeeth.Templates, .. PrimaryTeeth.Templates];

    private sealed record Catalog(IReadOnlyList<Tooth> Teeth, FrozenDictionary<int, Tooth> ByFdi);

    private static Catalog Build()
    {
        var teeth = Templates
            .SelectMany(t => new[] { Expand(t, Side.Right), Expand(t, Side.Left) })
            .OrderBy(t => t.Fdi)
            .ToArray();
        return new Catalog(teeth, teeth.ToFrozenDictionary(t => t.Fdi));
    }

    private static Tooth Expand(ToothTemplate t, Side side)
    {
        var quadrant = ToothNumbering.QuadrantOf(t.Dentition, t.Jaw, side);
        var jawWord = t.Jaw == Jaw.Upper ? "Upper" : "Lower";
        var sideWord = side == Side.Right ? "right" : "left";

        return new Tooth(
            Fdi: ToothNumbering.Fdi(quadrant, t.Position),
            Universal: ToothNumbering.Universal(quadrant, t.Position),
            Palmer: ToothNumbering.Palmer(quadrant, t.Position),
            Dentition: t.Dentition,
            Jaw: t.Jaw,
            Side: side,
            Quadrant: quadrant,
            Position: t.Position,
            Type: t.Type,
            Kind: t.Kind,
            Name: $"{jawWord} {sideWord} {char.ToLowerInvariant(t.ShortName[0])}{t.ShortName[1..]}",
            ShortName: t.ShortName,
            PopularName: t.PopularName,
            Description: t.Description,
            Functions: t.Functions,
            Eruption: t.Eruption,
            RootCompletion: t.RootCompletion,
            Exfoliation: t.Dentition == Dentition.Primary ? t.Exfoliation : null,
            Dimensions: t.Dims.ToDto(),
            Roots: t.Roots,
            Cusps: t.Cusps,
            LayerNotes: LayerNotes(t),
            ClinicalNotes: t.ClinicalNotes,
            FunFact: t.FunFact);
    }

    private static ToothLayerNote[] LayerNotes(ToothTemplate t)
    {
        var notes = new List<ToothLayerNote>
        {
            new(LayerKey.Enamel, t.Enamel.Thickness, t.Enamel.Note),
            new(LayerKey.Dentin, t.Dentin.Thickness, t.Dentin.Note),
            new(LayerKey.Pulp, t.Pulp.Thickness, t.Pulp.Note),
        };
        if (t.Cementum is { } c) notes.Add(new(LayerKey.Cementum, c.Thickness, c.Note));
        notes.Add(new(LayerKey.Vessels, null, VesselsNote(t)));
        notes.Add(new(LayerKey.Nerves, null, NervesNote(t)));
        return [.. notes];
    }

    /// <summary>Innervation, derived from jaw and tooth type (branches of the trigeminal nerve).</summary>
    private static string NervesNote(ToothTemplate t)
    {
        var text = (t.Jaw, t.Type) switch
        {
            (Jaw.Upper, ToothType.Incisor or ToothType.Canine) =>
                "Supplied by the anterior superior alveolar nerve, a branch of the infraorbital nerve from the maxillary nerve (V2). " +
                "The fibers enter through the apical foramen and branch in the pulp chamber, forming the plexus of Raschkow beneath the odontoblasts.",
            (Jaw.Upper, ToothType.Premolar) =>
                "Supplied by the middle superior alveolar nerve, which only some people have; when it is absent, " +
                "branches of the anterior and posterior superior alveolar nerves take over, all from the maxillary nerve (V2).",
            (Jaw.Upper, _) when t.Kind == ToothKind.FirstMolar && t.Dentition == Dentition.Permanent =>
                "Supplied by the posterior superior alveolar nerve, which leaves the maxillary nerve (V2) directly. " +
                "The mesiobuccal root may also receive fibers from the middle superior alveolar nerve, which is why an extra injection is sometimes needed.",
            (Jaw.Upper, _) =>
                "Supplied by the posterior superior alveolar nerve, which leaves the maxillary nerve (V2) directly " +
                "and enters the maxilla through small foramina on the tuberosity.",
            (Jaw.Lower, ToothType.Incisor or ToothType.Canine) =>
                "Supplied by the incisive branch of the inferior alveolar nerve (from the mandibular nerve, V3), which continues " +
                "the mandibular canal after the mental nerve leaves through the mental foramen. Fibers near the midline may cross over from the opposite side.",
            (Jaw.Lower, ToothType.Premolar) =>
                "Supplied by the inferior alveolar nerve (from the mandibular nerve, V3). The mental foramen, through which the mental nerve exits " +
                "toward the lip and chin, usually lies below the premolar apices.",
            _ =>
                "Supplied by the inferior alveolar nerve (from the mandibular nerve, V3), which runs through the mandibular canal beneath the apices " +
                "and is the nerve targeted by the inferior alveolar nerve block.",
        };

        return t.Dentition == Dentition.Primary
            ? text + " In primary teeth the pulp innervation is less dense and fades as the root resorbs."
            : text;
    }

    /// <summary>Blood supply, derived from jaw and tooth type (branches of the maxillary artery).</summary>
    private static string VesselsNote(ToothTemplate t) => (t.Jaw, t.Type) switch
    {
        (Jaw.Upper, ToothType.Incisor or ToothType.Canine) =>
            "Supplied by the anterior superior alveolar arteries, from the infraorbital artery (a branch of the maxillary artery). " +
            "The arteriole and venule enter together through the apical foramen; venous blood drains into the pterygoid venous plexus.",
        (Jaw.Upper, ToothType.Premolar) =>
            "Supplied by the middle superior alveolar artery when present, and by branches of the anterior and posterior superior alveolar arteries, " +
            "all from the maxillary artery.",
        (Jaw.Upper, _) =>
            "Supplied by the posterior superior alveolar artery, a branch of the maxillary artery; the veins follow the arteries and drain into the pterygoid plexus.",
        (Jaw.Lower, ToothType.Incisor or ToothType.Canine) =>
            "Supplied by the incisive branch of the inferior alveolar artery, a branch of the maxillary artery that runs with the nerve through the bone.",
        _ =>
            "Supplied by the inferior alveolar artery, a branch of the maxillary artery that accompanies the inferior alveolar nerve through the mandibular canal; " +
            "the inferior alveolar vein drains blood into the pterygoid plexus.",
    };
}