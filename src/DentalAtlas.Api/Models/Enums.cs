namespace DentalAtlas.Api.Models;

// All enums are serialized as kebab-case-lower strings ("first-molar", "pdl"…) by the
// JsonStringEnumConverter registered in Program.cs — they mirror the string unions in frontend/src/types.ts.

public enum Dentition { Permanent, Primary }

public enum Jaw { Upper, Lower }

/// <summary>The patient's side (anatomical right/left), not the viewer's.</summary>
public enum Side { Right, Left }

public enum ToothType { Incisor, Canine, Premolar, Molar }

public enum ToothKind
{
    CentralIncisor,
    LateralIncisor,
    Canine,
    FirstPremolar,
    SecondPremolar,
    FirstMolar,
    SecondMolar,
    ThirdMolar,
}

/// <summary>Anatomical layers, from the outermost (gingiva) to the innermost (nerves).</summary>
public enum LayerKey { Gingiva, Bone, Pdl, Cementum, Enamel, Dentin, Pulp, Vessels, Nerves }

/// <summary>hard = mineralized tooth tissue, soft = pulp/nerves/vessels, support = periodontium.</summary>
public enum LayerCategory { Hard, Soft, Support }

public enum NumberingSystem { Fdi, Universal, Palmer }
