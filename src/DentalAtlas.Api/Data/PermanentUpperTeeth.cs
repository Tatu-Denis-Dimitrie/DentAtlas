using DentalAtlas.Api.Models;
using static DentalAtlas.Api.Data.T;

namespace DentalAtlas.Api.Data;

/// <summary>Permanent maxillary teeth (FDI quadrants 1 and 2). Measurements: Wheeler-style averages.</summary>
internal static class PermanentUpperTeeth
{
    private static readonly string[] UpperMolarCusps = ["mezio-vestibular", "disto-vestibular", "mezio-palatinal", "disto-palatinal"];

    public static readonly ToothTemplate[] Templates =
    [
        new()
        {
            Dentition = Dentition.Permanent, Jaw = Jaw.Upper, Position = 1, Kind = ToothKind.CentralIncisor,
            ShortName = "Incisiv central",
            Description =
                "Cel mai lat dinte din zona frontală și cel mai vizibil în zâmbet. Coroana are formă de lopată, cu fața vestibulară ușor convexă, " +
                "o margine incizală dreaptă și, pe fața palatinală, o fosă delimitată de creste marginale și de un cingulum bine conturat. " +
                "Rădăcina este unică, conică și dreaptă.",
            Functions =
            [
                "Taie și secționează alimentele",
                "Susține buza superioară și conturul feței",
                "Participă la pronunția sunetelor (f, v, s, ș)",
                "Are un rol esențial în estetica zâmbetului",
            ],
            Eruption = "7–8 ani", RootCompletion = "10 ani",
            Dims = new(10.5, 13.0, 8.5, 7.0, 7.0, 6.0),
            Roots = Roots(1, SingleRoot, "1", 1,
                "O singură rădăcină conică, de aproximativ 13 mm, cu vârful ușor înclinat distal. Are un singur canal larg, ușor de tratat endodontic."),
            Cusps = Cusps(0, [],
                "Nu are cuspizi: marginea incizală dreaptă funcționează ca o lamă. La dinții abia erupți se văd trei mici proeminențe (mameloni), care se tocesc în câțiva ani."),
            Enamel = Note("≈ 1 mm vestibular, mai gros spre marginea incizală",
                "Smalțul este cel mai gros spre marginea incizală și se subțiază treptat spre colet; translucența lui dă marginii incizale o nuanță ușor albăstruie."),
            Dentin = Note(null,
                "Dentina dă culoarea de bază a dintelui, vizibilă prin smalțul translucid, și formează aproape toată lungimea rădăcinii."),
            Pulp = Note(null,
                "Camera pulpară urmează forma coroanei, cu trei coarne pulpare mici sub mameloni la dinții tineri, și se continuă cu un singur canal larg, care se îngustează spre apex."),
            ClinicalNotes =
            [
                "Este dintele cel mai expus traumatismelor, mai ales la copiii și adolescenții cu incisivii proeminenți.",
                "Spațiul dintre cei doi incisivi centrali (diastema) poate fi cauzat de un fren labial inserat prea jos.",
                "Fațetele și coroanele de pe acest dinte cer o atenție deosebită la culoare și formă, fiind chiar în centrul zâmbetului.",
            ],
            FunFact = "Raportul dintre lățimea și lungimea coroanei (în jur de 75–80%) este una dintre regulile după care stomatologii proiectează un zâmbet armonios.",
        },
        new()
        {
            Dentition = Dentition.Permanent, Jaw = Jaw.Upper, Position = 2, Kind = ToothKind.LateralIncisor,
            ShortName = "Incisiv lateral",
            Description =
                "Seamănă cu incisivul central, dar este mai mic și mai îngust, cu unghiurile incizale mai rotunjite, mai ales cel distal. " +
                "Fosa palatinală este adesea mai adâncă, iar la limita dintre cingulum și fosă poate exista o mică gropiță (foramen caecum). " +
                "Este dintele frontal cu cea mai mare variabilitate de formă.",
            Functions =
            [
                "Taie alimentele, împreună cu incisivii centrali",
                "Face trecerea estetică dintre incisivul central și canin",
                "Susține buza superioară și participă la vorbire",
            ],
            Eruption = "8–9 ani", RootCompletion = "11 ani",
            Dims = new(9.0, 13.0, 6.5, 5.0, 6.0, 5.0),
            Roots = Roots(1, SingleRoot, "1", 1,
                "Rădăcină unică, relativ subțire și lungă față de coroană (~13 mm), adesea curbată distal în treimea apicală."),
            Cusps = Cusps(0, [],
                "Nu are cuspizi; marginea incizală este mai scurtă decât la incisivul central și se racordează rotunjit la fețele proximale."),
            Enamel = Note("≈ 1 mm vestibular",
                "Smalțul este mai subțire decât la incisivul central; în foramen caecum și în fosa palatinală adâncă poate lipsi aproape complet, ceea ce favorizează cariile."),
            Dentin = Note(null,
                "La formele cu invaginație (dens in dente), dentina și smalțul se pliază spre interiorul dintelui, creând un spațiu greu de curățat."),
            Pulp = Note(null,
                "Camera pulpară este mică, cu două coarne pulpare discrete; canalul unic se curbează adesea distal spre apex, aspect important la tratamentul de canal."),
            ClinicalNotes =
            [
                "Lipsește din naștere (agenezie) mai des decât majoritatea dinților; spațiul se închide ortodontic sau se reabilitează cu un implant.",
                "Poate avea o formă mică, conică (incisiv lateral conoid), corectată estetic cu fațete sau coroane.",
                "Este dintele la care apare cel mai des dens invaginatus, o anomalie care crește riscul de carie și de necroză a pulpei.",
            ],
            FunFact = "După măselele de minte, incisivii laterali superiori și premolarii doi inferiori sunt dinții care lipsesc cel mai frecvent din naștere.",
        },
        new()
        {
            Dentition = Dentition.Permanent, Jaw = Jaw.Upper, Position = 3, Kind = ToothKind.Canine,
            ShortName = "Canin", PopularName = "Colț",
            Description =
                "Cel mai lung dinte din gură și „pilonul” arcadei, așezat chiar la colțul acesteia. Coroana are un singur cuspid ascuțit, " +
                "cu creasta mezială mai scurtă decât cea distală, o creastă vestibulară verticală și un cingulum palatinal voluminos. " +
                "Rădăcina foarte lungă și puternică îl ancorează solid în os.",
            Functions =
            [
                "Sfâșie și străpunge alimentele",
                "Ghidează mandibula în mișcările laterale (ghidaj canin), protejând dinții posteriori",
                "Susține colțul buzei și conturul feței",
            ],
            Eruption = "11–12 ani", RootCompletion = "13–15 ani",
            Dims = new(10.0, 17.0, 7.5, 5.5, 8.0, 7.0),
            Roots = Roots(1, SingleRoot, "1", 1,
                "Cea mai lungă rădăcină din cavitatea bucală (~17 mm), turtită mezio-distal și lată vestibulo-oral, cu șanțuri longitudinale pe fețele proximale care îi măresc ancorarea."),
            Cusps = Cusps(1, ["cuspidul canin"],
                "Un singur cuspid ascuțit; creasta mezială este mai scurtă și mai abruptă decât cea distală, detaliu după care se recunoaște partea (dreapta sau stânga)."),
            Enamel = Note("până la ≈ 2,5 mm la vârful cuspidului",
                "Smalțul este gros la vârful cuspidului, care suportă forțe mari în mișcările laterale; cu vârsta, vârful se tocește prin uzură."),
            Dentin = Note(null,
                "Dentina formează o rădăcină masivă, cu pereți groși, foarte rezistentă la fractură."),
            Pulp = Note(null,
                "Camera pulpară are un singur corn pulpar ascuțit, sub vârful cuspidului; canalul este lung, larg vestibulo-oral și îngust mezio-distal."),
            ClinicalNotes =
            [
                "După măselele de minte, este dintele care rămâne cel mai des inclus în os, de obicei spre palat, și poate necesita tratament chirurgical și ortodontic.",
                "Datorită rădăcinii lungi, este adesea ultimul dinte pierdut și un stâlp valoros pentru punți și proteze.",
                "Pierderea ghidajului canin, prin uzură sau malpoziție, suprasolicită premolarii și molarii.",
            ],
            FunFact = "Are cea mai lungă rădăcină din gură — în medie cam 17 mm, aproape de două ori lungimea coroanei sale.",
        },
        new()
        {
            Dentition = Dentition.Permanent, Jaw = Jaw.Upper, Position = 4, Kind = ToothKind.FirstPremolar,
            ShortName = "Primul premolar",
            Description =
                "Primul dinte posterior al arcadei superioare, cu o coroană care, privită ocluzal, are formă hexagonală. " +
                "Are doi cuspizi, vestibular și palatinal, separați de un șanț central; cel vestibular este mai înalt și mai ascuțit. " +
                "Pe fața mezială a coroanei și a rădăcinii există o concavitate caracteristică, iar de obicei are două rădăcini.",
            Functions =
            [
                "Sfâșie și începe zdrobirea alimentelor",
                "Face trecerea dintre canin și molari în masticație",
                "Susține colțul gurii și estetica zâmbetului lateral",
            ],
            Eruption = "10–11 ani", RootCompletion = "12–13 ani",
            Dims = new(8.5, 14.0, 7.0, 5.0, 9.0, 8.0),
            Roots = Roots(2, ["vestibulară", "palatinală"], "2", 2,
                "De regulă are două rădăcini, vestibulară și palatinală, care se despart în jumătatea apicală; mai rar, o singură rădăcină cu două canale sau chiar trei rădăcini."),
            Cusps = Cusps(2, ["vestibular", "palatinal"],
                "Doi cuspizi: cel vestibular este mai înalt și mai lat, cel palatinal mai mic, cu vârful deplasat ușor mezial."),
            Enamel = Note("≈ 1,5–2 mm pe cuspizi",
                "Smalțul acoperă doi cuspizi bine conturați; în șanțul central și în fosetele mezială și distală se pliază adânc, favorizând retenția plăcii."),
            Dentin = Note(null,
                "Concavitatea mezială a rădăcinii face ca peretele de dentină să fie mai subțire în acea zonă — important la prepararea canalelor."),
            Pulp = Note(null,
                "Camera pulpară este îngustă mezio-distal și înaltă, cu două coarne pulpare (cel vestibular mai înalt), din care pornesc de obicei două canale."),
            ClinicalNotes =
            [
                "La tratamentul de canal trebuie găsite ambele canale, vestibular și palatinal, prezente la marea majoritate a acestor dinți.",
                "Este dintele extras cel mai des în tratamentele ortodontice, pentru a crea spațiu.",
                "Rădăcinile subțiri ale unui dinte tratat endodontic se pot fisura vertical dacă dintele nu este protejat cu o restaurare potrivită.",
            ],
            FunFact = "Este de obicei singurul premolar cu două rădăcini — o trăsătură după care se recunoaște ușor pe radiografie.",
        },
        new()
        {
            Dentition = Dentition.Permanent, Jaw = Jaw.Upper, Position = 5, Kind = ToothKind.SecondPremolar,
            ShortName = "Al doilea premolar",
            Description =
                "Seamănă cu primul premolar superior, dar are o coroană mai rotunjită și mai simetrică, cu cei doi cuspizi aproape egali ca înălțime. " +
                "Șanțul central este mai scurt, iar fața ocluzală prezintă adesea șanțuri suplimentare. " +
                "Are de obicei o singură rădăcină, aplatizată mezio-distal.",
            Functions =
            [
                "Zdrobește și mărunțește alimentele",
                "Susține ocluzia în zona laterală",
                "Ajută la menținerea dimensiunii verticale a feței, alături de molari",
            ],
            Eruption = "10–12 ani", RootCompletion = "12–14 ani",
            Dims = new(8.5, 14.0, 7.0, 5.0, 9.0, 8.0),
            Roots = Roots(1, SingleRoot, "1–2", 1,
                "O singură rădăcină, turtită mezio-distal, cu unul sau două canale care se pot uni spre apex; vârful ei se află adesea aproape de sinusul maxilar."),
            Cusps = Cusps(2, ["vestibular", "palatinal"],
                "Doi cuspizi de înălțimi aproape egale; cel vestibular este mai puțin ascuțit decât la primul premolar."),
            Enamel = Note("≈ 1,5–2 mm pe cuspizi",
                "Smalț uniform pe cuspizii aproape egali; fosetele ocluzale, cu numeroase șanțuri secundare, sunt zone cu risc de carie."),
            Dentin = Note(null,
                "Dentina rădăcinii unice are în secțiune o formă ovală, alungită vestibulo-oral."),
            Pulp = Note(null,
                "Camera pulpară are două coarne aproape egale; canalul, lat vestibulo-oral, se poate împărți în două la aproximativ jumătate dintre dinți."),
            ClinicalNotes =
            [
                "La tratamentul de canal se caută atent un al doilea canal, prezent la mulți dintre acești dinți.",
                "Apexul este adesea foarte aproape de sinusul maxilar, așa că o infecție dentară poate iradia spre sinus.",
                "Lipsa din naștere este mai rară decât la al doilea premolar inferior, dar posibilă.",
            ],
            FunFact = "Cei doi cuspizi ai săi au înălțimi aproape egale, spre deosebire de primul premolar superior, al cărui cuspid vestibular este clar mai înalt.",
        },
        new()
        {
            Dentition = Dentition.Permanent, Jaw = Jaw.Upper, Position = 6, Kind = ToothKind.FirstMolar,
            ShortName = "Primul molar", PopularName = "Molarul de 6 ani",
            Description =
                "Cel mai mare dinte al arcadei superioare și elementul-cheie al ocluziei. Coroana are formă romboidală, cu patru cuspizi principali — " +
                "cel mezio-palatinal fiind cel mai mare —, o creastă oblică și, adesea, un tubercul suplimentar pe fața palatinală (tuberculul Carabelli). " +
                "Are trei rădăcini divergente: două vestibulare și una palatinală, cea mai lungă.",
            Functions =
            [
                "Macină și triturează alimentele",
                "Stabilește relația dintre arcade — „cheia ocluziei”, după Angle",
                "Susține dimensiunea verticală a feței",
            ],
            Eruption = "6–7 ani", RootCompletion = "9–10 ani",
            Dims = new(7.5, 13.0, 10.0, 8.0, 11.0, 10.0),
            Roots = Roots(3, UpperMolarRoots, "3–4", 4,
                "Trei rădăcini pornesc dintr-un trunchi radicular de ~4 mm: mezio-vestibulară (lată, adesea cu două canale), disto-vestibulară (mai scurtă și dreaptă) " +
                "și palatinală (cea mai lungă, divergentă, orientată spre palat)."),
            Cusps = Cusps(4, UpperMolarCusps,
                "Patru cuspizi principali, cel mezio-palatinal fiind cel mai mare; creasta oblică îl unește cu cuspidul disto-vestibular. " +
                "Pe fața palatinală poate exista tuberculul Carabelli, un mic cuspid suplimentar."),
            Enamel = Note("≈ 2–2,5 mm pe cuspizi",
                "Smalțul este cel mai gros pe cuspizii palatinali, care preiau cele mai mari forțe; fisurile ocluzale adânci sunt locul preferat al cariilor la copii."),
            Dentin = Note(null,
                "Dentina formează un trunchi radicular masiv, din care se despart cele trei rădăcini; orificiile canalelor sunt dispuse în triunghi pe podeaua camerei pulpare."),
            Pulp = Note(null,
                "Camera pulpară, largă, are patru coarne pulpare (cel mezio-vestibular este cel mai înalt); din ea pornesc trei sau patru canale, frecvent cu un al doilea canal mezio-vestibular (MV2)."),
            Cementum = Note("până la ≈ 0,2 mm spre apexuri",
                "Cementul acoperă trunchiul radicular și cele trei rădăcini; zona de trifurcație devine greu de curățat când gingia se retrage."),
            ClinicalNotes =
            [
                "Rădăcina mezio-vestibulară are foarte des un al doilea canal (MV2), ușor de omis la tratamentul de canal.",
                "Rădăcinile sunt aproape de sinusul maxilar, iar extracția poate produce o comunicare între gură și sinus.",
                "Erupe în spatele dinților de lapte, fără să înlocuiască vreunul, așa că este adesea confundat cu un dinte temporar și neglijat.",
                "Sigilarea fisurilor imediat după erupție reduce mult riscul de carie.",
            ],
            FunFact = "Tuberculul Carabelli poartă numele lui Georg Carabelli, stomatologul curții imperiale de la Viena, care l-a descris în secolul al XIX-lea.",
        },
        new()
        {
            Dentition = Dentition.Permanent, Jaw = Jaw.Upper, Position = 7, Kind = ToothKind.SecondMolar,
            ShortName = "Al doilea molar", PopularName = "Molarul de 12 ani",
            Description =
                "Mai mic decât primul molar superior; cuspidul disto-palatinal este redus sau chiar absent, ceea ce face coroana să pară mai triunghiulară. " +
                "Creasta oblică este mai puțin marcată, iar tuberculul Carabelli lipsește de regulă. " +
                "Cele trei rădăcini sunt mai apropiate între ele și înclinate distal, uneori parțial fuzionate.",
            Functions =
            [
                "Macină alimentele, completând acțiunea primului molar",
                "Susține ocluzia în zona posterioară",
                "Preia forțele masticatorii mari din spatele arcadei",
            ],
            Eruption = "12–13 ani", RootCompletion = "14–16 ani",
            Dims = new(7.0, 12.0, 9.0, 7.0, 11.0, 10.0),
            Roots = Roots(3, UpperMolarRoots, "3–4", 3,
                "Trei rădăcini mai apropiate și mai paralele decât la primul molar, înclinate distal; rădăcinile vestibulare pot fuziona parțial."),
            Cusps = Cusps(4, UpperMolarCusps,
                "Patru cuspizi, dar cel disto-palatinal este mic sau poate lipsi; creasta oblică este mai puțin pronunțată decât la primul molar."),
            Enamel = Note("≈ 2 mm pe cuspizi",
                "Smalțul ocluzal are fisuri adânci, ușor de colonizat de placă, mai ales că dintele este greu accesibil periajului."),
            Dentin = Note(null,
                "Trunchiul radicular este mai lung decât la primul molar, iar locul unde se despart rădăcinile se află mai departe de colet."),
            Pulp = Note(null,
                "Camera pulpară seamănă cu cea a primului molar, dar este mai mică; de obicei are trei canale, uneori și un MV2."),
            ClinicalNotes =
            [
                "Fiind greu de periat, este predispus la carii ocluzale și pe fața distală.",
                "Ca și primul molar, poate avea un al doilea canal mezio-vestibular.",
                "Rădăcinile sunt adesea foarte aproape de podeaua sinusului maxilar.",
            ],
            FunFact = "În dreptul lui, pe mucoasa obrazului, se deschide canalul glandei parotide (canalul lui Stenon), vizibil ca o mică papilă.",
        },
        new()
        {
            Dentition = Dentition.Permanent, Jaw = Jaw.Upper, Position = 8, Kind = ToothKind.ThirdMolar,
            ShortName = "Al treilea molar", PopularName = "Măseaua de minte",
            Description =
                "Ultimul dinte al arcadei superioare și cel mai variabil ca formă și poziție. Coroana este de obicei mică și triunghiulară, cu trei cuspizi " +
                "și numeroase șanțuri neregulate. Rădăcinile sunt scurte, convergente și adesea fuzionate într-o masă conică. " +
                "Poate să lipsească, să rămână inclus în os sau să erupă înclinat spre obraz.",
            Functions =
            [
                "Completează suprafața de masticație atunci când erupe corect",
                "Poate înlocui un molar pierdut, ca stâlp de punte sau prin autotransplant",
            ],
            Eruption = "17–21 ani", RootCompletion = "18–25 ani",
            Dims = new(6.5, 11.0, 8.5, 6.5, 10.0, 9.5),
            Roots = Roots(3, UpperMolarRoots, "1–4", 3,
                "De obicei trei rădăcini scurte, convergente sau fuzionate într-una singură, curbate distal; anatomia lor este foarte variabilă."),
            Cusps = Cusps(3, ["mezio-vestibular", "disto-vestibular", "palatinal"],
                "De regulă trei cuspizi (doi vestibulari și unul palatinal), cu multe șanțuri secundare; forma poate varia mult de la un om la altul."),
            Enamel = Note("≈ 1,5–2 mm",
                "Smalțul are adesea fisuri numeroase și neregulate, greu de curățat — o cauză frecventă de carie."),
            Dentin = Note(null,
                "Rădăcinile fuzionate formează o masă conică de dentină, străbătută de canale cu formă neregulată."),
            Pulp = Note(null,
                "Camera pulpară și canalele au o anatomie foarte variabilă (de la unul la patru canale), ceea ce face tratamentul de canal dificil."),
            ClinicalNotes =
            [
                "Rămâne adesea inclus sau erupe în poziție vicioasă, înclinat spre obraz.",
                "La extracție pot apărea o comunicare cu sinusul maxilar sau fractura tuberozității maxilare.",
                "Lipsește din naștere la o parte importantă a populației.",
            ],
            FunFact = "Măseaua de minte își trage numele de la vârsta la care apare (17–21 de ani), când se spune că omul a ajuns „la minte”.",
        },
    ];
}
