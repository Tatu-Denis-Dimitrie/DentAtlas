using System.Collections.Frozen;
using DentalAtlas.Api.Models;

namespace DentalAtlas.Api.Data;

/// <summary>The 9 anatomical layers, ordered from the outermost (gingiva) to the innermost (nerves). Colors: docs/SPEC.md §4.3.</summary>
public static class LayerCatalog
{
    public static IReadOnlyList<ToothLayer> All { get; } =
    [
        new(LayerKey.Gingiva, "Gingiva", "Gingiva", LayerCategory.Support, "#e7848f", 1,
            ShortDescription: "The pink mucosa that covers the alveolar bone and surrounds the necks of the teeth.",
            Description:
                "The gingiva is the part of the oral mucosa that covers the alveolar processes and attaches to the necks of the teeth. " +
                "It consists of the free gingiva, which forms the margin around the tooth and borders the gingival sulcus, and the attached gingiva, firmly bound to the bone. " +
                "Its keratinized epithelium withstands the friction of chewing. Healthy gingiva is pale pink, firm and does not bleed when brushed.",
            Composition: "Keratinized stratified squamous epithelium over dense connective tissue rich in collagen fibers.",
            Thickness: "Gingival sulcus 0.5–3 mm deep; attached gingiva 1–9 mm wide.",
            Functions:
            [
                "Seals the junction between tooth and bone through the epithelial attachment",
                "Protects the alveolar bone from bacteria and injury",
                "Withstands the friction of chewing",
            ],
            Facts:
            [
                "Bleeding when brushing is the most common sign of gingivitis, a reversible inflammation.",
                "The finely dimpled, \"orange peel\" texture of the attached gingiva is a sign of health.",
                "Untreated periodontitis, the advanced stage of gum disease, is a major cause of tooth loss in adults.",
            ]),

        new(LayerKey.Bone, "Alveolar bone", "Processus alveolaris", LayerCategory.Support, "#d8c8ad", 2,
            ShortDescription: "The bone of the jaws in which the roots of the teeth are anchored.",
            Description:
                "The alveolar process is the part of the maxilla and mandible that holds the dental sockets, the cavities in which the roots sit. " +
                "The socket wall (lamina dura) is a thin layer of compact bone pierced by the fibers of the periodontal ligament, and between the sockets lies spongy, trabecular bone. " +
                "Alveolar bone exists only as long as there are teeth: after an extraction it gradually resorbs. " +
                "Its constant remodeling is what makes it possible to move teeth with orthodontic treatment.",
            Composition: "About 60% minerals (hydroxyapatite), 25% organic matrix (mainly type I collagen) and 15% water.",
            Thickness: "The lamina dura is 0.1–0.4 mm thick; the alveolar process spans the full length of the roots.",
            Functions:
            [
                "Anchors the roots through the periodontal ligament",
                "Distributes and absorbs chewing forces",
                "Houses the vessels and nerves that enter the teeth",
                "Remodels according to the forces acting on it (for example in orthodontics)",
            ],
            Facts:
            [
                "On X-rays, the lamina dura shows as a continuous white line around the root.",
                "After a tooth is lost, the alveolar ridge can lose up to half of its width in the first year.",
                "Dental implants rely on osseointegration: bone grows directly onto the titanium surface.",
            ]),

        new(LayerKey.Pdl, "Periodontal ligament", "Ligamentum periodontale", LayerCategory.Support, "#f4a7b9", 3,
            ShortDescription: "The fibrous tissue that ties the root to the bone and cushions forces.",
            Description:
                "The periodontal ligament is a thin layer of connective tissue that fills the space between the root cementum and the alveolar bone. " +
                "Its collagen fibers are embedded at one end in the cementum and at the other in the bone (Sharpey's fibers), effectively suspending the tooth in its socket. " +
                "It works as a shock absorber and contains receptors that let us sense how hard we bite. " +
                "Thanks to it, teeth have a very small physiological mobility.",
            Composition: "Collagen fibers (mainly types I and III), fibroblasts, defense cells, blood vessels, nerve endings and ground substance.",
            Thickness: "0.15–0.38 mm, thinnest in the middle third of the root.",
            Functions:
            [
                "Holds the tooth in its socket",
                "Cushions and distributes chewing forces",
                "Provides proprioception, the sense of pressure when biting",
                "Nourishes the cementum and takes part in bone remodeling",
            ],
            Facts:
            [
                "Orthodontic appliances work through this ligament: pressure triggers bone resorption on one side and bone formation on the other.",
                "A healthy tooth can move 0.1–0.2 mm thanks to the periodontal ligament.",
                "On X-rays, the ligament space shows as a thin dark line between the root and the lamina dura.",
            ]),

        new(LayerKey.Cementum, "Cementum", "Cementum", LayerCategory.Hard, "#cfae72", 4,
            ShortDescription: "The mineralized tissue that covers the root of the tooth.",
            Description:
                "Cementum is a hard, bone-like tissue that covers the root dentin from the cemento-enamel junction to the apex. " +
                "The fibers of the periodontal ligament are anchored in it, tying the tooth to the bone. " +
                "In the cervical third it is acellular, while toward the apex it becomes cellular and contains cementocytes. " +
                "Unlike bone, it has no blood vessels and barely remodels, but it keeps being laid down throughout life, compensating for wear.",
            Composition: "About 45–50% minerals (hydroxyapatite); the rest is organic matrix, mainly collagen, and water.",
            Thickness: "20–50 µm at the neck, up to 150–200 µm (or more) at the apex.",
            Functions:
            [
                "Anchors the fibers of the periodontal ligament",
                "Protects the root dentin",
                "Compensates for occlusal wear by continuous deposition at the apex",
                "Repairs small root resorptions",
            ],
            Facts:
            [
                "At the cemento-enamel junction, cementum slightly overlaps the enamel in about 60% of cases, meets it edge to edge in 30% and leaves the dentin exposed in 10%.",
                "Excessive cementum deposition (hypercementosis) thickens the apex and can complicate extraction.",
                "Cementum is softer than dentin, which is why it wears easily with aggressive brushing.",
            ]),

        new(LayerKey.Enamel, "Enamel", "Enamelum", LayerCategory.Hard, "#f4f0e6", 5,
            ShortDescription: "The outer covering of the crown, the hardest tissue in the human body.",
            Description:
                "Enamel covers the crown of the tooth and is the most mineralized and hardest tissue in the body. " +
                "It is made of millions of hydroxyapatite prisms, oriented roughly perpendicular to the surface, which give it its resistance to wear. " +
                "It contains no cells, vessels or nerves, so it does not hurt and cannot regenerate once destroyed. " +
                "It can, however, remineralize superficially with the help of saliva and fluoride.",
            Composition: "About 96% minerals (hydroxyapatite crystals), 3% water and 1% organic matrix (amelogenins, enamelins).",
            Thickness: "Up to 2–2.5 mm on the cusps and incisal edge, thinning to zero at the neck; about 1 mm in primary teeth.",
            Functions:
            [
                "Protects the dentin and pulp from forces, temperature and acids",
                "Resists the wear of chewing",
                "Gives teeth their glossy, translucent look",
            ],
            Facts:
            [
                "The color of teeth comes largely from the yellowish dentin seen through the translucent enamel.",
                "Fluoride turns hydroxyapatite into fluorapatite, which better resists the acids produced by bacteria.",
                "Enamel is formed by ameloblasts, cells that disappear after the tooth erupts, which is why it cannot be rebuilt.",
            ]),

        new(LayerKey.Dentin, "Dentin", "Dentinum", LayerCategory.Hard, "#e9c98b", 6,
            ShortDescription: "The yellowish tissue that forms the bulk of the tooth, under the enamel and cementum.",
            Description:
                "Dentin forms most of the tooth and surrounds the pulp; it is covered by enamel in the crown and by cementum in the root. " +
                "It is crossed by millions of dentinal tubules, microscopic channels that start at the pulp and contain fluid and the extensions of the odontoblasts. " +
                "When dentin is exposed, movement of this fluid stimulates the nerves and causes sensitivity (the hydrodynamic theory). " +
                "Unlike enamel, dentin forms throughout life: secondary and reparative dentin gradually narrow the pulp chamber.",
            Composition: "About 70% minerals (hydroxyapatite), 20% organic matrix (mainly type I collagen) and 10% water.",
            Thickness: "Usually 2–3.5 mm; it increases with age as secondary dentin is laid down.",
            Functions:
            [
                "Supports the enamel and, being more elastic, protects it from cracking",
                "Protects the pulp",
                "Transmits stimuli to the nerves of the pulp",
                "Partly repairs itself with reparative dentin in response to decay or wear",
            ],
            Facts:
            [
                "A square millimeter of dentin contains roughly 20,000 to 45,000 tubules.",
                "Dentin is softer than enamel, which is why decay spreads quickly once it gets past the enamel.",
                "The ivory of elephant tusks is actually dentin.",
            ]),

        new(LayerKey.Pulp, "Dental pulp", "Pulpa dentis", LayerCategory.Soft, "#ef6f7f", 7,
            ShortDescription: "The soft, living tissue at the center of the tooth, with vessels and nerves.",
            Description:
                "The pulp fills the pulp chamber in the crown and the canals in the roots, and connects with the rest of the body through the apical foramen. " +
                "It is a loose connective tissue with odontoblasts at its edge, fibroblasts, defense cells, blood vessels and nerves. " +
                "It forms dentin, nourishes the tooth and makes it sensitive. " +
                "Its inflammation (pulpitis) causes intense toothache; when it can no longer heal, root canal treatment is needed.",
            Composition: "Loose connective tissue: odontoblasts, fibroblasts, stem cells, immune cells, collagen fibers, blood vessels and nerve fibers; about 75% water.",
            Thickness: "The pulp chamber measures a few millimeters; the canals narrow toward the apex to about 0.3 mm.",
            Functions:
            [
                "Formative: produces dentin throughout life",
                "Nutritive: nourishes the dentin through its vessels",
                "Sensory: transmits pain",
                "Defensive: responds to decay with inflammation and reparative dentin",
            ],
            Facts:
            [
                "The pulp of baby teeth contains stem cells that can be collected after the tooth falls out.",
                "The pulp horns sit under the cusps; in young teeth they are tall, which is why decay reaches the pulp sooner.",
                "The pulp is enclosed by rigid dentin walls, so inflammation raises the pressure and causes intense, throbbing pain.",
            ]),

        new(LayerKey.Vessels, "Blood vessels", "Vasa sanguinea pulpae", LayerCategory.Soft, "#e5484d", 8,
            ShortDescription: "Arterioles and venules that nourish the pulp, entering through the apex.",
            Description:
                "The vessels of the pulp come from branches of the maxillary artery: the superior alveolar arteries for the upper teeth and the inferior alveolar artery for the lower ones. " +
                "Arterioles enter through the apical foramen, run up the root canal and form a dense capillary network in the pulp chamber, especially beneath the odontoblast layer. " +
                "Blood returns through thin-walled venules that also leave through the apex. " +
                "Relative to its volume, the pulp has one of the richest blood supplies in the body.",
            Composition: "Arterioles, capillaries (including fenestrated ones), venules and lymphatic vessels with thin walls suited to the enclosed space of the pulp.",
            Thickness: "Arterioles of about 50–100 µm where they enter the canal; capillaries of 4–8 µm.",
            Functions:
            [
                "Bring oxygen and nutrients to the odontoblasts and other cells",
                "Remove metabolic waste",
                "Carry defense cells during inflammation",
                "Maintain the fluid pressure of the pulp",
            ],
            Facts:
            [
                "Modern vitality tests (pulse oximetry, laser Doppler) check blood flow, not the nerves.",
                "Trauma can tear the vessels at the apex, and the tooth may darken over the following months.",
                "Young teeth, with a wide apical foramen, have a richer blood supply and heal better after trauma.",
            ]),

        new(LayerKey.Nerves, "Nerves", "Nervi dentales", LayerCategory.Soft, "#ffd54a", 9,
            ShortDescription: "Nerve fibers from the trigeminal nerve that make the tooth sensitive.",
            Description:
                "The teeth are supplied by branches of the trigeminal nerve (cranial nerve V): the superior alveolar nerves, from the maxillary nerve (V2), " +
                "for the upper teeth and the inferior alveolar nerve, from the mandibular nerve (V3), for the lower ones. " +
                "The fibers enter through the apical foramen together with the vessels, run up the canal and branch in the pulp chamber, forming the plexus of Raschkow beneath the odontoblasts. " +
                "A-delta fibers carry sharp, well-localized pain, while C fibers carry the dull, diffuse pain typical of pulpitis.",
            Composition: "Myelinated A-delta fibers (and a few A-beta fibers), unmyelinated C fibers and sympathetic fibers that control the vessels.",
            Thickness: "A-delta fibers of 1–5 µm and C fibers under 1.5 µm, grouped into bundles that enter through the apex.",
            Functions:
            [
                "Signal pain: an alarm system for decay, cracks or trauma",
                "Regulate blood flow in the pulp (sympathetic fibers)",
                "Take part in the defensive inflammatory response",
            ],
            Facts:
            [
                "Any stimulus that reaches the pulp, whether heat, cold or pressure, is felt as pain.",
                "Numbing the lower teeth usually blocks the inferior alveolar nerve, which is why half of the lip and chin go numb as well.",
                "Pain from an upper tooth can be felt in a lower tooth (referred pain), because both branches come from the same trigeminal nerve.",
                "The plexus of Raschkow only develops fully after the root of the tooth has formed.",
            ]),
    ];

    private static readonly FrozenDictionary<string, ToothLayer> ByKey =
        All.ToFrozenDictionary(l => KeyString(l.Key), StringComparer.OrdinalIgnoreCase);

    /// <summary>Finds a layer by its JSON key ("enamel", "pdl"…), case-insensitively.</summary>
    public static ToothLayer? Find(string key) => ByKey.GetValueOrDefault(key);

    /// <summary>The JSON (kebab-case) name of a layer key.</summary>
    public static string KeyString(LayerKey key) => System.Text.Json.JsonNamingPolicy.KebabCaseLower.ConvertName(key.ToString());
}
