using System.Collections.Frozen;
using DentalAtlas.Api.Models;

namespace DentalAtlas.Api.Data;

/// <summary>The 9 anatomical layers, ordered from the outermost (gingiva) to the innermost (nerves). Colours: docs/SPEC.md §4.3.</summary>
public static class LayerCatalog
{
    public static IReadOnlyList<ToothLayer> All { get; } =
    [
        new(LayerKey.Gingiva, "Gingie", "Gingiva", LayerCategory.Support, "#e7848f", 1,
            ShortDescription: "Mucoasa roz care învelește osul alveolar și înconjoară coletul dinților.",
            Description:
                "Gingia este partea mucoasei bucale care acoperă procesele alveolare și se atașează de coletul dinților. " +
                "Se împarte în gingie liberă, care formează marginea din jurul dintelui și delimitează sulcusul gingival, și gingie atașată, fixată ferm de os. " +
                "Epiteliul ei keratinizat rezistă frecării din timpul masticației. O gingie sănătoasă este roz-pal, fermă și nu sângerează la periaj.",
            Composition: "Epiteliu pavimentos stratificat keratinizat și țesut conjunctiv dens, bogat în fibre de colagen.",
            Thickness: "Sulcus gingival de 0,5–3 mm; gingia atașată are o lățime de 1–9 mm.",
            Functions:
            [
                "Sigilează joncțiunea dintre dinte și os prin atașamentul epitelial",
                "Protejează osul alveolar de bacterii și traumatisme",
                "Rezistă forțelor de frecare din masticație",
            ],
            Facts:
            [
                "Sângerarea la periaj este cel mai frecvent semn al gingivitei, o inflamație reversibilă.",
                "Aspectul fin punctat, „de coajă de portocală”, al gingiei atașate este un semn de sănătate.",
                "Parodontita netratată, stadiul avansat al bolii gingivale, este o cauză majoră de pierdere a dinților la adulți.",
            ]),

        new(LayerKey.Bone, "Os alveolar", "Processus alveolaris", LayerCategory.Support, "#d8c8ad", 2,
            ShortDescription: "Osul maxilarelor în care sunt ancorate rădăcinile dinților.",
            Description:
                "Procesul alveolar este porțiunea maxilarului și a mandibulei care conține alveolele dentare, cavitățile în care stau rădăcinile. " +
                "Peretele alveolei (lamina dura) este un os compact subțire, străbătut de fibrele ligamentului parodontal, iar între alveole se află os spongios, cu trabecule. " +
                "Osul alveolar există doar cât timp există dinți: după o extracție se resoarbe treptat. " +
                "Remodelarea lui continuă face posibilă deplasarea dinților în tratamentul ortodontic.",
            Composition: "Aproximativ 60% minerale (hidroxiapatită), 25% matrice organică (în principal colagen de tip I) și 15% apă.",
            Thickness: "Lamina dura are 0,1–0,4 mm; procesul alveolar se întinde pe toată lungimea rădăcinilor.",
            Functions:
            [
                "Ancorează rădăcinile prin intermediul ligamentului parodontal",
                "Distribuie și absoarbe forțele masticatorii",
                "Adăpostește vasele și nervii care intră în dinți",
                "Se remodelează după forțele care acționează asupra lui (de exemplu, în ortodonție)",
            ],
            Facts:
            [
                "Pe radiografii, lamina dura apare ca o linie albă continuă în jurul rădăcinii.",
                "După pierderea unui dinte, creasta alveolară își poate pierde până la jumătate din lățime în primul an.",
                "Implanturile dentare se bazează pe osteointegrare: osul crește direct pe suprafața titanului.",
            ]),

        new(LayerKey.Pdl, "Ligament parodontal", "Ligamentum periodontale", LayerCategory.Support, "#f4a7b9", 3,
            ShortDescription: "Țesutul fibros care leagă rădăcina de os și amortizează forțele.",
            Description:
                "Ligamentul parodontal (desmodonțiul) este un strat subțire de țesut conjunctiv care ocupă spațiul dintre cementul rădăcinii și osul alveolar. " +
                "Fibrele sale de colagen se inseră la un capăt în cement și la celălalt în os (fibrele Sharpey), suspendând practic dintele în alveolă. " +
                "Funcționează ca un amortizor și conține receptori care ne permit să simțim cât de tare mușcăm. " +
                "Datorită lui, dinții au o mobilitate fiziologică foarte mică.",
            Composition: "Fibre de colagen (în principal de tip I și III), fibroblaste, celule de apărare, vase de sânge, terminații nervoase și substanță fundamentală.",
            Thickness: "0,15–0,38 mm, cel mai subțire în treimea mijlocie a rădăcinii.",
            Functions:
            [
                "Fixează dintele în alveolă",
                "Amortizează și distribuie forțele de masticație",
                "Oferă propriocepție — simțul presiunii la mușcare",
                "Hrănește cementul și participă la remodelarea osului",
            ],
            Facts:
            [
                "Aparatele ortodontice funcționează prin acest ligament: presiunea declanșează resorbția osului pe o parte și formarea lui pe cealaltă.",
                "Un dinte sănătos se mișcă fiziologic cu 0,1–0,2 mm datorită ligamentului parodontal.",
                "Pe radiografie, spațiul ligamentului apare ca o linie întunecată subțire între rădăcină și lamina dura.",
            ]),

        new(LayerKey.Cementum, "Cement", "Cementum", LayerCategory.Hard, "#cfae72", 4,
            ShortDescription: "Țesutul mineralizat care acoperă rădăcina dintelui.",
            Description:
                "Cementul este un țesut dur, asemănător osului, care învelește dentina rădăcinii de la joncțiunea smalț–cement până la apex. " +
                "În el se ancorează fibrele ligamentului parodontal, care leagă dintele de os. " +
                "În treimea cervicală este acelular, iar spre apex devine celular, conținând cementocite. " +
                "Spre deosebire de os, nu are vase de sânge și se remodelează foarte puțin, dar se depune toată viața, compensând uzura.",
            Composition: "Aproximativ 45–50% minerale (hidroxiapatită); restul este matrice organică, în principal colagen, și apă.",
            Thickness: "20–50 µm la colet, până la 150–200 µm (sau mai mult) la apex.",
            Functions:
            [
                "Ancorează fibrele ligamentului parodontal",
                "Protejează dentina rădăcinii",
                "Compensează uzura ocluzală prin depunere continuă la apex",
                "Repară mici resorbții ale rădăcinii",
            ],
            Facts:
            [
                "La joncțiunea smalț–cement, cementul acoperă puțin smalțul în aproximativ 60% din cazuri, îl întâlnește cap la cap în 30% și lasă dentina expusă în 10%.",
                "Depunerea excesivă de cement (hipercementoza) îngroașă apexul și poate complica extracția.",
                "Cementul este mai moale decât dentina, de aceea se uzează ușor la un periaj agresiv.",
            ]),

        new(LayerKey.Enamel, "Smalț", "Enamelum", LayerCategory.Hard, "#f4f0e6", 5,
            ShortDescription: "Învelișul exterior al coroanei — cel mai dur țesut din corpul uman.",
            Description:
                "Smalțul acoperă coroana dintelui și este cel mai mineralizat și mai dur țesut din organism. " +
                "Este format din milioane de prisme de hidroxiapatită, orientate aproximativ perpendicular pe suprafață, care îi dau rezistență la uzură. " +
                "Nu conține celule, vase sau nervi, așa că nu doare și nu se poate regenera după ce a fost distrus. " +
                "Se poate însă remineraliza superficial, cu ajutorul salivei și al fluorului.",
            Composition: "~96% minerale (cristale de hidroxiapatită), ~3% apă și ~1% matrice organică (amelogenine, enameline).",
            Thickness: "Până la 2–2,5 mm pe cuspizi și pe marginea incizală, subțiindu-se până la zero la colet; ~1 mm la dinții temporari.",
            Functions:
            [
                "Protejează dentina și pulpa de forțe, temperaturi și acizi",
                "Rezistă uzurii din masticație",
                "Dă dinților aspectul lucios și translucid",
            ],
            Facts:
            [
                "Culoarea dinților vine în mare parte din dentina gălbuie, care se vede prin smalțul translucid.",
                "Fluorul transformă hidroxiapatita în fluorapatită, mai rezistentă la acizii produși de bacterii.",
                "Smalțul este format de ameloblaste, celule care dispar după erupția dintelui — de aceea nu se poate reface.",
            ]),

        new(LayerKey.Dentin, "Dentină", "Dentinum", LayerCategory.Hard, "#e9c98b", 6,
            ShortDescription: "Țesutul gălbui care formează grosul dintelui, sub smalț și cement.",
            Description:
                "Dentina formează cea mai mare parte a dintelui și înconjoară pulpa, fiind acoperită de smalț în coroană și de cement în rădăcină. " +
                "Este străbătută de milioane de tubuli dentinari, canale microscopice care pornesc de la pulpă și conțin prelungirile odontoblastelor și lichid. " +
                "Când dentina este expusă, mișcarea acestui lichid stimulează nervii și produce sensibilitate (teoria hidrodinamică). " +
                "Spre deosebire de smalț, dentina se formează toată viața: dentina secundară și cea reparatorie îngustează treptat camera pulpară.",
            Composition: "~70% minerale (hidroxiapatită), ~20% matrice organică (în principal colagen de tip I) și ~10% apă.",
            Thickness: "De obicei 2–3,5 mm; crește cu vârsta prin depunerea de dentină secundară.",
            Functions:
            [
                "Susține smalțul și, fiind mai elastică, îl ferește de fisuri",
                "Protejează pulpa",
                "Transmite stimulii spre nervii pulpei",
                "Se repară parțial prin dentină reparatorie, ca răspuns la carii sau uzură",
            ],
            Facts:
            [
                "Un milimetru pătrat de dentină conține între aproximativ 20.000 și 45.000 de tubuli.",
                "Dentina este mai moale decât smalțul, de aceea o carie se extinde rapid după ce trece de smalț.",
                "Fildeșul colților de elefant este, de fapt, dentină.",
            ]),

        new(LayerKey.Pulp, "Pulpă dentară", "Pulpa dentis", LayerCategory.Soft, "#ef6f7f", 7,
            ShortDescription: "Țesutul moale și viu din centrul dintelui, cu vase și nervi.",
            Description:
                "Pulpa ocupă camera pulpară din coroană și canalele din rădăcini și comunică cu restul organismului prin foramenul apical. " +
                "Este un țesut conjunctiv lax care conține odontoblaste la periferie, fibroblaste, celule de apărare, vase de sânge și nervi. " +
                "Ea formează dentina, hrănește dintele și îl face sensibil. " +
                "Inflamația ei (pulpita) produce durerile de dinți intense; când nu se mai poate vindeca, se recurge la tratamentul de canal.",
            Composition: "Țesut conjunctiv lax: odontoblaste, fibroblaste, celule stem, celule imunitare, fibre de colagen, vase de sânge și fibre nervoase; ~75% apă.",
            Thickness: "Camera pulpară are câțiva milimetri; canalele se îngustează spre apex până la aproximativ 0,3 mm.",
            Functions:
            [
                "Formativă — produce dentină toată viața",
                "Nutritivă — hrănește dentina prin vasele sale",
                "Senzitivă — transmite durerea",
                "Defensivă — reacționează la carii prin inflamație și dentină reparatorie",
            ],
            Facts:
            [
                "Pulpa dinților de lapte conține celule stem care pot fi recoltate după ce dintele cade.",
                "Coarnele pulpare se află sub cuspizi; la dinții tineri sunt înalte, de aceea o carie ajunge mai repede la pulpă.",
                "Pulpa este închisă între pereți rigizi de dentină, așa că inflamația crește presiunea și produce o durere pulsatilă intensă.",
            ]),

        new(LayerKey.Vessels, "Vase de sânge", "Vasa sanguinea pulpae", LayerCategory.Soft, "#e5484d", 8,
            ShortDescription: "Arteriole și venule care hrănesc pulpa, intrând prin apex.",
            Description:
                "Vasele pulpei provin din ramurile arterei maxilare: arterele alveolare superioare pentru dinții de sus și artera alveolară inferioară pentru cei de jos. " +
                "Arteriolele intră prin foramenul apical, urcă prin canalul radicular și formează în camera pulpară o rețea capilară densă, mai ales sub stratul de odontoblaste. " +
                "Sângele se întoarce prin venule cu pereți subțiri, care ies tot prin apex. " +
                "Raportată la volumul ei, pulpa are una dintre cele mai bogate circulații din organism.",
            Composition: "Arteriole, capilare (inclusiv fenestrate), venule și vase limfatice, cu pereți subțiri, adaptați spațiului închis al pulpei.",
            Thickness: "Arteriole de aproximativ 50–100 µm la intrarea în canal; capilare de 4–8 µm.",
            Functions:
            [
                "Aduc oxigen și nutrienți odontoblastelor și celorlalte celule",
                "Îndepărtează produșii de metabolism",
                "Transportă celulele de apărare în inflamație",
                "Mențin presiunea lichidului din pulpă",
            ],
            Facts:
            [
                "Testele moderne de vitalitate (pulsoximetria, laser-Doppler) verifică fluxul de sânge, nu nervii.",
                "Un traumatism poate rupe vasele de la apex, iar dintele se poate închide la culoare în lunile următoare.",
                "Dinții tineri, cu foramenul apical larg, au o circulație mai bogată și se vindecă mai bine după traumatisme.",
            ]),

        new(LayerKey.Nerves, "Nervi", "Nervi dentales", LayerCategory.Soft, "#ffd54a", 9,
            ShortDescription: "Fibre nervoase din nervul trigemen, care fac dintele sensibil.",
            Description:
                "Dinții sunt inervați de ramuri ale nervului trigemen (perechea a V-a de nervi cranieni): nervii alveolari superiori, din nervul maxilar (V2), " +
                "pentru dinții de sus și nervul alveolar inferior, din nervul mandibular (V3), pentru cei de jos. " +
                "Fibrele intră prin foramenul apical împreună cu vasele, urcă prin canal și se ramifică în camera pulpară, formând sub odontoblaste plexul lui Raschkow. " +
                "Fibrele A-delta transmit durerea ascuțită, bine localizată, iar fibrele C durerea surdă și difuză, specifică pulpitei.",
            Composition: "Fibre mielinizate A-delta (și puține A-beta), fibre nemielinizate C și fibre simpatice care controlează vasele.",
            Thickness: "Fibre A-delta de 1–5 µm și fibre C sub 1,5 µm, grupate în mănunchiuri care intră prin apex.",
            Functions:
            [
                "Semnalează durerea — un sistem de alarmă la carii, fisuri sau traumatisme",
                "Reglează fluxul de sânge din pulpă (fibrele simpatice)",
                "Participă la reacția inflamatorie de apărare",
            ],
            Facts:
            [
                "Orice stimul ajuns la pulpă — cald, rece sau presiune — este perceput ca durere.",
                "Anestezia dinților de jos blochează de obicei nervul alveolar inferior, de aceea amorțesc și jumătate din buză și bărbia.",
                "Durerea unui dinte de sus poate fi simțită la un dinte de jos (durere referită), pentru că ambele ramuri provin din același nerv trigemen.",
                "Plexul lui Raschkow se dezvoltă complet abia după ce rădăcina dintelui s-a format.",
            ]),
    ];

    private static readonly FrozenDictionary<string, ToothLayer> ByKey =
        All.ToFrozenDictionary(l => KeyString(l.Key), StringComparer.OrdinalIgnoreCase);

    /// <summary>Finds a layer by its JSON key ("enamel", "pdl"…), case-insensitively.</summary>
    public static ToothLayer? Find(string key) => ByKey.GetValueOrDefault(key);

    /// <summary>The JSON (kebab-case) name of a layer key.</summary>
    public static string KeyString(LayerKey key) => System.Text.Json.JsonNamingPolicy.KebabCaseLower.ConvertName(key.ToString());
}
