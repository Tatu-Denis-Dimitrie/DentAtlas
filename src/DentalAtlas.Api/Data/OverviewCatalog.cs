using DentalAtlas.Api.Models;

namespace DentalAtlas.Api.Data;

/// <summary>Landing-page content: statistics, tooth types, facts and numbering systems (docs/SPEC.md §4.4).</summary>
public static class OverviewCatalog
{
    public static Overview Overview { get; } = new(
        Title: "DentAtlas",
        Tagline: "The interactive 3D atlas of the human dentition: every tooth and every layer, from enamel to nerves.",
        Stats:
        [
            new("32", "permanent teeth", "16 in the upper jaw and 16 in the lower jaw, including the four wisdom teeth."),
            new("20", "primary teeth", "They appear between 6 months and 3 years and are gradually replaced between ages 6 and 12."),
            new("9", "anatomical layers", "From the gingiva and alveolar bone to the pulp, vessels and nerves inside the tooth."),
            new("96%", "minerals in enamel", "Enamel is the hardest tissue in the human body, harder than bone."),
        ],
        ToothTypes:
        [
            new(ToothType.Incisor, "Incisor", "Incisors", 8, 8,
                Function: "Cut and bite food.",
                Description:
                    "The incisors are the front teeth, four in each arch. They are the first to meet food, " +
                    "play a key role in speech and shape the smile.",
                Shape: "A flattened, chisel-shaped crown with a straight incisal edge and a single root."),
            new(ToothType.Canine, "Canine", "Canines", 4, 4,
                Function: "Tear food and guide the sideways movements of the mandible.",
                Description:
                    "The canines sit at the corners of the arches, one in each quadrant. They have the longest roots in the mouth, " +
                    "which makes them very stable, and they protect the back teeth during sideways movements.",
                Shape: "A crown with a single pointed cusp and a very long root."),
            new(ToothType.Premolar, "Premolar", "Premolars", 8, 0,
                Function: "Crush food, bridging the canines and the molars.",
                Description:
                    "The premolars, two in each quadrant, exist only in the permanent dentition: they erupt in place of the primary molars. " +
                    "They combine tearing with grinding and support the bite at the side of the arch.",
                Shape: "A crown with two (sometimes three) cusps and one or two roots."),
            new(ToothType.Molar, "Molar", "Molars", 12, 8,
                Function: "Grind and crush food.",
                Description:
                    "The molars are the largest teeth, placed at the back of the arches. They take the largest chewing forces " +
                    "and keep the height of the face; the third molar is known as the wisdom tooth.",
                Shape: "A wide crown with 3–5 cusps and two or three divergent roots."),
        ],
        Facts:
        [
            new("Harder than bone",
                "Enamel contains about 96% minerals and is the hardest tissue in the body, but once destroyed it cannot regenerate.",
                "shield"),
            new("Why cold hurts",
                "Exposed dentin is crossed by millions of fluid-filled tubules; when cold or sweet food moves that fluid, it stimulates the nerves of the pulp.",
                "zap"),
            new("A natural shock absorber",
                "The periodontal ligament, only 0.15–0.38 mm thick, suspends the tooth in the bone and tells us how hard we bite.",
                "activity"),
            new("As unique as fingerprints",
                "The shape and position of teeth and dental work differ from person to person, so teeth can be used to identify people.",
                "sparkles"),
            new("Dentin grows all your life",
                "Odontoblasts keep laying down secondary dentin, so the pulp chamber slowly shrinks with age.",
                "clock"),
            new("Healthy mouth, healthy heart",
                "Chronic gum inflammation (periodontitis) has been linked to a higher risk of cardiovascular disease and poorly controlled diabetes.",
                "heart"),
            new("One nerve for all teeth",
                "All teeth are supplied by branches of the trigeminal nerve: the maxillary nerve for the upper arch and the mandibular nerve for the lower one.",
                "brain"),
            new("Saliva repairs",
                "We produce 0.5 to 1.5 liters of saliva a day, which neutralizes acids and helps remineralize enamel.",
                "droplets"),
            new("Baby teeth form before birth",
                "The germs of the primary teeth appear as early as the sixth to eighth week of life in the womb.",
                "baby"),
        ],
        NumberingSystems:
        [
            new(NumberingSystem.Fdi, "FDI (ISO 3950)",
                "The international system, used in most of the world: every tooth has two digits. The first gives the quadrant (1–4 for permanent teeth, 5–8 for primary teeth), " +
                "counted clockwise from the patient's upper right as seen by the dentist, and the second gives the position from the midline.",
                "16"),
            new(NumberingSystem.Universal, "Universal (ADA)",
                "Used mainly in the United States: permanent teeth are numbered 1 to 32, starting with the upper right third molar, " +
                "continuing along the upper arch to the left and back along the lower arch to the right. Primary teeth get the letters A–T.",
                "3"),
            new(NumberingSystem.Palmer, "Palmer (Zsigmondy)",
                "The arches are split into four quadrants, marked by an angle (┘ └ ┐ ┌); inside it goes the position of the tooth from the midline, " +
                "1–8 for permanent teeth and A–E for primary teeth.",
                "6┘"),
        ]);
}
