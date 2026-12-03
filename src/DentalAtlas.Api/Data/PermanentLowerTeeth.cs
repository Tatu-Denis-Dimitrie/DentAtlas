using DentalAtlas.Api.Models;
using static DentalAtlas.Api.Data.T;

namespace DentalAtlas.Api.Data;

/// <summary>Permanent mandibular teeth (FDI quadrants 3 and 4). Measurements: Wheeler-style averages.</summary>
internal static class PermanentLowerTeeth
{
    private static readonly string[] FourCusps = ["mezio-vestibular", "disto-vestibular", "mezio-lingual", "disto-lingual"];

    public static readonly ToothTemplate[] Templates =
    [
        new()
        {
            Dentition = Dentition.Permanent, Jaw = Jaw.Lower, Position = 1, Kind = ToothKind.CentralIncisor,
            ShortName = "Incisiv central",
            Description =
                "Cel mai mic dinte permanent și singurul aproape perfect simetric — e greu de spus dacă provine din dreapta sau din stânga. " +
                "Coroana este îngustă, cu fața vestibulară netedă și o margine incizală dreaptă. " +
                "Rădăcina este turtită lateral: foarte îngustă mezio-distal, dar lată vestibulo-lingual.",
            Functions =
            [
                "Taie alimentele împreună cu incisivii superiori",
                "Sprijină buza inferioară",
                "Participă la pronunția sunetelor",
            ],
            Eruption = "6–7 ani", RootCompletion = "9 ani",
            Dims = new(9.0, 12.5, 5.0, 3.5, 6.0, 5.3),
            Roots = Roots(1, SingleRoot, "1–2", 1,
                "Rădăcină unică, foarte îngustă mezio-distal și lată vestibulo-lingual, cu depresiuni longitudinale pe ambele fețe proximale."),
            Cusps = Cusps(0, [],
                "Nu are cuspizi; marginea incizală dreaptă este așezată de obicei puțin lingual față de axul rădăcinii."),
            Enamel = Note("≈ 1 mm la marginea incizală",
                "Strat subțire de smalț; marginea incizală se uzează devreme, expunând o linie îngustă de dentină."),
            Dentin = Note(null,
                "Peretele de dentină dintre canal și fețele proximale este foarte subțire, din cauza rădăcinii înguste."),
            Pulp = Note(null,
                "Camera pulpară este îngustă; la o parte dintre dinți canalul se împarte într-un canal vestibular și unul lingual."),
            ClinicalNotes =
            [
                "Fața linguală este locul unde tartrul se depune cel mai repede, chiar în dreptul orificiilor glandelor salivare de sub limbă.",
                "Înghesuirea incisivilor inferiori este una dintre cele mai frecvente probleme ortodontice.",
                "Poate avea un al doilea canal (lingual), ușor de omis la tratamentul de canal.",
            ],
            FunFact = "Este cel mai mic dinte permanent din gură: coroana lui are în jur de 5 mm lățime.",
        },
        new()
        {
            Dentition = Dentition.Permanent, Jaw = Jaw.Lower, Position = 2, Kind = ToothKind.LateralIncisor,
            ShortName = "Incisiv lateral",
            Description =
                "Seamănă mult cu incisivul central inferior, dar este puțin mai lat și mai lung, iar marginea incizală este ușor răsucită distal, " +
                "urmând curbura arcadei. Unghiul disto-incizal este mai rotunjit decât cel mezio-incizal. " +
                "Rădăcina este unică, turtită mezio-distal și ceva mai lungă decât la incisivul central.",
            Functions =
            [
                "Taie alimentele",
                "Face trecerea spre canin, urmând curbura arcadei",
                "Susține buza inferioară",
            ],
            Eruption = "7–8 ani", RootCompletion = "10 ani",
            Dims = new(9.5, 14.0, 5.5, 4.0, 6.5, 5.8),
            Roots = Roots(1, SingleRoot, "1–2", 1,
                "O singură rădăcină lungă, turtită mezio-distal, cu șanțuri longitudinale pe fețele proximale; uneori conține două canale."),
            Cusps = Cusps(0, [],
                "Nu are cuspizi; marginea incizală este ușor răsucită distal, în continuarea curburii arcadei."),
            Enamel = Note("≈ 1 mm",
                "Smalț subțire, asemănător celui de la incisivul central inferior; uzura marginii incizale apare relativ devreme."),
            Dentin = Note(null,
                "Dentina rădăcinii este lată vestibulo-lingual și foarte subțire pe fețele proximale."),
            Pulp = Note(null,
                "Canalul poate fi unic sau dublat (vestibular și lingual), cele două unindu-se frecvent spre apex."),
            ClinicalNotes =
            [
                "Ca și incisivul central, poate avea două canale, iar al doilea este ușor de omis.",
                "Este frecvent implicat în înghesuirile dentare din zona frontală.",
                "Tartrul se depune rapid și pe fața linguală a acestui dinte.",
            ],
            FunFact = "Spre deosebire de maxilar, unde incisivul central este mult mai lat decât lateralul, la mandibulă lateralul este chiar puțin mai lat decât centralul.",
        },
        new()
        {
            Dentition = Dentition.Permanent, Jaw = Jaw.Lower, Position = 3, Kind = ToothKind.Canine,
            ShortName = "Canin", PopularName = "Colț",
            Description =
                "Asemănător caninului superior, dar mai îngust, cu o coroană lungă și un cuspid mai puțin ascuțit. " +
                "Creasta mezială a cuspidului este mai scurtă decât cea distală, iar conturul mezial al coroanei continuă aproape în linie dreaptă conturul rădăcinii. " +
                "Cingulumul lingual este discret, iar rădăcina lungă îl face foarte stabil.",
            Functions =
            [
                "Sfâșie alimentele",
                "Participă la ghidajul lateral al mandibulei, împreună cu caninul superior",
                "Susține colțul buzei inferioare",
            ],
            Eruption = "9–10 ani", RootCompletion = "12–14 ani",
            Dims = new(11.0, 16.0, 7.0, 5.5, 7.5, 7.0),
            Roots = Roots(1, SingleRoot, "1–2", 1,
                "Rădăcină lungă (~16 mm), turtită mezio-distal; rareori se bifurcă într-o rădăcină vestibulară și una linguală."),
            Cusps = Cusps(1, ["cuspidul canin"],
                "Un singur cuspid, mai puțin ascuțit decât la caninul superior; creasta mezială este mai scurtă decât cea distală."),
            Enamel = Note("până la ≈ 2 mm la vârful cuspidului",
                "Smalțul este gros la vârful cuspidului, care se tocește cu vârsta prin contactul cu caninul superior."),
            Dentin = Note(null,
                "Dentina formează o rădăcină lungă și masivă, cu pereți groși și rezistenți."),
            Pulp = Note(null,
                "Un singur corn pulpar sub vârful cuspidului; canalul lung poate fi rareori dublat (vestibular și lingual)."),
            ClinicalNotes =
            [
                "Datorită rădăcinii lungi, este un stâlp foarte bun pentru protezele parțiale.",
                "Este adesea unul dintre ultimii dinți păstrați la vârstnici.",
                "Rareori are două rădăcini, ceea ce complică extracția sau tratamentul de canal.",
            ],
            FunFact = "Coroana caninului inferior este una dintre cele mai lungi din toată dentiția — în jur de 11 mm.",
        },
        new()
        {
            Dentition = Dentition.Permanent, Jaw = Jaw.Lower, Position = 4, Kind = ToothKind.FirstPremolar,
            ShortName = "Primul premolar",
            Description =
                "Dinte de tranziție între canin și molari, care privit din lateral amintește de un canin mic. Cuspidul vestibular este mare și ascuțit, " +
                "iar cel lingual este mic, uneori aproape nefuncțional. O creastă transversală unește cei doi cuspizi și separă două fosete mici. " +
                "Are o singură rădăcină conică.",
            Functions =
            [
                "Ajută caninul la sfâșierea alimentelor",
                "Începe zdrobirea alimentelor",
                "Susține colțul gurii",
            ],
            Eruption = "10–12 ani", RootCompletion = "12–13 ani",
            Dims = new(8.5, 14.0, 7.0, 5.0, 7.5, 6.5),
            Roots = Roots(1, SingleRoot, "1–2", 1,
                "O singură rădăcină conică; la aproximativ un sfert dintre dinți canalul se împarte în două în treimea apicală."),
            Cusps = Cusps(2, ["vestibular", "lingual"],
                "Doi cuspizi: unul vestibular mare și ascuțit și unul lingual mic, unite printr-o creastă transversală."),
            Enamel = Note("≈ 1,5 mm pe cuspidul vestibular",
                "Smalțul este mai gros pe cuspidul vestibular, singurul care participă intens la masticație."),
            Dentin = Note(null,
                "Coroana este înclinată lingual față de rădăcină, iar dentina urmează această înclinație."),
            Pulp = Note(null,
                "Un corn pulpar vestibular proeminent și unul lingual discret; canalul este adesea complex, cu ramificări în treimea apicală."),
            ClinicalNotes =
            [
                "Anatomia canalelor este mai complicată decât pare: împărțirea canalului spre apex poate trece neobservată.",
                "Gaura mentonieră, situată de obicei în dreptul apexurilor premolarilor, trebuie avută în vedere la intervenții chirurgicale și la implanturi.",
                "Cuspidul lingual mic face ca fosetele să fie înguste și ușor de colonizat de placă.",
            ],
            FunFact = "Cuspidul său lingual este atât de mic încât, privit din lateral, dintele seamănă cu un canin mic — o adevărată formă de tranziție.",
        },
        new()
        {
            Dentition = Dentition.Permanent, Jaw = Jaw.Lower, Position = 5, Kind = ToothKind.SecondPremolar,
            ShortName = "Al doilea premolar",
            Description =
                "Mai mare și mai „molarizat” decât primul premolar inferior. Forma cea mai frecventă are trei cuspizi — unul vestibular și doi linguali, " +
                "separați de șanțuri în formă de Y —, iar cealaltă are doi cuspizi, cu un șanț central în formă de H sau U. " +
                "Rădăcina este unică, mai lungă și mai robustă decât la primul premolar.",
            Functions =
            [
                "Zdrobește și macină alimentele",
                "Susține ocluzia dintre primul premolar și primul molar",
                "Ajută la menținerea dimensiunii verticale a feței",
            ],
            Eruption = "11–12 ani", RootCompletion = "13–14 ani",
            Dims = new(8.0, 14.5, 7.0, 5.0, 8.0, 7.0),
            Roots = Roots(1, SingleRoot, "1", 1,
                "O singură rădăcină conică și robustă, mai lungă decât a primului premolar inferior, de obicei cu un singur canal."),
            Cusps = Cusps(3, ["vestibular", "mezio-lingual", "disto-lingual"],
                "În forma cea mai frecventă are trei cuspizi: unul vestibular mare și doi linguali mai mici, separați de un șanț în formă de Y."),
            Enamel = Note("≈ 1,5–2 mm pe cuspizi",
                "Smalțul acoperă o față ocluzală mai largă, cu fosete și șanțuri în formă de Y sau H."),
            Dentin = Note(null,
                "Dentina formează o coroană voluminoasă, aproape pătrată privită ocluzal la forma cu trei cuspizi."),
            Pulp = Note(null,
                "Două sau trei coarne pulpare, după numărul cuspizilor; canalul este de obicei unic și relativ drept."),
            ClinicalNotes =
            [
                "După măselele de minte, este dintele care lipsește cel mai des din naștere; molarul de lapte de deasupra poate rămâne atunci pe arcadă mulți ani.",
                "Gaura mentonieră se află adesea chiar sub apexul lui.",
                "Erupe printre ultimii, iar pierderea timpurie a molarului temporar îi poate lăsa spațiu insuficient.",
            ],
            FunFact = "Este singurul premolar care are frecvent trei cuspizi, motiv pentru care seamănă cu un molar în miniatură.",
        },
        new()
        {
            Dentition = Dentition.Permanent, Jaw = Jaw.Lower, Position = 6, Kind = ToothKind.FirstMolar,
            ShortName = "Primul molar", PopularName = "Molarul de 6 ani",
            Description =
                "Cel mai mare dinte al mandibulei și, de obicei, primul dinte permanent care erupe. Coroana este alungită mezio-distal și are cinci cuspizi: " +
                "trei vestibulari (mezio-vestibular, disto-vestibular și distal) și doi linguali, mai înalți și mai ascuțiți. " +
                "Are două rădăcini bine separate — mezială, curbată distal, și distală, mai dreaptă.",
            Functions =
            [
                "Macină alimentele — principalul dinte al masticației",
                "Stabilește relația de ocluzie cu primul molar superior",
                "Ghidează erupția și alinierea celorlalți dinți posteriori",
            ],
            Eruption = "6–7 ani", RootCompletion = "9–10 ani",
            Dims = new(7.5, 14.0, 11.0, 9.0, 10.5, 9.0),
            Roots = Roots(2, LowerMolarRoots, "3–4", 3,
                "Două rădăcini late și bine separate: mezială (curbată distal, cu două canale) și distală (mai dreaptă, cu unul sau două canale)."),
            Cusps = Cusps(5, ["mezio-vestibular", "disto-vestibular", "distal", "mezio-lingual", "disto-lingual"],
                "Cinci cuspizi: trei vestibulari și doi linguali, mai înalți; șanțurile dintre ei desenează un model asemănător literei Y."),
            Enamel = Note("≈ 2–2,5 mm pe cuspizi",
                "Smalțul este gros pe cuspizii linguali; fisurile ocluzale adânci fac din acest dinte dintele permanent cel mai des afectat de carie."),
            Dentin = Note(null,
                "Dentina formează un trunchi radicular scurt, iar furcația dintre cele două rădăcini se află la doar câțiva milimetri sub colet."),
            Pulp = Note(null,
                "Camera pulpară are cinci coarne pulpare, cele meziale fiind mai înalte; de obicei pornesc trei canale: două meziale și unul distal (uneori două distale)."),
            Cementum = Note("până la ≈ 0,2 mm spre apexuri",
                "Cementul acoperă cele două rădăcini și zona de furcație, vulnerabilă în parodontită."),
            ClinicalNotes =
            [
                "Este dintele permanent cel mai des afectat de carie și adesea primul pierdut.",
                "Tratamentul de canal presupune de obicei trei canale, uneori patru.",
                "Erupe în jurul vârstei de 6 ani în spatele dinților de lapte, așa că părinții îl confundă ușor cu un dinte temporar.",
                "Sigilarea fisurilor după erupție este una dintre cele mai eficiente măsuri de prevenție.",
            ],
            FunFact = "Este adesea primul dinte permanent care apare în gură — fără să cadă vreun dinte de lapte înaintea lui.",
        },
        new()
        {
            Dentition = Dentition.Permanent, Jaw = Jaw.Lower, Position = 7, Kind = ToothKind.SecondMolar,
            ShortName = "Al doilea molar", PopularName = "Molarul de 12 ani",
            Description =
                "Mai mic și mai simetric decât primul molar inferior, cu patru cuspizi aproape egali, doi vestibulari și doi linguali. " +
                "Șanțurile ocluzale formează o cruce aproape perfectă. " +
                "Cele două rădăcini, mezială și distală, sunt mai apropiate și mai înclinate distal decât la primul molar.",
            Functions =
            [
                "Macină alimentele",
                "Preia forțele masticatorii din spatele arcadei",
                "Susține ocluzia posterioară",
            ],
            Eruption = "11–13 ani", RootCompletion = "14–15 ani",
            Dims = new(7.0, 13.0, 10.5, 8.0, 10.0, 9.0),
            Roots = Roots(2, LowerMolarRoots, "2–3", 3,
                "Două rădăcini, mezială și distală, mai apropiate și mai paralele decât la primul molar; uneori fuzionează, formând o rădăcină în formă de C."),
            Cusps = Cusps(4, FourCusps,
                "Patru cuspizi aproape egali; șanțul central și cel vestibulo-lingual se intersectează în formă de cruce."),
            Enamel = Note("≈ 2 mm pe cuspizi",
                "Smalțul acoperă patru cuspizi rotunjiți; fisurile în cruce rețin ușor placa bacteriană."),
            Dentin = Note(null,
                "Trunchiul radicular este mai lung decât la primul molar, iar furcația se află mai departe de colet."),
            Pulp = Note(null,
                "Camera pulpară are patru coarne pulpare; de obicei trei canale (două meziale și unul distal), iar la rădăcinile fuzionate canalul poate avea formă de C."),
            ClinicalNotes =
            [
                "Canalele în formă de C, mai frecvente la unele populații, fac tratamentul endodontic mai dificil.",
                "Este greu de periat, mai ales pe fața distală.",
                "După pierderea primului molar, tinde să se încline spre mezial, perturbând ocluzia.",
            ],
            FunFact = "Șanțurile de pe fața lui ocluzală formează o cruce aproape perfectă, după care stomatologii îl recunosc imediat.",
        },
        new()
        {
            Dentition = Dentition.Permanent, Jaw = Jaw.Lower, Position = 8, Kind = ToothKind.ThirdMolar,
            ShortName = "Al treilea molar", PopularName = "Măseaua de minte",
            Description =
                "Ultimul dinte al mandibulei, cu formă variabilă: de obicei o coroană cu patru sau cinci cuspizi și o față ocluzală cu multe șanțuri neregulate. " +
                "Rădăcinile sunt mai scurte, adesea fuzionate și curbate distal. " +
                "Lipsa spațiului din spatele arcadei face ca mulți dintre acești dinți să rămână incluși sau parțial erupți.",
            Functions =
            [
                "Completează suprafața de masticație atunci când erupe corect",
                "Poate fi folosit ca stâlp de punte sau transplantat în locul unui molar pierdut",
            ],
            Eruption = "17–21 ani", RootCompletion = "18–25 ani",
            Dims = new(7.0, 11.0, 10.0, 7.5, 9.5, 9.0),
            Roots = Roots(2, LowerMolarRoots, "1–3", 2,
                "De obicei două rădăcini, mezială și distală, scurte, convergente sau fuzionate și curbate distal; apexurile pot ajunge foarte aproape de canalul mandibular."),
            Cusps = Cusps(4, FourCusps,
                "De obicei patru cuspizi (uneori cinci), cu o față ocluzală plină de șanțuri secundare."),
            Enamel = Note("≈ 1,5–2 mm",
                "Smalțul are multe fisuri neregulate; un dinte parțial erupt, acoperit de gingie, se cariază ușor."),
            Dentin = Note(null,
                "Rădăcinile scurte, adesea fuzionate, formează o masă conică de dentină."),
            Pulp = Note(null,
                "Camera pulpară și canalele au o anatomie foarte variabilă, de obicei cu două sau trei canale."),
            ClinicalNotes =
            [
                "Este dintele care rămâne cel mai des inclus; erupția parțială poate produce pericoronarită, inflamația gingiei din jurul coroanei.",
                "Apexurile sunt adesea foarte aproape de canalul nervului alveolar inferior, iar extracția poate produce o amorțeală temporară a buzei.",
                "Poate împinge sau caria fața distală a celui de-al doilea molar.",
            ],
            FunFact = "Aproximativ un sfert dintre oameni au cel puțin o măsea de minte inclusă, iar unii nu formează deloc măsele de minte.",
        },
    ];
}
