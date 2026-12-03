using DentalAtlas.Api.Models;
using static DentalAtlas.Api.Data.T;

namespace DentalAtlas.Api.Data;

/// <summary>Permanent mandibular teeth (FDI quadrants 3 and 4). Measurements: Wheeler-style averages.</summary>
internal static class PermanentLowerTeeth
{
    private static readonly string[] FourCusps = ["mesiobuccal", "distobuccal", "mesiolingual", "distolingual"];

    public static readonly ToothTemplate[] Templates =
    [
        new()
        {
            Dentition = Dentition.Permanent, Jaw = Jaw.Lower, Position = 1, Kind = ToothKind.CentralIncisor,
            ShortName = "Central incisor",
            Description =
                "The smallest permanent tooth and the only one that is almost perfectly symmetrical, so it is hard to tell whether it comes from the right or the left. " +
                "The crown is narrow, with a smooth labial surface and a straight incisal edge. " +
                "The root is flattened sideways: very narrow mesiodistally but wide buccolingually.",
            Functions =
            [
                "Cuts food together with the upper incisors",
                "Supports the lower lip",
                "Helps pronounce sounds",
            ],
            Eruption = "6–7 years", RootCompletion = "9 years",
            Dims = new(9.0, 12.5, 5.0, 3.5, 6.0, 5.3),
            Roots = Roots(1, SingleRoot, "1–2", 1,
                "A single root, very narrow mesiodistally and wide buccolingually, with longitudinal depressions on both proximal surfaces."),
            Cusps = Cusps(0, [],
                "No cusps; the straight incisal edge usually sits slightly lingual to the long axis of the root."),
            Enamel = Note("≈ 1 mm at the incisal edge",
                "A thin layer of enamel; the incisal edge wears early, exposing a narrow line of dentin."),
            Dentin = Note(null,
                "The dentin wall between the canal and the proximal surfaces is very thin because the root is so narrow."),
            Pulp = Note(null,
                "The pulp chamber is narrow; in some of these teeth the canal splits into a labial and a lingual canal."),
            ClinicalNotes =
            [
                "Its lingual surface is where tartar builds up fastest, right next to the openings of the salivary glands under the tongue.",
                "Crowding of the lower incisors is one of the most common orthodontic problems.",
                "It may have a second (lingual) canal that is easy to miss during root canal treatment.",
            ],
            FunFact = "It is the smallest permanent tooth in the mouth: its crown is only about 5 mm wide.",
        },
        new()
        {
            Dentition = Dentition.Permanent, Jaw = Jaw.Lower, Position = 2, Kind = ToothKind.LateralIncisor,
            ShortName = "Lateral incisor",
            Description =
                "Very similar to the lower central incisor, but slightly wider and longer, with an incisal edge slightly twisted distally to follow the curve of the arch. " +
                "The distoincisal angle is rounder than the mesioincisal one. " +
                "The root is single, flattened mesiodistally and somewhat longer than on the central incisor.",
            Functions =
            [
                "Cuts food",
                "Leads into the canine, following the curve of the arch",
                "Supports the lower lip",
            ],
            Eruption = "7–8 years", RootCompletion = "10 years",
            Dims = new(9.5, 14.0, 5.5, 4.0, 6.5, 5.8),
            Roots = Roots(1, SingleRoot, "1–2", 1,
                "A single long root, flattened mesiodistally, with longitudinal grooves on the proximal surfaces; it sometimes holds two canals."),
            Cusps = Cusps(0, [],
                "No cusps; the incisal edge is slightly twisted distally, continuing the curve of the arch."),
            Enamel = Note("≈ 1 mm",
                "Thin enamel, similar to that of the lower central incisor; the incisal edge shows wear relatively early."),
            Dentin = Note(null,
                "The root dentin is wide buccolingually and very thin on the proximal surfaces."),
            Pulp = Note(null,
                "The canal may be single or double (labial and lingual), the two often merging near the apex."),
            ClinicalNotes =
            [
                "Like the central incisor, it may have two canals, and the second one is easy to miss.",
                "It is often involved in crowding of the front teeth.",
                "Tartar also builds up quickly on its lingual surface.",
            ],
            FunFact = "Unlike in the upper jaw, where the central incisor is much wider than the lateral, in the lower jaw the lateral incisor is actually slightly wider than the central.",
        },
        new()
        {
            Dentition = Dentition.Permanent, Jaw = Jaw.Lower, Position = 3, Kind = ToothKind.Canine,
            ShortName = "Canine",
            Description =
                "Similar to the upper canine but narrower, with a long crown and a less pointed cusp. " +
                "The mesial ridge of the cusp is shorter than the distal one, and the mesial outline of the crown runs almost in a straight line into the root. " +
                "The lingual cingulum is discreet, and the long root makes the tooth very stable.",
            Functions =
            [
                "Tears food",
                "Takes part in the lateral guidance of the mandible, together with the upper canine",
                "Supports the corner of the lower lip",
            ],
            Eruption = "9–10 years", RootCompletion = "12–14 years",
            Dims = new(11.0, 16.0, 7.0, 5.5, 7.5, 7.0),
            Roots = Roots(1, SingleRoot, "1–2", 1,
                "A long root (about 16 mm), flattened mesiodistally; it occasionally splits into a labial and a lingual root."),
            Cusps = Cusps(1, ["canine cusp"],
                "A single cusp, less pointed than on the upper canine; the mesial ridge is shorter than the distal one."),
            Enamel = Note("up to ≈ 2 mm at the cusp tip",
                "The enamel is thick at the cusp tip, which wears down with age through contact with the upper canine."),
            Dentin = Note(null,
                "The dentin forms a long, massive root with thick, sturdy walls."),
            Pulp = Note(null,
                "A single pulp horn under the cusp tip; the long canal is occasionally doubled (labial and lingual)."),
            ClinicalNotes =
            [
                "Thanks to its long root, it is an excellent abutment for partial dentures.",
                "It is often one of the last teeth kept in old age.",
                "It occasionally has two roots, which complicates extraction or root canal treatment.",
            ],
            FunFact = "The lower canine has one of the longest crowns in the whole dentition, about 11 mm.",
        },
        new()
        {
            Dentition = Dentition.Permanent, Jaw = Jaw.Lower, Position = 4, Kind = ToothKind.FirstPremolar,
            ShortName = "First premolar",
            Description =
                "A transitional tooth between the canine and the molars that, seen from the side, looks like a small canine. The buccal cusp is large and pointed, " +
                "while the lingual cusp is small and sometimes almost non-functional. A transverse ridge joins the two cusps and separates two small pits. " +
                "It has a single conical root.",
            Functions =
            [
                "Helps the canine tear food",
                "Starts crushing food",
                "Supports the corner of the mouth",
            ],
            Eruption = "10–12 years", RootCompletion = "12–13 years",
            Dims = new(8.5, 14.0, 7.0, 5.0, 7.5, 6.5),
            Roots = Roots(1, SingleRoot, "1–2", 1,
                "A single conical root; in about a quarter of these teeth the canal splits in two in the apical third."),
            Cusps = Cusps(2, ["buccal", "lingual"],
                "Two cusps: a large, pointed buccal cusp and a small lingual cusp, joined by a transverse ridge."),
            Enamel = Note("≈ 1.5 mm on the buccal cusp",
                "The enamel is thicker on the buccal cusp, the only one that works hard during chewing."),
            Dentin = Note(null,
                "The crown tilts lingually over the root, and the dentin follows this tilt."),
            Pulp = Note(null,
                "A prominent buccal pulp horn and a discreet lingual one; the canal is often complex, with branches in the apical third."),
            ClinicalNotes =
            [
                "Its canal anatomy is more complicated than it looks: a split near the apex can go unnoticed.",
                "The mental foramen, usually level with the premolar apices, must be kept in mind during surgery and implant placement.",
                "The small lingual cusp makes the pits narrow and easy for plaque to colonize.",
            ],
            FunFact = "Its lingual cusp is so small that, seen from the side, the tooth looks like a small canine: a true transitional form.",
        },
        new()
        {
            Dentition = Dentition.Permanent, Jaw = Jaw.Lower, Position = 5, Kind = ToothKind.SecondPremolar,
            ShortName = "Second premolar",
            Description =
                "Larger and more molar-like than the lower first premolar. Its most common form has three cusps (one buccal and two lingual) " +
                "separated by Y-shaped grooves; the other form has two cusps, with an H- or U-shaped central groove. " +
                "The root is single, longer and sturdier than on the first premolar.",
            Functions =
            [
                "Crushes and grinds food",
                "Supports the bite between the first premolar and the first molar",
                "Helps keep the vertical height of the face",
            ],
            Eruption = "11–12 years", RootCompletion = "13–14 years",
            Dims = new(8.0, 14.5, 7.0, 5.0, 8.0, 7.0),
            Roots = Roots(1, SingleRoot, "1", 1,
                "A single conical, sturdy root, longer than that of the lower first premolar, usually with one canal."),
            Cusps = Cusps(3, ["buccal", "mesiolingual", "distolingual"],
                "In its most common form it has three cusps: a large buccal cusp and two smaller lingual cusps, separated by a Y-shaped groove."),
            Enamel = Note("≈ 1.5–2 mm on the cusps",
                "The enamel covers a wider occlusal surface, with pits and Y- or H-shaped grooves."),
            Dentin = Note(null,
                "The dentin forms a bulky crown that looks almost square from the occlusal side in the three-cusp form."),
            Pulp = Note(null,
                "Two or three pulp horns, depending on the number of cusps; the canal is usually single and fairly straight."),
            ClinicalNotes =
            [
                "After the wisdom teeth, it is the tooth most often missing from birth; the primary molar above it may then stay in the mouth for many years.",
                "The mental foramen often lies right below its apex.",
                "It is among the last teeth to erupt, and early loss of the primary molar can leave it without enough space.",
            ],
            FunFact = "It is the only premolar that often has three cusps, which is why it looks like a miniature molar.",
        },
        new()
        {
            Dentition = Dentition.Permanent, Jaw = Jaw.Lower, Position = 6, Kind = ToothKind.FirstMolar,
            ShortName = "First molar", PopularName = "Six-year molar",
            Description =
                "The largest tooth of the mandible and usually the first permanent tooth to erupt. The crown is elongated mesiodistally and has five cusps: " +
                "three buccal (mesiobuccal, distobuccal and distal) and two lingual, taller and sharper. " +
                "It has two well-separated roots: a mesial root curved distally and a straighter distal root.",
            Functions =
            [
                "Grinds food; it is the main chewing tooth",
                "Sets the bite relationship with the upper first molar",
                "Guides the eruption and alignment of the other back teeth",
            ],
            Eruption = "6–7 years", RootCompletion = "9–10 years",
            Dims = new(7.5, 14.0, 11.0, 9.0, 10.5, 9.0),
            Roots = Roots(2, LowerMolarRoots, "3–4", 3,
                "Two wide, well-separated roots: mesial (curved distally, with two canals) and distal (straighter, with one or two canals)."),
            Cusps = Cusps(5, ["mesiobuccal", "distobuccal", "distal", "mesiolingual", "distolingual"],
                "Five cusps: three buccal and two taller lingual cusps; the grooves between them draw a Y-like pattern."),
            Enamel = Note("≈ 2–2.5 mm on the cusps",
                "The enamel is thick on the lingual cusps; its deep occlusal fissures make this the permanent tooth most often affected by decay."),
            Dentin = Note(null,
                "The dentin forms a short root trunk, and the furcation between the two roots lies only a few millimeters below the cervical line."),
            Pulp = Note(null,
                "The pulp chamber has five pulp horns, the mesial ones being taller; usually three canals start from it: two mesial and one distal (sometimes two distal)."),
            Cementum = Note("up to ≈ 0.2 mm toward the apices",
                "Cementum covers the two roots and the furcation area, which is vulnerable in periodontitis."),
            ClinicalNotes =
            [
                "It is the permanent tooth most often affected by decay and often the first one lost.",
                "Root canal treatment usually involves three canals, sometimes four.",
                "It erupts around age 6 behind the primary teeth, so parents easily mistake it for a baby tooth.",
                "Sealing the fissures after eruption is one of the most effective preventive measures.",
            ],
            FunFact = "It is often the first permanent tooth to appear, without any baby tooth falling out before it.",
        },
        new()
        {
            Dentition = Dentition.Permanent, Jaw = Jaw.Lower, Position = 7, Kind = ToothKind.SecondMolar,
            ShortName = "Second molar", PopularName = "Twelve-year molar",
            Description =
                "Smaller and more symmetrical than the lower first molar, with four nearly equal cusps, two buccal and two lingual. " +
                "The occlusal grooves form an almost perfect cross. " +
                "Its two roots, mesial and distal, are closer together and tilt more distally than on the first molar.",
            Functions =
            [
                "Grinds food",
                "Takes the chewing forces at the back of the arch",
                "Supports the back of the bite",
            ],
            Eruption = "11–13 years", RootCompletion = "14–15 years",
            Dims = new(7.0, 13.0, 10.5, 8.0, 10.0, 9.0),
            Roots = Roots(2, LowerMolarRoots, "2–3", 3,
                "Two roots, mesial and distal, closer and more parallel than on the first molar; they sometimes fuse into a C-shaped root."),
            Cusps = Cusps(4, FourCusps,
                "Four nearly equal cusps; the central groove and the buccolingual groove cross each other."),
            Enamel = Note("≈ 2 mm on the cusps",
                "The enamel covers four rounded cusps; the cross-shaped fissures easily hold plaque."),
            Dentin = Note(null,
                "The root trunk is longer than on the first molar, so the furcation lies farther from the cervical line."),
            Pulp = Note(null,
                "The pulp chamber has four pulp horns; usually three canals (two mesial and one distal), and with fused roots the canal can be C-shaped."),
            ClinicalNotes =
            [
                "C-shaped canals, more common in some populations, make root canal treatment harder.",
                "It is hard to brush, especially on its distal surface.",
                "After the first molar is lost, it tends to tip mesially and disturb the bite.",
            ],
            FunFact = "The grooves on its occlusal surface form an almost perfect cross, which is how dentists recognize it at a glance.",
        },
        new()
        {
            Dentition = Dentition.Permanent, Jaw = Jaw.Lower, Position = 8, Kind = ToothKind.ThirdMolar,
            ShortName = "Third molar", PopularName = "Wisdom tooth",
            Description =
                "The last tooth of the mandible, with a variable shape: usually a crown with four or five cusps and an occlusal surface full of irregular grooves. " +
                "The roots are shorter, often fused and curved distally. " +
                "Lack of space at the back of the arch means that many of these teeth stay impacted or only partly erupt.",
            Functions =
            [
                "Adds to the chewing surface when it erupts correctly",
                "Can serve as a bridge abutment or be transplanted to replace a lost molar",
            ],
            Eruption = "17–21 years", RootCompletion = "18–25 years",
            Dims = new(7.0, 11.0, 10.0, 7.5, 9.5, 9.0),
            Roots = Roots(2, LowerMolarRoots, "1–3", 2,
                "Usually two short roots, mesial and distal, convergent or fused and curved distally; the apices can come very close to the mandibular canal."),
            Cusps = Cusps(4, FourCusps,
                "Usually four cusps (sometimes five), with an occlusal surface full of secondary grooves."),
            Enamel = Note("≈ 1.5–2 mm",
                "The enamel has many irregular fissures; a partly erupted tooth covered by gum decays easily."),
            Dentin = Note(null,
                "The short, often fused roots form a conical mass of dentin."),
            Pulp = Note(null,
                "The pulp chamber and canals vary greatly, usually with two or three canals."),
            ClinicalNotes =
            [
                "It is the tooth most often impacted; partial eruption can cause pericoronitis, an inflammation of the gum around the crown.",
                "The apices often lie very close to the canal of the inferior alveolar nerve, and an extraction can cause temporary numbness of the lip.",
                "It can push against or decay the distal surface of the second molar.",
            ],
            FunFact = "About a quarter of people have at least one impacted wisdom tooth, and some never develop wisdom teeth at all.",
        },
    ];
}
