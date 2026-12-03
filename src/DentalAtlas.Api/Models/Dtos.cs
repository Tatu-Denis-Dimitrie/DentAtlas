namespace DentalAtlas.Api.Models;

// DTOs of the public JSON contract (docs/SPEC.md §4, frontend/src/types.ts).
// Serialized with camelCase property names; nullable members are written as null.

/// <summary>Average dimensions in millimetres (Wheeler / Ash style averages).</summary>
public sealed record ToothDimensions(
    double CrownHeight,
    double RootLength,
    double TotalLength,
    double Mesiodistal,
    double MesiodistalCervical,
    double Buccolingual,
    double BuccolingualCervical);

public sealed record ToothRoots(
    int Count,
    IReadOnlyList<string> Names,
    string Canals,
    int TypicalCanals,
    string Description);

public sealed record ToothCusps(int Count, IReadOnlyList<string> Names, string Description);

/// <summary>Per-tooth specifics of one anatomical layer (e.g. the enamel thickness of this tooth).</summary>
public sealed record ToothLayerNote(LayerKey Layer, string? Thickness, string Note);

public sealed record Tooth(
    int Fdi,
    string Universal,
    string Palmer,
    Dentition Dentition,
    Jaw Jaw,
    Side Side,
    int Quadrant,
    int Position,
    ToothType Type,
    ToothKind Kind,
    string Name,
    string ShortName,
    string? PopularName,
    string Description,
    IReadOnlyList<string> Functions,
    string Eruption,
    string RootCompletion,
    string? Exfoliation,
    ToothDimensions Dimensions,
    ToothRoots Roots,
    ToothCusps Cusps,
    IReadOnlyList<ToothLayerNote> LayerNotes,
    IReadOnlyList<string> ClinicalNotes,
    string FunFact);

public sealed record ToothLayer(
    LayerKey Key,
    string Name,
    string ScientificName,
    LayerCategory Category,
    string Color,
    int Order,
    string ShortDescription,
    string Description,
    string Composition,
    string Thickness,
    IReadOnlyList<string> Functions,
    IReadOnlyList<string> Facts);

public sealed record ToothTypeInfo(
    ToothType Type,
    string Name,
    string PluralName,
    int PermanentCount,
    int PrimaryCount,
    string Function,
    string Description,
    string Shape);

public sealed record OverviewStat(string Value, string Label, string Detail);

/// <summary>A short fact; <see cref="Icon"/> is a lucide icon name hint for the frontend.</summary>
public sealed record OverviewFact(string Title, string Text, string? Icon);

public sealed record NumberingSystemInfo(NumberingSystem Key, string Name, string Description, string Example);

public sealed record Overview(
    string Title,
    string Tagline,
    IReadOnlyList<OverviewStat> Stats,
    IReadOnlyList<ToothTypeInfo> ToothTypes,
    IReadOnlyList<OverviewFact> Facts,
    IReadOnlyList<NumberingSystemInfo> NumberingSystems);

public sealed record QuizQuestion(
    int Id,
    string Question,
    IReadOnlyList<string> Options,
    int CorrectIndex,
    string Explanation,
    string Category,
    int? RelatedFdi = null,
    LayerKey? RelatedLayer = null);

public sealed record HealthInfo(string Status, string Version);
