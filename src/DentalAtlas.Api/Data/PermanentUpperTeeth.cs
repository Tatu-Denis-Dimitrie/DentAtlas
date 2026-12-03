using DentalAtlas.Api.Models;
using static DentalAtlas.Api.Data.T;

namespace DentalAtlas.Api.Data;

/// <summary>Permanent maxillary teeth (FDI quadrants 1 and 2). Measurements: Wheeler-style averages.</summary>
internal static class PermanentUpperTeeth
{
    private static readonly string[] UpperMolarCusps = ["mesiobuccal", "distobuccal", "mesiopalatal", "distopalatal"];

    public static readonly ToothTemplate[] Templates =
    [
        new()
        {
            Dentition = Dentition.Permanent, Jaw = Jaw.Upper, Position = 1, Kind = ToothKind.CentralIncisor,
            ShortName = "Central incisor",
            Description =
                "The widest front tooth and the most visible one in a smile. The crown is shovel-shaped, with a slightly convex labial surface, " +
                "a straight incisal edge and, on the palatal side, a fossa bordered by marginal ridges and a well-defined cingulum. " +
                "The root is single, conical and straight.",
            Functions =
            [
                "Cuts and bites food",
                "Supports the upper lip and the contour of the face",
                "Helps pronounce sounds such as f, v and s",
                "Plays a key role in the appearance of the smile",
            ],
            Eruption = "7–8 years", RootCompletion = "10 years",
            Dims = new(10.5, 13.0, 8.5, 7.0, 7.0, 6.0),
            Roots = Roots(1, SingleRoot, "1", 1,
                "A single conical root of about 13 mm, with its tip slightly inclined distally. It has one wide canal that is easy to treat endodontically."),
            Cusps = Cusps(0, [],
                "No cusps: the straight incisal edge works like a blade. Newly erupted teeth show three small bumps (mamelons) that wear away within a few years."),
            Enamel = Note("≈ 1 mm labially, thicker toward the incisal edge",
                "The enamel is thickest toward the incisal edge and thins gradually toward the cervical line; its translucency gives the incisal edge a slightly bluish tint."),
            Dentin = Note(null,
                "The dentin provides the base color of the tooth, visible through the translucent enamel, and forms almost the entire length of the root."),
            Pulp = Note(null,
                "The pulp chamber follows the shape of the crown, with three small pulp horns under the mamelons in young teeth, and continues as a single wide canal that narrows toward the apex."),
            ClinicalNotes =
            [
                "It is the tooth most exposed to trauma, especially in children and teenagers with protruding incisors.",
                "A gap between the two central incisors (diastema) can be caused by a low labial frenum.",
                "Veneers and crowns on this tooth require special care with color and shape, as it sits at the center of the smile.",
            ],
            FunFact = "The ratio between the width and the length of the crown (about 75–80%) is one of the rules dentists use to design a harmonious smile.",
        },
        new()
        {
            Dentition = Dentition.Permanent, Jaw = Jaw.Upper, Position = 2, Kind = ToothKind.LateralIncisor,
            ShortName = "Lateral incisor",
            Description =
                "Similar to the central incisor but smaller and narrower, with more rounded incisal angles, especially the distal one. " +
                "The palatal fossa is often deeper, and a small pit (foramen caecum) may sit between the cingulum and the fossa. " +
                "It is the front tooth with the greatest variation in shape.",
            Functions =
            [
                "Cuts food together with the central incisors",
                "Creates the visual transition between the central incisor and the canine",
                "Supports the upper lip and helps with speech",
            ],
            Eruption = "8–9 years", RootCompletion = "11 years",
            Dims = new(9.0, 13.0, 6.5, 5.0, 6.0, 5.0),
            Roots = Roots(1, SingleRoot, "1", 1,
                "A single root, relatively thin and long compared with the crown (about 13 mm), often curved distally in its apical third."),
            Cusps = Cusps(0, [],
                "No cusps; the incisal edge is shorter than on the central incisor and blends roundly into the proximal surfaces."),
            Enamel = Note("≈ 1 mm labially",
                "The enamel is thinner than on the central incisor; in the foramen caecum and a deep palatal fossa it may be almost absent, which favors decay."),
            Dentin = Note(null,
                "In invaginated forms (dens in dente), dentin and enamel fold into the tooth, creating a space that is hard to clean."),
            Pulp = Note(null,
                "The pulp chamber is small, with two discreet pulp horns; the single canal often curves distally near the apex, which matters during root canal treatment."),
            ClinicalNotes =
            [
                "It is congenitally missing (agenesis) more often than most teeth; the space is closed orthodontically or restored with an implant.",
                "It may be small and cone-shaped (peg lateral), which is corrected cosmetically with veneers or crowns.",
                "It is the tooth most often affected by dens invaginatus, an anomaly that raises the risk of decay and pulp necrosis.",
            ],
            FunFact = "After the wisdom teeth, the upper lateral incisors and the lower second premolars are the teeth most often missing from birth.",
        },
        new()
        {
            Dentition = Dentition.Permanent, Jaw = Jaw.Upper, Position = 3, Kind = ToothKind.Canine,
            ShortName = "Canine", PopularName = "Eye tooth",
            Description =
                "The longest tooth in the mouth and the cornerstone of the arch, placed right at its corner. The crown has a single pointed cusp, " +
                "with a mesial ridge shorter than the distal one, a vertical labial ridge and a bulky palatal cingulum. " +
                "Its very long and strong root anchors it firmly in the bone.",
            Functions =
            [
                "Tears and pierces food",
                "Guides the mandible in sideways movements (canine guidance), protecting the back teeth",
                "Supports the corner of the lip and the contour of the face",
            ],
            Eruption = "11–12 years", RootCompletion = "13–15 years",
            Dims = new(10.0, 17.0, 7.5, 5.5, 8.0, 7.0),
            Roots = Roots(1, SingleRoot, "1", 1,
                "The longest root in the mouth (about 17 mm), flattened mesiodistally and wide buccolingually, with longitudinal grooves on the proximal surfaces that improve anchorage."),
            Cusps = Cusps(1, ["canine cusp"],
                "A single pointed cusp; the mesial ridge is shorter and steeper than the distal one, a detail that tells right from left."),
            Enamel = Note("up to ≈ 2.5 mm at the cusp tip",
                "The enamel is thick at the cusp tip, which takes large forces in sideways movements; with age the tip wears down."),
            Dentin = Note(null,
                "The dentin forms a massive root with thick walls that is very resistant to fracture."),
            Pulp = Note(null,
                "The pulp chamber has a single pointed pulp horn under the cusp tip; the canal is long, wide buccolingually and narrow mesiodistally."),
            ClinicalNotes =
            [
                "After the wisdom teeth, it is the tooth most often impacted in the bone, usually on the palatal side, and may need surgical and orthodontic treatment.",
                "Thanks to its long root, it is often the last tooth lost and a valuable abutment for bridges and dentures.",
                "Losing canine guidance through wear or malposition overloads the premolars and molars.",
            ],
            FunFact = "It has the longest root in the mouth: about 17 mm on average, almost twice the length of its crown.",
        },
        new()
        {
            Dentition = Dentition.Permanent, Jaw = Jaw.Upper, Position = 4, Kind = ToothKind.FirstPremolar,
            ShortName = "First premolar",
            Description =
                "The first back tooth of the upper arch, with a crown that looks hexagonal from the occlusal side. " +
                "It has two cusps, buccal and palatal, separated by a central groove; the buccal cusp is taller and sharper. " +
                "A characteristic concavity runs along the mesial surface of the crown and root, and it usually has two roots.",
            Functions =
            [
                "Tears food and starts crushing it",
                "Bridges the canine and the molars during chewing",
                "Supports the corner of the mouth and the side of the smile",
            ],
            Eruption = "10–11 years", RootCompletion = "12–13 years",
            Dims = new(8.5, 14.0, 7.0, 5.0, 9.0, 8.0),
            Roots = Roots(2, ["buccal", "palatal"], "2", 2,
                "Usually two roots, buccal and palatal, which split in the apical half; less often a single root with two canals, or even three roots."),
            Cusps = Cusps(2, ["buccal", "palatal"],
                "Two cusps: the buccal one is taller and wider, the palatal one smaller, with its tip shifted slightly mesially."),
            Enamel = Note("≈ 1.5–2 mm on the cusps",
                "The enamel covers two well-defined cusps; in the central groove and the mesial and distal pits it folds deeply, which helps plaque stick."),
            Dentin = Note(null,
                "The mesial concavity of the root makes the dentin wall thinner there, which matters when the canals are shaped."),
            Pulp = Note(null,
                "The pulp chamber is narrow mesiodistally and tall, with two pulp horns (the buccal one taller), from which two canals usually start."),
            ClinicalNotes =
            [
                "Root canal treatment must find both canals, buccal and palatal, which are present in the vast majority of these teeth.",
                "It is the tooth most often extracted in orthodontic treatment to create space.",
                "The thin roots of an endodontically treated tooth can crack vertically if the tooth is not protected by a suitable restoration.",
            ],
            FunFact = "It is usually the only premolar with two roots, a feature that makes it easy to recognize on an X-ray.",
        },
        new()
        {
            Dentition = Dentition.Permanent, Jaw = Jaw.Upper, Position = 5, Kind = ToothKind.SecondPremolar,
            ShortName = "Second premolar",
            Description =
                "Similar to the upper first premolar, but with a rounder, more symmetrical crown whose two cusps are almost equal in height. " +
                "The central groove is shorter, and the occlusal surface often shows extra grooves. " +
                "It usually has a single root, flattened mesiodistally.",
            Functions =
            [
                "Crushes and grinds food",
                "Supports the bite at the side of the arch",
                "Helps keep the vertical height of the face, together with the molars",
            ],
            Eruption = "10–12 years", RootCompletion = "12–14 years",
            Dims = new(8.5, 14.0, 7.0, 5.0, 9.0, 8.0),
            Roots = Roots(1, SingleRoot, "1–2", 1,
                "A single root, flattened mesiodistally, with one or two canals that may merge near the apex; its tip often lies close to the maxillary sinus."),
            Cusps = Cusps(2, ["buccal", "palatal"],
                "Two cusps of almost equal height; the buccal cusp is less pointed than on the first premolar."),
            Enamel = Note("≈ 1.5–2 mm on the cusps",
                "Even enamel on the nearly equal cusps; the occlusal pits, with many secondary grooves, are prone to decay."),
            Dentin = Note(null,
                "In cross-section, the dentin of the single root is oval, elongated buccolingually."),
            Pulp = Note(null,
                "The pulp chamber has two nearly equal horns; the canal, wide buccolingually, splits in two in about half of these teeth."),
            ClinicalNotes =
            [
                "Root canal treatment looks carefully for a second canal, present in many of these teeth.",
                "The apex often lies very close to the maxillary sinus, so a dental infection can spread to the sinus.",
                "Congenital absence is rarer than for the lower second premolar, but possible.",
            ],
            FunFact = "Its two cusps are almost equal in height, unlike the upper first premolar, whose buccal cusp is clearly taller.",
        },
        new()
        {
            Dentition = Dentition.Permanent, Jaw = Jaw.Upper, Position = 6, Kind = ToothKind.FirstMolar,
            ShortName = "First molar", PopularName = "Six-year molar",
            Description =
                "The largest tooth of the upper arch and the key element of the bite. The crown is rhomboid, with four main cusps (the mesiopalatal one is the largest), " +
                "an oblique ridge and, often, an extra tubercle on the palatal side (the cusp of Carabelli). " +
                "It has three divergent roots: two buccal and one palatal, the longest.",
            Functions =
            [
                "Grinds and crushes food",
                "Sets the relationship between the arches, the \"key to occlusion\" according to Angle",
                "Supports the vertical height of the face",
            ],
            Eruption = "6–7 years", RootCompletion = "9–10 years",
            Dims = new(7.5, 13.0, 10.0, 8.0, 11.0, 10.0),
            Roots = Roots(3, UpperMolarRoots, "3–4", 4,
                "Three roots leave a root trunk of about 4 mm: mesiobuccal (wide, often with two canals), distobuccal (shorter and straight) " +
                "and palatal (the longest, divergent, pointing toward the palate)."),
            Cusps = Cusps(4, UpperMolarCusps,
                "Four main cusps, the mesiopalatal one being the largest; the oblique ridge joins it to the distobuccal cusp. " +
                "The palatal side may carry the cusp of Carabelli, a small extra cusp."),
            Enamel = Note("≈ 2–2.5 mm on the cusps",
                "The enamel is thickest on the palatal cusps, which take the largest forces; the deep occlusal fissures are where decay most often starts in children."),
            Dentin = Note(null,
                "The dentin forms a massive root trunk from which the three roots separate; the canal openings form a triangle on the floor of the pulp chamber."),
            Pulp = Note(null,
                "The wide pulp chamber has four pulp horns (the mesiobuccal one is the tallest) and three or four canals, often including a second mesiobuccal canal (MB2)."),
            Cementum = Note("up to ≈ 0.2 mm toward the apices",
                "Cementum covers the root trunk and the three roots; the trifurcation area becomes hard to clean when the gums recede."),
            ClinicalNotes =
            [
                "The mesiobuccal root very often has a second canal (MB2) that is easy to miss during root canal treatment.",
                "The roots are close to the maxillary sinus, and an extraction can open a communication between the mouth and the sinus.",
                "It erupts behind the primary teeth without replacing any of them, so it is often mistaken for a baby tooth and neglected.",
                "Sealing the fissures right after eruption greatly reduces the risk of decay.",
            ],
            FunFact = "The cusp of Carabelli is named after Georg Carabelli, dentist to the imperial court in Vienna, who described it in the 19th century.",
        },
        new()
        {
            Dentition = Dentition.Permanent, Jaw = Jaw.Upper, Position = 7, Kind = ToothKind.SecondMolar,
            ShortName = "Second molar", PopularName = "Twelve-year molar",
            Description =
                "Smaller than the upper first molar; the distopalatal cusp is reduced or even absent, which makes the crown look more triangular. " +
                "The oblique ridge is less pronounced, and the cusp of Carabelli is usually missing. " +
                "The three roots sit closer together and tilt distally, sometimes partly fused.",
            Functions =
            [
                "Grinds food, completing the work of the first molar",
                "Supports the bite at the back of the arch",
                "Takes the large chewing forces at the back of the mouth",
            ],
            Eruption = "12–13 years", RootCompletion = "14–16 years",
            Dims = new(7.0, 12.0, 9.0, 7.0, 11.0, 10.0),
            Roots = Roots(3, UpperMolarRoots, "3–4", 3,
                "Three roots that are closer and more parallel than on the first molar, tilted distally; the buccal roots may partly fuse."),
            Cusps = Cusps(4, UpperMolarCusps,
                "Four cusps, but the distopalatal one is small or may be missing; the oblique ridge is less pronounced than on the first molar."),
            Enamel = Note("≈ 2 mm on the cusps",
                "The occlusal enamel has deep fissures that plaque colonizes easily, especially since the tooth is hard to reach with a brush."),
            Dentin = Note(null,
                "The root trunk is longer than on the first molar, so the roots separate farther from the cervical line."),
            Pulp = Note(null,
                "The pulp chamber resembles that of the first molar but is smaller; it usually has three canals, sometimes also an MB2."),
            ClinicalNotes =
            [
                "Being hard to brush, it is prone to decay on its occlusal and distal surfaces.",
                "Like the first molar, it may have a second mesiobuccal canal.",
                "The roots often lie very close to the floor of the maxillary sinus.",
            ],
            FunFact = "Opposite this tooth, the duct of the parotid gland (Stensen's duct) opens into the cheek as a small papilla.",
        },
        new()
        {
            Dentition = Dentition.Permanent, Jaw = Jaw.Upper, Position = 8, Kind = ToothKind.ThirdMolar,
            ShortName = "Third molar", PopularName = "Wisdom tooth",
            Description =
                "The last tooth of the upper arch and the most variable in shape and position. The crown is usually small and triangular, with three cusps " +
                "and many irregular grooves. The roots are short, convergent and often fused into a conical mass. " +
                "It may be missing, stay impacted in the bone or erupt tilted toward the cheek.",
            Functions =
            [
                "Adds to the chewing surface when it erupts correctly",
                "Can replace a lost molar, as a bridge abutment or through autotransplantation",
            ],
            Eruption = "17–21 years", RootCompletion = "18–25 years",
            Dims = new(6.5, 11.0, 8.5, 6.5, 10.0, 9.5),
            Roots = Roots(3, UpperMolarRoots, "1–4", 3,
                "Usually three short roots, convergent or fused into one and curved distally; their anatomy varies a lot."),
            Cusps = Cusps(3, ["mesiobuccal", "distobuccal", "palatal"],
                "Usually three cusps (two buccal and one palatal) with many secondary grooves; the shape varies greatly from person to person."),
            Enamel = Note("≈ 1.5–2 mm",
                "The enamel often has many irregular fissures that are hard to clean, a common cause of decay."),
            Dentin = Note(null,
                "Fused roots form a conical mass of dentin crossed by irregularly shaped canals."),
            Pulp = Note(null,
                "The pulp chamber and canals vary greatly (from one to four canals), which makes root canal treatment difficult."),
            ClinicalNotes =
            [
                "It often stays impacted or erupts in a poor position, tilted toward the cheek.",
                "Extraction can open a communication with the maxillary sinus or fracture the maxillary tuberosity.",
                "A significant part of the population never develops it.",
            ],
            FunFact = "The wisdom tooth owes its name to the age at which it appears (17–21), when people are supposed to have gained some wisdom.",
        },
    ];
}
