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
        var jawWord = t.Jaw == Jaw.Upper ? "superior" : "inferior";
        var sideWord = side == Side.Right ? "drept" : "stâng";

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
            Name: $"{t.ShortName} {jawWord} {sideWord}",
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
                "Inervat de nervul alveolar superior anterior, ramură a nervului infraorbitar, din nervul maxilar (V2). " +
                "Fibrele intră prin foramenul apical și se ramifică în camera pulpară, formând plexul lui Raschkow sub odontoblaste.",
            (Jaw.Upper, ToothType.Premolar) =>
                "Inervat de nervul alveolar superior mijlociu, prezent doar la o parte dintre oameni; în lipsa lui, " +
                "preiau rolul ramurile nervilor alveolari superiori anterior și posterior, toate din nervul maxilar (V2).",
            (Jaw.Upper, _) when t.Kind == ToothKind.FirstMolar && t.Dentition == Dentition.Permanent =>
                "Inervat de nervul alveolar superior posterior, desprins direct din nervul maxilar (V2). " +
                "Rădăcina mezio-vestibulară poate primi și fibre din nervul alveolar superior mijlociu — motiv pentru care uneori e nevoie de o anestezie suplimentară.",
            (Jaw.Upper, _) =>
                "Inervat de nervul alveolar superior posterior, desprins direct din nervul maxilar (V2), " +
                "care pătrunde în osul maxilar prin orificiile de pe tuberozitate.",
            (Jaw.Lower, ToothType.Incisor or ToothType.Canine) =>
                "Inervat de ramura incisivă a nervului alveolar inferior (din nervul mandibular, V3), care continuă " +
                "canalul mandibular după ce nervul mentonier iese prin gaura mentonieră. Fibrele de la linia mediană se pot încrucișa cu cele din partea opusă.",
            (Jaw.Lower, ToothType.Premolar) =>
                "Inervat de nervul alveolar inferior (din nervul mandibular, V3). Gaura mentonieră, prin care iese nervul mentonier " +
                "spre buză și bărbie, se află de obicei sub apexurile premolarilor.",
            _ =>
                "Inervat de nervul alveolar inferior (din nervul mandibular, V3), care străbate canalul mandibular pe sub apexuri " +
                "și se blochează la anestezia „la spina Spix”.",
        };

        return t.Dentition == Dentition.Primary
            ? text + " La dinții temporari inervația pulpei este mai puțin densă și scade pe măsură ce rădăcina se resoarbe."
            : text;
    }

    /// <summary>Blood supply, derived from jaw and tooth type (branches of the maxillary artery).</summary>
    private static string VesselsNote(ToothTemplate t) => (t.Jaw, t.Type) switch
    {
        (Jaw.Upper, ToothType.Incisor or ToothType.Canine) =>
            "Irigat de arterele alveolare superioare anterioare, din artera infraorbitară (ramură a arterei maxilare). " +
            "Arteriola și venula intră împreună prin foramenul apical; sângele venos se drenează spre plexul venos pterigoidian.",
        (Jaw.Upper, ToothType.Premolar) =>
            "Irigat de artera alveolară superioară mijlocie, când există, și de ramuri ale arterelor alveolare superioare anterioare și posterioare, " +
            "toate din artera maxilară.",
        (Jaw.Upper, _) =>
            "Irigat de artera alveolară superioară posterioară, ramură a arterei maxilare; venele însoțesc arterele și se varsă în plexul pterigoidian.",
        (Jaw.Lower, ToothType.Incisor or ToothType.Canine) =>
            "Irigat de ramura incisivă a arterei alveolare inferioare, ramură a arterei maxilare, care merge împreună cu nervul prin os.",
        _ =>
            "Irigat de artera alveolară inferioară, ramură a arterei maxilare, care însoțește nervul alveolar inferior prin canalul mandibular; " +
            "vena alveolară inferioară drenează sângele spre plexul pterigoidian.",
    };
}
