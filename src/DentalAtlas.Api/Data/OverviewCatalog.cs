using DentalAtlas.Api.Models;

namespace DentalAtlas.Api.Data;

/// <summary>Landing-page content: statistics, tooth types, facts and numbering systems (docs/SPEC.md §4.4).</summary>
public static class OverviewCatalog
{
    public static Overview Overview { get; } = new(
        Title: "DentAtlas",
        Tagline: "Atlasul interactiv 3D al danturii umane: fiecare dinte, fiecare strat, de la smalț până la nervi.",
        Stats:
        [
            new("32", "dinți permanenți", "16 pe maxilar și 16 pe mandibulă, inclusiv cele patru măsele de minte."),
            new("20", "dinți temporari", "Apar între 6 luni și 3 ani și sunt înlocuiți treptat între 6 și 12 ani."),
            new("9", "straturi anatomice", "De la gingie și osul alveolar până la pulpa, vasele și nervii din interiorul dintelui."),
            new("96%", "minerale în smalț", "Smalțul este cel mai dur țesut din corpul uman, mai dur decât osul."),
        ],
        ToothTypes:
        [
            new(ToothType.Incisor, "Incisiv", "Incisivi", 8, 8,
                Function: "Taie și secționează alimentele.",
                Description:
                    "Incisivii sunt dinții din fața gurii, câte patru pe fiecare arcadă. Sunt primii care intră în contact cu hrana, " +
                    "au un rol esențial în vorbire și dau forma zâmbetului.",
                Shape: "Coroană turtită, în formă de daltă, cu margine incizală dreaptă și o singură rădăcină."),
            new(ToothType.Canine, "Canin", "Canini", 4, 4,
                Function: "Sfâșie alimentele și ghidează mișcările laterale ale mandibulei.",
                Description:
                    "Caninii stau la colțurile arcadelor, câte unul în fiecare cadran. Au cele mai lungi rădăcini din gură, " +
                    "ceea ce îi face foarte stabili, iar în mișcările laterale protejează dinții din spate.",
                Shape: "Coroană cu un singur cuspid ascuțit și o rădăcină foarte lungă."),
            new(ToothType.Premolar, "Premolar", "Premolari", 8, 0,
                Function: "Zdrobesc alimentele, făcând trecerea de la canini la molari.",
                Description:
                    "Premolarii, câte doi în fiecare cadran, există doar în dentiția permanentă: erup în locul molarilor de lapte. " +
                    "Combină sfâșierea cu măcinarea și susțin ocluzia în zona laterală.",
                Shape: "Coroană cu doi (uneori trei) cuspizi și una sau două rădăcini."),
            new(ToothType.Molar, "Molar", "Molari", 12, 8,
                Function: "Macină și triturează alimentele.",
                Description:
                    "Molarii sunt cei mai mari dinți, așezați în spatele arcadelor. Preiau cele mai mari forțe din masticație " +
                    "și mențin înălțimea feței; al treilea molar este cunoscut drept măseaua de minte.",
                Shape: "Coroană lată, cu 3–5 cuspizi, și două sau trei rădăcini divergente."),
        ],
        Facts:
        [
            new("Mai dur decât osul",
                "Smalțul conține aproximativ 96% minerale și este cel mai dur țesut din organism, dar nu se poate regenera odată distrus.",
                "shield"),
            new("De ce doare la rece",
                "Prin dentina expusă trec milioane de tubuli plini cu lichid; mișcarea lichidului la rece sau la dulce stimulează nervii pulpei.",
                "zap"),
            new("Un amortizor natural",
                "Ligamentul parodontal, gros de doar 0,15–0,38 mm, suspendă dintele în os și ne spune cât de tare mușcăm.",
                "activity"),
            new("Unici ca amprentele",
                "Forma, poziția și lucrările dentare diferă de la un om la altul, așa că dinții pot fi folosiți la identificarea persoanelor.",
                "sparkles"),
            new("Dentina crește toată viața",
                "Odontoblastele depun continuu dentină secundară, iar camera pulpară se micșorează încet odată cu vârsta.",
                "clock"),
            new("Gură sănătoasă, inimă sănătoasă",
                "Inflamația cronică a gingiilor (parodontita) a fost asociată cu un risc mai mare de boli cardiovasculare și de diabet necontrolat.",
                "heart"),
            new("Un singur nerv pentru toți dinții",
                "Toți dinții sunt inervați de ramuri ale nervului trigemen: nervul maxilar pentru arcada de sus și nervul mandibular pentru cea de jos.",
                "brain"),
            new("Saliva repară",
                "Producem zilnic între 0,5 și 1,5 litri de salivă, care neutralizează acizii și ajută la remineralizarea smalțului.",
                "droplets"),
            new("Dinții de lapte se formează înainte de naștere",
                "Germenii dinților temporari apar încă din a șasea – a opta săptămână de viață intrauterină.",
                "baby"),
        ],
        NumberingSystems:
        [
            new(NumberingSystem.Fdi, "FDI (ISO 3950)",
                "Sistemul internațional, folosit și în România: fiecare dinte are două cifre. Prima arată cadranul (1–4 la dinții permanenți, 5–8 la cei temporari), " +
                "pornind din dreapta-sus a pacientului în sensul acelor de ceasornic, iar a doua arată poziția față de linia mediană.",
                "16"),
            new(NumberingSystem.Universal, "Universal (ADA)",
                "Folosit mai ales în Statele Unite: dinții permanenți sunt numerotați de la 1 la 32, începând cu al treilea molar superior drept " +
                "și continuând pe arcada de sus spre stânga, apoi pe cea de jos înapoi spre dreapta. Dinții temporari primesc literele A–T.",
                "3"),
            new(NumberingSystem.Palmer, "Palmer (Zsigmondy)",
                "Arcadele sunt împărțite în patru cadrane, marcate printr-un unghi (┘ └ ┐ ┌); în interiorul lui se scrie poziția dintelui față de linia mediană, " +
                "1–8 la dinții permanenți și A–E la cei temporari.",
                "6┘"),
        ]);
}
