using DentalAtlas.Api.Models;
using static DentalAtlas.Api.Data.T;

namespace DentalAtlas.Api.Data;

/// <summary>Primary (deciduous, "milk") teeth — FDI quadrants 5–8. Measurements: Wheeler-style averages.</summary>
internal static class PrimaryTeeth
{
    private static readonly string[] FourUpperCusps = ["mezio-vestibular", "disto-vestibular", "mezio-palatinal", "disto-palatinal"];
    private static readonly string[] FourLowerCusps = ["mezio-vestibular", "disto-vestibular", "mezio-lingual", "disto-lingual"];
    private static readonly string[] FiveLowerCusps = ["mezio-vestibular", "disto-vestibular", "distal", "mezio-lingual", "disto-lingual"];
    private const string ThinEnamel = "≈ 1 mm";

    public static readonly ToothTemplate[] Templates =
    [
        // ---------------------------------------------------------------- upper (quadrants 5, 6)
        new()
        {
            Dentition = Dentition.Primary, Jaw = Jaw.Upper, Position = 1, Kind = ToothKind.CentralIncisor,
            ShortName = "Incisiv central temporar",
            Description =
                "Incisivul de lapte cu cea mai lată coroană — mai lată decât înaltă, trăsătură unică printre incisivi. Fața vestibulară este netedă, fără mameloni, " +
                "iar la colet se observă o constricție pronunțată. Rădăcina este lungă față de coroană și înclinată vestibular, " +
                "lăsând loc germenului dintelui permanent, situat spre palat.",
            Functions =
            [
                "Taie alimentele moi ale copilului mic",
                "Ajută la dezvoltarea vorbirii",
                "Păstrează spațiul pentru incisivul permanent",
            ],
            Eruption = "8–12 luni", RootCompletion = "1,5 ani", Exfoliation = "6–7 ani",
            Dims = new(6.0, 10.0, 6.5, 4.5, 5.0, 4.0),
            Roots = Roots(1, SingleRoot, "1", 1,
                "O singură rădăcină conică, aproape dublă față de coroană, care se resoarbe treptat sub presiunea incisivului permanent în erupție."),
            Cusps = Cusps(0, [], "Nu are cuspizi; marginea incizală este dreaptă și nu prezintă mameloni."),
            Enamel = Note(ThinEnamel,
                "Smalțul este subțire și mai alb decât la dinții permanenți; se termină brusc la colet, unde formează o creastă cervicală."),
            Dentin = Note(null, "Stratul de dentină este subțire, așa că o carie ajunge repede la pulpă."),
            Pulp = Note(null, "Camera pulpară este mare raportat la dimensiunea dintelui, cu coarne pulpare proeminente."),
            ClinicalNotes =
            [
                "Este primul afectat de caria de biberon, provocată de băuturile dulci consumate des, mai ales noaptea.",
                "Un traumatism la acest dinte poate afecta smalțul incisivului permanent aflat dedesubt (hipoplazie Turner).",
                "Pierderea lui prematură influențează vorbirea și estetica, dar rareori spațiul de pe arcadă.",
            ],
            FunFact = "Germenii dinților de lapte încep să se formeze încă din a șasea – a opta săptămână de viață intrauterină.",
        },
        new()
        {
            Dentition = Dentition.Primary, Jaw = Jaw.Upper, Position = 2, Kind = ToothKind.LateralIncisor,
            ShortName = "Incisiv lateral temporar",
            Description =
                "Seamănă cu incisivul central temporar, dar este mai mic și mai îngust, cu unghiurile incizale mai rotunjite. " +
                "Coroana are o constricție cervicală marcată, iar fața palatinală prezintă un cingulum și creste marginale discrete. " +
                "Rădăcina este unică, lungă și subțire.",
            Functions =
            [
                "Taie alimentele",
                "Contribuie la vorbire și la estetica zâmbetului copilului",
                "Menține spațiul pentru incisivul lateral permanent",
            ],
            Eruption = "9–13 luni", RootCompletion = "2 ani", Exfoliation = "7–8 ani",
            Dims = new(5.6, 11.4, 5.1, 3.7, 4.0, 3.7),
            Roots = Roots(1, SingleRoot, "1", 1, "O singură rădăcină lungă și subțire, care se resoarbe treptat înaintea căderii dintelui."),
            Cusps = Cusps(0, [], "Nu are cuspizi; marginea incizală este scurtă, cu unghiuri rotunjite."),
            Enamel = Note(ThinEnamel, "Smalț subțire, alb-lăptos, care se uzează relativ ușor."),
            Dentin = Note(null, "Dentina are o grosime redusă, iar tubulii dentinari sunt mai largi decât la dinții permanenți."),
            Pulp = Note(null, "Pulpă voluminoasă, cu un canal larg; resorbția rădăcinii scurtează treptat canalul."),
            ClinicalNotes =
            [
                "Ca și incisivul central temporar, este expus cariei de biberon.",
                "Spațiile dintre incisivii temporari sunt normale și chiar de dorit.",
                "Uneori lipsește sau este unit cu incisivul central (dinți fuzionați).",
            ],
            FunFact = "Între incisivii de lapte apar adesea spații (diasteme fiziologice) — un semn bun, pentru că dinții permanenți sunt mai mari și au nevoie de loc.",
        },
        new()
        {
            Dentition = Dentition.Primary, Jaw = Jaw.Upper, Position = 3, Kind = ToothKind.Canine,
            ShortName = "Canin temporar",
            Description =
                "Coroana este scurtă și lată, cu un cuspid ascuțit la care — spre deosebire de caninul permanent — creasta mezială este mai lungă decât cea distală. " +
                "Constricția cervicală este puternică, iar rădăcina lungă și subțire are peste dublul lungimii coroanei. " +
                "Rămâne pe arcadă mult mai mult decât incisivii temporari.",
            Functions =
            [
                "Sfâșie alimentele",
                "Ghidează mișcările mandibulei la copil",
                "Păstrează spațiul pentru caninul permanent, care erupe târziu",
            ],
            Eruption = "16–22 luni", RootCompletion = "3 ani și 3 luni", Exfoliation = "10–12 ani",
            Dims = new(6.5, 13.5, 7.0, 5.1, 7.0, 5.5),
            Roots = Roots(1, SingleRoot, "1", 1, "Rădăcină unică, lungă și subțire, înclinată distal, cu secțiune triunghiulară rotunjită."),
            Cusps = Cusps(1, ["cuspidul canin"],
                "Un cuspid ascuțit, la care creasta mezială este mai lungă decât cea distală — invers decât la caninul permanent superior."),
            Enamel = Note(ThinEnamel, "Smalț subțire, care se termină brusc la colet; vârful cuspidului se tocește adesea prin uzură."),
            Dentin = Note(null, "Dentina formează o rădăcină subțire, adaptată spațiului lăsat de germenul permanent."),
            Pulp = Note(null, "Camera pulpară are un corn pulpar înalt sub cuspid; canalul este larg și se scurtează pe măsură ce rădăcina se resoarbe."),
            ClinicalNotes =
            [
                "Pierderea lui prematură poate devia linia mediană și reduce spațiul pentru caninul permanent.",
                "Uneori este extras intenționat, ca parte a tratamentului ortodontic, pentru a ghida erupția unui canin permanent deviat spre palat.",
                "Vârful cuspidului poate fi șlefuit ușor dacă împiedică mișcările mandibulei.",
            ],
            FunFact = "Între caninul și incisivul lateral temporar superior există adesea un spațiu numit „spațiul primatelor”.",
        },
        new()
        {
            Dentition = Dentition.Primary, Jaw = Jaw.Upper, Position = 4, Kind = ToothKind.FirstMolar,
            ShortName = "Primul molar temporar",
            Description =
                "Cel mai mic molar de lapte și cel mai diferit de ceilalți: coroana seamănă mai degrabă cu a unui premolar, cu doi cuspizi vestibulari și unul palatinal mare. " +
                "Pe fața vestibulară, lângă colet, are un tubercul cervical proeminent. " +
                "Cele trei rădăcini sunt subțiri și foarte divergente, ca să cuprindă între ele germenul premolarului.",
            Functions =
            [
                "Zdrobește alimentele",
                "Păstrează spațiul pentru primul premolar permanent",
                "Susține ocluzia la copil",
            ],
            Eruption = "13–19 luni", RootCompletion = "2,5 ani", Exfoliation = "9–11 ani",
            Dims = new(5.1, 10.0, 7.3, 5.2, 8.5, 6.9),
            Roots = Roots(3, UpperMolarRoots, "3", 3,
                "Trei rădăcini subțiri și foarte divergente (două vestibulare și una palatinală), care pornesc dintr-un trunchi radicular scurt; între ele se dezvoltă germenul premolarului."),
            Cusps = Cusps(3, ["mezio-vestibular", "disto-vestibular", "palatinal"],
                "De regulă trei cuspizi: doi vestibulari (cel mezial este mai mare) și unul palatinal; uneori apare și un mic cuspid disto-palatinal."),
            Enamel = Note(ThinEnamel, "Smalț subțire; tuberculul cervical vestibular face ca smalțul să se termine printr-o creastă bine conturată la colet."),
            Dentin = Note(null, "Dentina formează o podea a camerei pulpare subțire, foarte aproape de zona dintre rădăcini."),
            Pulp = Note(null,
                "Camera pulpară mare are coarne pulpare înalte, mai ales cel mezio-vestibular, ușor de atins de o carie sau la prepararea cavității."),
            ClinicalNotes =
            [
                "O carie profundă ajunge repede la pulpă, iar tratamentul obișnuit este pulpotomia.",
                "Pierderea prematură permite molarilor din spate să migreze și reduce spațiul pentru premolar; se poate folosi un menținător de spațiu.",
                "O infecție a acestui dinte poate afecta germenul premolarului aflat între rădăcini.",
            ],
            FunFact = "Seamănă mai mult cu un premolar decât cu un molar — și, într-adevăr, va fi înlocuit de primul premolar permanent.",
        },
        new()
        {
            Dentition = Dentition.Primary, Jaw = Jaw.Upper, Position = 5, Kind = ToothKind.SecondMolar,
            ShortName = "Al doilea molar temporar",
            Description =
                "Cel mai mare dinte de lapte de pe arcada superioară, aproape o copie în miniatură a primului molar permanent superior. " +
                "Are patru cuspizi, o creastă oblică și adesea un tubercul Carabelli pe fața palatinală. " +
                "Cele trei rădăcini sunt subțiri și larg divergente, adăpostind germenul celui de-al doilea premolar.",
            Functions =
            [
                "Macină alimentele — principalul dinte masticator al copilului",
                "Ghidează erupția primului molar permanent, care apare chiar în spatele lui",
                "Păstrează spațiul pentru al doilea premolar",
            ],
            Eruption = "25–33 luni", RootCompletion = "3 ani", Exfoliation = "10–12 ani",
            Dims = new(5.7, 11.7, 8.2, 6.4, 10.0, 8.3),
            Roots = Roots(3, UpperMolarRoots, "3", 3,
                "Trei rădăcini lungi față de coroană, subțiri și foarte divergente; rădăcina palatinală este cea mai mare."),
            Cusps = Cusps(4, FourUpperCusps,
                "Patru cuspizi, ca la primul molar permanent superior, cel mezio-palatinal fiind cel mai mare; tuberculul Carabelli este frecvent."),
            Enamel = Note(ThinEnamel, "Smalț subțire, cu fisuri ocluzale care beneficiază de sigilare."),
            Dentin = Note(null, "Dentina are o grosime redusă între fisuri și coarnele pulpare."),
            Pulp = Note(null, "Patru coarne pulpare, cel mezio-vestibular foarte înalt; trei canale, câte unul în fiecare rădăcină."),
            ClinicalNotes =
            [
                "Pierderea lui prematură este una dintre cele mai frecvente cauze de pierdere a spațiului pe arcadă.",
                "Fața lui distală ghidează poziția primului molar permanent (planul terminal), importantă pentru ocluzie.",
                "Cariile de pe fețele dintre molarii temporari sunt frecvente și se văd cel mai bine pe radiografii.",
            ],
            FunFact = "Seamănă izbitor cu primul molar permanent superior, inclusiv prin tuberculul Carabelli.",
        },

        // ---------------------------------------------------------------- lower (quadrants 7, 8)
        new()
        {
            Dentition = Dentition.Primary, Jaw = Jaw.Lower, Position = 1, Kind = ToothKind.CentralIncisor,
            ShortName = "Incisiv central temporar",
            Description =
                "De obicei primul dinte care apare în gura bebelușului. Este mic, simetric și îngust, cu fața vestibulară netedă și marginea incizală dreaptă. " +
                "Rădăcina unică este lungă față de coroană, iar germenul incisivului permanent se dezvoltă lingual de ea.",
            Functions =
            [
                "Taie alimentele",
                "Ajută la formarea primelor sunete",
                "Păstrează spațiul pentru incisivul permanent",
            ],
            Eruption = "6–10 luni", RootCompletion = "1,5 ani", Exfoliation = "6–7 ani",
            Dims = new(5.0, 9.0, 4.2, 3.0, 4.0, 3.5),
            Roots = Roots(1, SingleRoot, "1", 1,
                "O singură rădăcină subțire, de aproape două ori lungimea coroanei; se resoarbe dinspre partea linguală, unde erupe incisivul permanent."),
            Cusps = Cusps(0, [], "Nu are cuspizi; marginea incizală este dreaptă și simetrică."),
            Enamel = Note(ThinEnamel, "Smalțul subțire este protejat de limbă și de salivă, astfel că acest dinte se cariază rar."),
            Dentin = Note(null, "Dentina formează un strat subțire în jurul unei pulpe relativ mari."),
            Pulp = Note(null, "Camera pulpară este mare, cu un singur canal care se scurtează pe măsură ce rădăcina se resoarbe."),
            ClinicalNotes =
            [
                "Este adesea cruțat de caria de biberon, datorită protecției oferite de limbă și de glandele salivare din apropiere.",
                "Incisivii permanenți erup uneori lingual de el, înainte ca dintele de lapte să cadă („dinți pe două rânduri”).",
                "Erupția lui poate fi însoțită de salivație abundentă și iritabilitate.",
            ],
            FunFact = "De obicei este primul dinte care apare în gura bebelușului, în jurul vârstei de 6 luni.",
        },
        new()
        {
            Dentition = Dentition.Primary, Jaw = Jaw.Lower, Position = 2, Kind = ToothKind.LateralIncisor,
            ShortName = "Incisiv lateral temporar",
            Description =
                "Puțin mai mare decât incisivul central temporar inferior, cu unghiul disto-incizal mai rotunjit și marginea incizală ușor înclinată. " +
                "Coroana are o constricție cervicală netă, iar rădăcina este unică, lungă și îngustă.",
            Functions =
            [
                "Taie alimentele",
                "Completează frontul de incisivi al copilului",
                "Păstrează spațiul pentru incisivul lateral permanent",
            ],
            Eruption = "10–16 luni", RootCompletion = "1,5 ani", Exfoliation = "7–8 ani",
            Dims = new(5.2, 10.0, 4.1, 3.0, 4.0, 3.5),
            Roots = Roots(1, SingleRoot, "1", 1, "O singură rădăcină lungă și îngustă, ușor curbată distal în treimea apicală."),
            Cusps = Cusps(0, [], "Nu are cuspizi; marginea incizală coboară ușor spre distal."),
            Enamel = Note(ThinEnamel, "Smalț subțire și alb, cu o creastă cervicală discretă."),
            Dentin = Note(null, "Dentina are pereți subțiri, mai ales pe fețele proximale."),
            Pulp = Note(null, "Un singur canal larg; coarnele pulpare sunt relativ înalte."),
            ClinicalNotes =
            [
                "Ca și incisivul central, se cariază rar, dar poate fi afectat de traumatisme la copiii care învață să meargă.",
                "Incisivul lateral permanent poate erupe lingual de el, înainte de căderea lui.",
                "Dinții fuzionați (doi dinți uniți) apar mai des în zona incisivilor temporari inferiori.",
            ],
            FunFact = "Are o rădăcină de aproape două ori mai lungă decât coroana — un detaliu surprinzător pentru un dinte atât de mic.",
        },
        new()
        {
            Dentition = Dentition.Primary, Jaw = Jaw.Lower, Position = 3, Kind = ToothKind.Canine,
            ShortName = "Canin temporar",
            Description =
                "Mai îngust decât caninul temporar superior, cu o coroană mai înaltă decât lată și un cuspid mai puțin ascuțit. " +
                "Creasta distală a cuspidului este mai lungă decât cea mezială. Rădăcina este lungă, subțire și conică.",
            Functions =
            [
                "Sfâșie alimentele",
                "Ajută la ghidarea mandibulei",
                "Păstrează spațiul pentru caninul permanent",
            ],
            Eruption = "17–23 luni", RootCompletion = "3 ani și 3 luni", Exfoliation = "9–12 ani",
            Dims = new(6.0, 11.5, 5.0, 3.7, 4.8, 4.0),
            Roots = Roots(1, SingleRoot, "1", 1, "O singură rădăcină lungă și conică, de aproape două ori lungimea coroanei."),
            Cusps = Cusps(1, ["cuspidul canin"], "Un singur cuspid, cu creasta distală mai lungă decât cea mezială."),
            Enamel = Note(ThinEnamel, "Smalț subțire, care se tocește la vârful cuspidului odată cu vârsta."),
            Dentin = Note(null, "Dentina formează o rădăcină subțire, alături de germenul caninului permanent."),
            Pulp = Note(null, "Un corn pulpar sub cuspid și un canal larg, care se scurtează prin resorbție."),
            ClinicalNotes =
            [
                "Pierderea lui prematură poate determina migrarea incisivilor și devierea liniei mediane.",
                "Distal de el se află spațiul primatelor de la mandibulă.",
                "Poate rămâne pe arcadă mai mult decât de obicei dacă germenul permanent este deviat.",
            ],
            FunFact = "La mandibulă, spațiul primatelor se găsește chiar în spatele caninului de lapte, între el și primul molar temporar.",
        },
        new()
        {
            Dentition = Dentition.Primary, Jaw = Jaw.Lower, Position = 4, Kind = ToothKind.FirstMolar,
            ShortName = "Primul molar temporar",
            Description =
                "Are o formă unică, ce nu seamănă cu niciun alt dinte. Coroana este alungită mezio-distal, cu o creastă marginală mezială foarte dezvoltată " +
                "și un tubercul cervical proeminent pe fața vestibulară, în zona mezială. Are patru cuspizi, cei meziali fiind mai mari, " +
                "și două rădăcini — mezială și distală — subțiri și divergente.",
            Functions =
            [
                "Zdrobește alimentele",
                "Păstrează spațiul pentru primul premolar inferior",
                "Susține ocluzia laterală la copil",
            ],
            Eruption = "14–18 luni", RootCompletion = "2 ani și 3 luni", Exfoliation = "9–11 ani",
            Dims = new(6.0, 9.8, 7.7, 6.5, 7.0, 5.3),
            Roots = Roots(2, LowerMolarRoots, "3", 3,
                "Două rădăcini subțiri, mezială și distală, foarte divergente; rădăcina mezială are de obicei două canale."),
            Cusps = Cusps(4, FourLowerCusps,
                "Patru cuspizi, cei meziali fiind cei mai mari; creasta marginală mezială este atât de dezvoltată încât poate părea un cuspid suplimentar."),
            Enamel = Note(ThinEnamel, "Smalț subțire, cu un tubercul cervical vestibular proeminent în zona mezială."),
            Dentin = Note(null, "Dentina este subțire sub fosele ocluzale, așa că o carie atinge repede pulpa."),
            Pulp = Note(null, "Camera pulpară are patru coarne, cel mezio-vestibular foarte înalt; trei canale (două meziale și unul distal)."),
            ClinicalNotes =
            [
                "Cariile dintre molarii temporari evoluează rapid din cauza smalțului subțire.",
                "Pulpotomia este tratamentul obișnuit când caria a atins pulpa.",
                "Pierderea lui timpurie se tratează cu un menținător de spațiu.",
            ],
            FunFact = "Are o formă unică, ce nu seamănă cu niciun alt dinte din gură, nici de lapte, nici permanent.",
        },
        new()
        {
            Dentition = Dentition.Primary, Jaw = Jaw.Lower, Position = 5, Kind = ToothKind.SecondMolar,
            ShortName = "Al doilea molar temporar",
            Description =
                "Cel mai mare dinte de lapte, aproape o copie în miniatură a primului molar permanent inferior, care erupe chiar în spatele lui. " +
                "Are cinci cuspizi — trei vestibulari, aproape egali, și doi linguali — și două rădăcini, mezială și distală, lungi, subțiri și foarte divergente, " +
                "între care se dezvoltă germenul celui de-al doilea premolar.",
            Functions =
            [
                "Macină alimentele — principalul dinte masticator al copilului",
                "Ghidează erupția primului molar permanent inferior",
                "Păstrează spațiul pentru al doilea premolar",
            ],
            Eruption = "23–31 luni", RootCompletion = "3 ani", Exfoliation = "10–12 ani",
            Dims = new(5.5, 11.3, 9.9, 7.2, 8.7, 6.4),
            Roots = Roots(2, LowerMolarRoots, "3", 3,
                "Două rădăcini lungi, subțiri și larg divergente; cea mezială are de obicei două canale, cea distală unul."),
            Cusps = Cusps(5, FiveLowerCusps,
                "Cinci cuspizi, ca la primul molar permanent inferior, dar cei trei cuspizi vestibulari sunt aproape egali ca mărime."),
            Enamel = Note(ThinEnamel, "Smalț subțire, cu fisuri ocluzale adânci, care beneficiază de sigilare."),
            Dentin = Note(null, "Dentina este subțire între fisuri și coarnele pulpare, mai ales în partea mezială."),
            Pulp = Note(null, "Cinci coarne pulpare și trei canale; podeaua camerei pulpare este foarte aproape de zona dintre rădăcini."),
            ClinicalNotes =
            [
                "Dacă germenul celui de-al doilea premolar lipsește, acest dinte poate rămâne pe arcadă până la vârsta adultă.",
                "Fața lui distală ghidează poziția primului molar permanent (planul terminal).",
                "Pierderea prematură duce la migrarea molarului permanent spre înainte și la lipsă de spațiu.",
            ],
            FunFact =
                "Molarii și caninii de lapte ocupă mai mult loc decât caninii și premolarii care îi înlocuiesc; diferența, o mică rezervă de spațiu, se numește „leeway space”.",
        },
    ];
}
