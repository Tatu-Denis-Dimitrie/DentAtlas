using DentalAtlas.Api.Models;
using static DentalAtlas.Api.Data.T;

namespace DentalAtlas.Api.Data;

/// <summary>Primary (deciduous, "baby") teeth: FDI quadrants 5–8. Measurements: Wheeler-style averages.</summary>
internal static class PrimaryTeeth
{
    private static readonly string[] FourUpperCusps = ["mesiobuccal", "distobuccal", "mesiopalatal", "distopalatal"];
    private static readonly string[] FourLowerCusps = ["mesiobuccal", "distobuccal", "mesiolingual", "distolingual"];
    private static readonly string[] FiveLowerCusps = ["mesiobuccal", "distobuccal", "distal", "mesiolingual", "distolingual"];
    private const string ThinEnamel = "≈ 1 mm";

    public static readonly ToothTemplate[] Templates =
    [
        // ---------------------------------------------------------------- upper (quadrants 5, 6)
        new()
        {
            Dentition = Dentition.Primary, Jaw = Jaw.Upper, Position = 1, Kind = ToothKind.CentralIncisor,
            ShortName = "Primary central incisor",
            Description =
                "The primary incisor with the widest crown, wider than it is tall, a feature unique among incisors. The labial surface is smooth, without mamelons, " +
                "and the neck shows a marked constriction. The root is long compared with the crown and tilts labially, " +
                "leaving room for the germ of the permanent tooth on the palatal side.",
            Functions =
            [
                "Cuts the soft food of a young child",
                "Helps speech develop",
                "Keeps the space for the permanent incisor",
            ],
            Eruption = "8–12 months", RootCompletion = "1.5 years", Exfoliation = "6–7 years",
            Dims = new(6.0, 10.0, 6.5, 4.5, 5.0, 4.0),
            Roots = Roots(1, SingleRoot, "1", 1,
                "A single conical root, almost twice as long as the crown, which resorbs gradually under the pressure of the erupting permanent incisor."),
            Cusps = Cusps(0, [], "No cusps; the incisal edge is straight and has no mamelons."),
            Enamel = Note(ThinEnamel,
                "The enamel is thin and whiter than in permanent teeth; it ends abruptly at the neck, where it forms a cervical ridge."),
            Dentin = Note(null, "The dentin layer is thin, so decay reaches the pulp quickly."),
            Pulp = Note(null, "The pulp chamber is large for the size of the tooth, with prominent pulp horns."),
            ClinicalNotes =
            [
                "It is the first tooth affected by early childhood (baby bottle) caries, caused by frequent sugary drinks, especially at night.",
                "Trauma to this tooth can damage the enamel of the permanent incisor below it (Turner's hypoplasia).",
                "Losing it early affects speech and appearance, but rarely the space in the arch.",
            ],
            FunFact = "The germs of the baby teeth start to form as early as the sixth to eighth week of life in the womb.",
        },
        new()
        {
            Dentition = Dentition.Primary, Jaw = Jaw.Upper, Position = 2, Kind = ToothKind.LateralIncisor,
            ShortName = "Primary lateral incisor",
            Description =
                "Similar to the primary central incisor but smaller and narrower, with rounder incisal angles. " +
                "The crown has a marked cervical constriction, and the palatal surface shows a discreet cingulum and marginal ridges. " +
                "The root is single, long and thin.",
            Functions =
            [
                "Cuts food",
                "Contributes to speech and to the child's smile",
                "Keeps the space for the permanent lateral incisor",
            ],
            Eruption = "9–13 months", RootCompletion = "2 years", Exfoliation = "7–8 years",
            Dims = new(5.6, 11.4, 5.1, 3.7, 4.0, 3.7),
            Roots = Roots(1, SingleRoot, "1", 1, "A single long, thin root that resorbs gradually before the tooth falls out."),
            Cusps = Cusps(0, [], "No cusps; the incisal edge is short, with rounded angles."),
            Enamel = Note(ThinEnamel, "Thin, milky-white enamel that wears relatively easily."),
            Dentin = Note(null, "The dentin is thin, and its tubules are wider than in permanent teeth."),
            Pulp = Note(null, "A bulky pulp with a wide canal; root resorption gradually shortens the canal."),
            ClinicalNotes =
            [
                "Like the primary central incisor, it is exposed to early childhood caries.",
                "Spaces between the primary incisors are normal and even desirable.",
                "It is sometimes missing or joined to the central incisor (fused teeth).",
            ],
            FunFact = "Gaps often appear between the baby incisors (physiological diastemas), a good sign, because the permanent teeth are larger and need room.",
        },
        new()
        {
            Dentition = Dentition.Primary, Jaw = Jaw.Upper, Position = 3, Kind = ToothKind.Canine,
            ShortName = "Primary canine",
            Description =
                "The crown is short and wide, with a pointed cusp whose mesial ridge is longer than the distal one, unlike on the permanent canine. " +
                "The cervical constriction is strong, and the long, thin root is more than twice the length of the crown. " +
                "It stays in the mouth much longer than the primary incisors.",
            Functions =
            [
                "Tears food",
                "Guides the movements of the child's mandible",
                "Keeps the space for the permanent canine, which erupts late",
            ],
            Eruption = "16–22 months", RootCompletion = "3 years 3 months", Exfoliation = "10–12 years",
            Dims = new(6.5, 13.5, 7.0, 5.1, 7.0, 5.5),
            Roots = Roots(1, SingleRoot, "1", 1, "A single long, thin root, tilted distally, with a rounded triangular cross-section."),
            Cusps = Cusps(1, ["canine cusp"],
                "A pointed cusp whose mesial ridge is longer than the distal one, the reverse of the permanent upper canine."),
            Enamel = Note(ThinEnamel, "Thin enamel that ends abruptly at the neck; the cusp tip often wears down."),
            Dentin = Note(null, "The dentin forms a thin root that fits the space left by the permanent tooth germ."),
            Pulp = Note(null, "The pulp chamber has a tall pulp horn under the cusp; the canal is wide and shortens as the root resorbs."),
            ClinicalNotes =
            [
                "Losing it early can shift the midline and reduce the space for the permanent canine.",
                "It is sometimes extracted on purpose, as part of orthodontic treatment, to guide the eruption of a palatally displaced permanent canine.",
                "The cusp tip can be smoothed slightly if it interferes with the movements of the mandible.",
            ],
            FunFact = "There is often a gap between the upper primary canine and lateral incisor, called the \"primate space\".",
        },
        new()
        {
            Dentition = Dentition.Primary, Jaw = Jaw.Upper, Position = 4, Kind = ToothKind.FirstMolar,
            ShortName = "Primary first molar",
            Description =
                "The smallest primary molar and the most different from the others: its crown looks more like a premolar, with two buccal cusps and a large palatal one. " +
                "A prominent cervical tubercle sits on the buccal surface near the neck. " +
                "The three roots are thin and widely spread, to make room for the premolar germ between them.",
            Functions =
            [
                "Crushes food",
                "Keeps the space for the first permanent premolar",
                "Supports the child's bite",
            ],
            Eruption = "13–19 months", RootCompletion = "2.5 years", Exfoliation = "9–11 years",
            Dims = new(5.1, 10.0, 7.3, 5.2, 8.5, 6.9),
            Roots = Roots(3, UpperMolarRoots, "3", 3,
                "Three thin, widely spread roots (two buccal and one palatal) leaving a short root trunk; the premolar germ develops between them."),
            Cusps = Cusps(3, ["mesiobuccal", "distobuccal", "palatal"],
                "Usually three cusps: two buccal (the mesial one larger) and one palatal; a small distopalatal cusp sometimes appears as well."),
            Enamel = Note(ThinEnamel, "Thin enamel; the buccal cervical tubercle makes the enamel end in a well-defined ridge at the neck."),
            Dentin = Note(null, "The dentin forms a thin floor of the pulp chamber, very close to the area between the roots."),
            Pulp = Note(null,
                "The large pulp chamber has tall pulp horns, especially the mesiobuccal one, which decay or cavity preparation can easily reach."),
            ClinicalNotes =
            [
                "Deep decay quickly reaches the pulp, and the usual treatment is a pulpotomy.",
                "Losing it early lets the back molars drift forward and reduces the space for the premolar; a space maintainer can be used.",
                "An infection of this tooth can damage the premolar germ between its roots.",
            ],
            FunFact = "It looks more like a premolar than a molar, and it is indeed replaced by the first permanent premolar.",
        },
        new()
        {
            Dentition = Dentition.Primary, Jaw = Jaw.Upper, Position = 5, Kind = ToothKind.SecondMolar,
            ShortName = "Primary second molar",
            Description =
                "The largest primary tooth of the upper arch, almost a miniature copy of the upper first permanent molar. " +
                "It has four cusps, an oblique ridge and often a cusp of Carabelli on the palatal side. " +
                "The three roots are thin and widely spread, holding the germ of the second premolar.",
            Functions =
            [
                "Grinds food; it is the child's main chewing tooth",
                "Guides the eruption of the first permanent molar, which appears right behind it",
                "Keeps the space for the second premolar",
            ],
            Eruption = "25–33 months", RootCompletion = "3 years", Exfoliation = "10–12 years",
            Dims = new(5.7, 11.7, 8.2, 6.4, 10.0, 8.3),
            Roots = Roots(3, UpperMolarRoots, "3", 3,
                "Three roots that are long compared with the crown, thin and widely spread; the palatal root is the largest."),
            Cusps = Cusps(4, FourUpperCusps,
                "Four cusps, as on the upper first permanent molar, the mesiopalatal one being the largest; a cusp of Carabelli is common."),
            Enamel = Note(ThinEnamel, "Thin enamel with occlusal fissures that benefit from sealing."),
            Dentin = Note(null, "The dentin is thin between the fissures and the pulp horns."),
            Pulp = Note(null, "Four pulp horns, the mesiobuccal one very tall; three canals, one in each root."),
            ClinicalNotes =
            [
                "Losing it early is one of the most common causes of space loss in the arch.",
                "Its distal surface guides the position of the first permanent molar (the terminal plane), which matters for the bite.",
                "Decay between the primary molars is common and shows best on X-rays.",
            ],
            FunFact = "It looks strikingly like the upper first permanent molar, down to the cusp of Carabelli.",
        },

        // ---------------------------------------------------------------- lower (quadrants 7, 8)
        new()
        {
            Dentition = Dentition.Primary, Jaw = Jaw.Lower, Position = 1, Kind = ToothKind.CentralIncisor,
            ShortName = "Primary central incisor",
            Description =
                "Usually the first tooth to appear in a baby's mouth. It is small, symmetrical and narrow, with a smooth labial surface and a straight incisal edge. " +
                "The single root is long compared with the crown, and the permanent incisor germ develops lingual to it.",
            Functions =
            [
                "Cuts food",
                "Helps form the first sounds",
                "Keeps the space for the permanent incisor",
            ],
            Eruption = "6–10 months", RootCompletion = "1.5 years", Exfoliation = "6–7 years",
            Dims = new(5.0, 9.0, 4.2, 3.0, 4.0, 3.5),
            Roots = Roots(1, SingleRoot, "1", 1,
                "A single thin root, almost twice the length of the crown; it resorbs from the lingual side, where the permanent incisor erupts."),
            Cusps = Cusps(0, [], "No cusps; the incisal edge is straight and symmetrical."),
            Enamel = Note(ThinEnamel, "The thin enamel is protected by the tongue and saliva, so this tooth rarely decays."),
            Dentin = Note(null, "The dentin forms a thin layer around a relatively large pulp."),
            Pulp = Note(null, "The pulp chamber is large, with a single canal that shortens as the root resorbs."),
            ClinicalNotes =
            [
                "It is often spared by early childhood caries, thanks to the protection of the tongue and the nearby salivary glands.",
                "The permanent incisors sometimes erupt lingual to it before the baby tooth falls out (\"shark teeth\").",
                "Its eruption can come with heavy drooling and irritability.",
            ],
            FunFact = "It is usually the first tooth to appear in a baby's mouth, at around 6 months.",
        },
        new()
        {
            Dentition = Dentition.Primary, Jaw = Jaw.Lower, Position = 2, Kind = ToothKind.LateralIncisor,
            ShortName = "Primary lateral incisor",
            Description =
                "Slightly larger than the lower primary central incisor, with a rounder distoincisal angle and a slightly sloping incisal edge. " +
                "The crown has a clear cervical constriction, and the root is single, long and narrow.",
            Functions =
            [
                "Cuts food",
                "Completes the child's row of incisors",
                "Keeps the space for the permanent lateral incisor",
            ],
            Eruption = "10–16 months", RootCompletion = "1.5 years", Exfoliation = "7–8 years",
            Dims = new(5.2, 10.0, 4.1, 3.0, 4.0, 3.5),
            Roots = Roots(1, SingleRoot, "1", 1, "A single long, narrow root, slightly curved distally in its apical third."),
            Cusps = Cusps(0, [], "No cusps; the incisal edge slopes slightly toward distal."),
            Enamel = Note(ThinEnamel, "Thin, white enamel with a discreet cervical ridge."),
            Dentin = Note(null, "The dentin has thin walls, especially on the proximal surfaces."),
            Pulp = Note(null, "A single wide canal; the pulp horns are relatively tall."),
            ClinicalNotes =
            [
                "Like the central incisor, it rarely decays, but it can be injured in toddlers learning to walk.",
                "The permanent lateral incisor may erupt lingual to it before it falls out.",
                "Fused teeth (two teeth joined together) are more common among the lower primary incisors.",
            ],
            FunFact = "Its root is almost twice as long as its crown, a surprising detail for such a small tooth.",
        },
        new()
        {
            Dentition = Dentition.Primary, Jaw = Jaw.Lower, Position = 3, Kind = ToothKind.Canine,
            ShortName = "Primary canine",
            Description =
                "Narrower than the upper primary canine, with a crown taller than it is wide and a less pointed cusp. " +
                "The distal ridge of the cusp is longer than the mesial one. The root is long, thin and conical.",
            Functions =
            [
                "Tears food",
                "Helps guide the mandible",
                "Keeps the space for the permanent canine",
            ],
            Eruption = "17–23 months", RootCompletion = "3 years 3 months", Exfoliation = "9–12 years",
            Dims = new(6.0, 11.5, 5.0, 3.7, 4.8, 4.0),
            Roots = Roots(1, SingleRoot, "1", 1, "A single long, conical root, almost twice the length of the crown."),
            Cusps = Cusps(1, ["canine cusp"], "A single cusp whose distal ridge is longer than the mesial one."),
            Enamel = Note(ThinEnamel, "Thin enamel that wears at the cusp tip with age."),
            Dentin = Note(null, "The dentin forms a thin root next to the germ of the permanent canine."),
            Pulp = Note(null, "A pulp horn under the cusp and a wide canal that shortens through resorption."),
            ClinicalNotes =
            [
                "Losing it early can let the incisors drift and shift the midline.",
                "The lower primate space lies just distal to it.",
                "It may stay in the mouth longer than usual if the permanent germ is displaced.",
            ],
            FunFact = "In the lower jaw, the primate space sits right behind the primary canine, between it and the first primary molar.",
        },
        new()
        {
            Dentition = Dentition.Primary, Jaw = Jaw.Lower, Position = 4, Kind = ToothKind.FirstMolar,
            ShortName = "Primary first molar",
            Description =
                "It has a unique shape that resembles no other tooth. The crown is elongated mesiodistally, with a very developed mesial marginal ridge " +
                "and a prominent cervical tubercle on the mesial part of the buccal surface. It has four cusps, the mesial ones being larger, " +
                "and two thin, spread roots, mesial and distal.",
            Functions =
            [
                "Crushes food",
                "Keeps the space for the lower first premolar",
                "Supports the child's bite at the side of the arch",
            ],
            Eruption = "14–18 months", RootCompletion = "2 years 3 months", Exfoliation = "9–11 years",
            Dims = new(6.0, 9.8, 7.7, 6.5, 7.0, 5.3),
            Roots = Roots(2, LowerMolarRoots, "3", 3,
                "Two thin, widely spread roots, mesial and distal; the mesial root usually has two canals."),
            Cusps = Cusps(4, FourLowerCusps,
                "Four cusps, the mesial ones being the largest; the mesial marginal ridge is so developed that it can look like an extra cusp."),
            Enamel = Note(ThinEnamel, "Thin enamel with a prominent buccal cervical tubercle on the mesial side."),
            Dentin = Note(null, "The dentin is thin under the occlusal fossae, so decay reaches the pulp quickly."),
            Pulp = Note(null, "The pulp chamber has four horns, the mesiobuccal one very tall; three canals (two mesial and one distal)."),
            ClinicalNotes =
            [
                "Decay between the primary molars progresses quickly because the enamel is thin.",
                "Pulpotomy is the usual treatment once decay has reached the pulp.",
                "Early loss is managed with a space maintainer.",
            ],
            FunFact = "Its shape is unique: it resembles no other tooth in the mouth, primary or permanent.",
        },
        new()
        {
            Dentition = Dentition.Primary, Jaw = Jaw.Lower, Position = 5, Kind = ToothKind.SecondMolar,
            ShortName = "Primary second molar",
            Description =
                "The largest primary tooth, almost a miniature copy of the lower first permanent molar, which erupts right behind it. " +
                "It has five cusps (three nearly equal buccal cusps and two lingual ones) and two long, thin, widely spread roots, mesial and distal, " +
                "between which the germ of the second premolar develops.",
            Functions =
            [
                "Grinds food; it is the child's main chewing tooth",
                "Guides the eruption of the lower first permanent molar",
                "Keeps the space for the second premolar",
            ],
            Eruption = "23–31 months", RootCompletion = "3 years", Exfoliation = "10–12 years",
            Dims = new(5.5, 11.3, 9.9, 7.2, 8.7, 6.4),
            Roots = Roots(2, LowerMolarRoots, "3", 3,
                "Two long, thin, widely spread roots; the mesial one usually has two canals and the distal one a single canal."),
            Cusps = Cusps(5, FiveLowerCusps,
                "Five cusps, as on the lower first permanent molar, but the three buccal cusps are almost equal in size."),
            Enamel = Note(ThinEnamel, "Thin enamel with deep occlusal fissures that benefit from sealing."),
            Dentin = Note(null, "The dentin is thin between the fissures and the pulp horns, especially on the mesial side."),
            Pulp = Note(null, "Five pulp horns and three canals; the floor of the pulp chamber is very close to the area between the roots."),
            ClinicalNotes =
            [
                "If the germ of the second premolar is missing, this tooth can stay in the mouth into adulthood.",
                "Its distal surface guides the position of the first permanent molar (the terminal plane).",
                "Losing it early lets the permanent molar drift forward and leads to a lack of space.",
            ],
            FunFact =
                "The primary molars and canines take up more room than the canines and premolars that replace them; the difference, a small reserve of space, is called the \"leeway space\".",
        },
    ];
}
