using DentalAtlas.Api.Models;

namespace DentalAtlas.Api.Data;

/// <summary>Average measurements of one tooth kind, in mm (crown, root, MD, MD cervical, BL, BL cervical).</summary>
internal readonly record struct Dims(
    double Crown, double Root, double Md, double MdCervical, double Bl, double BlCervical)
{
    public ToothDimensions ToDto() =>
        new(Crown, Root, Math.Round(Crown + Root, 1), Md, MdCervical, Bl, BlCervical);
}

/// <summary>A layer note without the layer key: thickness (optional) + text.</summary>
internal readonly record struct LayerText(string? Thickness, string Note);

/// <summary>
/// Content and measurements of one tooth kind in one jaw (e.g. the permanent upper first molar).
/// <see cref="ToothCatalog"/> expands every template into the right and left tooth, computing numbers, names and sides.
/// </summary>
internal sealed record ToothTemplate
{
    public required Dentition Dentition { get; init; }
    public required Jaw Jaw { get; init; }
    public required int Position { get; init; }
    public required ToothKind Kind { get; init; }
    /// <summary>e.g. "Primul molar", "Incisiv central temporar".</summary>
    public required string ShortName { get; init; }
    public string? PopularName { get; init; }
    public required string Description { get; init; }
    public required string[] Functions { get; init; }
    public required string Eruption { get; init; }
    public required string RootCompletion { get; init; }
    public string? Exfoliation { get; init; }
    public required Dims Dims { get; init; }
    public required ToothRoots Roots { get; init; }
    public required ToothCusps Cusps { get; init; }
    public required LayerText Enamel { get; init; }
    public required LayerText Dentin { get; init; }
    public required LayerText Pulp { get; init; }
    public LayerText? Cementum { get; init; }
    public required string[] ClinicalNotes { get; init; }
    public required string FunFact { get; init; }

    public ToothType Type => TypeOf(Kind);

    public static ToothType TypeOf(ToothKind kind) => kind switch
    {
        ToothKind.CentralIncisor or ToothKind.LateralIncisor => ToothType.Incisor,
        ToothKind.Canine => ToothType.Canine,
        ToothKind.FirstPremolar or ToothKind.SecondPremolar => ToothType.Premolar,
        _ => ToothType.Molar,
    };
}

/// <summary>Small helpers that keep the content files compact and readable.</summary>
internal static class T
{
    public static ToothRoots Roots(int count, string[] names, string canals, int typicalCanals, string description) =>
        new(count, names, canals, typicalCanals, description);

    public static ToothCusps Cusps(int count, string[] names, string description) => new(count, names, description);

    public static LayerText Note(string? thickness, string note) => new(thickness, note);

    public static readonly string[] SingleRoot = ["unică"];
    public static readonly string[] UpperMolarRoots = ["mezio-vestibulară", "disto-vestibulară", "palatinală"];
    public static readonly string[] LowerMolarRoots = ["mezială", "distală"];
}
