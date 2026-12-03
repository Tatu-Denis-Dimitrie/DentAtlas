using DentalAtlas.Api.Data;
using DentalAtlas.Api.Models;

namespace DentalAtlas.Tests;

public class CatalogTests
{
    private static IReadOnlyList<Tooth> Teeth => ToothCatalog.All;

    [Fact]
    public void Catalog_has_32_permanent_and_20_primary_teeth()
    {
        Assert.Equal(52, Teeth.Count);
        Assert.Equal(32, Teeth.Count(t => t.Dentition == Dentition.Permanent));
        Assert.Equal(20, Teeth.Count(t => t.Dentition == Dentition.Primary));
    }

    [Fact]
    public void Fdi_numbers_are_unique_and_sorted()
    {
        Assert.Equal(Teeth.Count, Teeth.Select(t => t.Fdi).Distinct().Count());
        Assert.Equal(Teeth.Select(t => t.Fdi).Order(), Teeth.Select(t => t.Fdi));
    }

    [Fact]
    public void Every_tooth_is_consistent_with_its_fdi_number()
    {
        foreach (var t in Teeth)
        {
            Assert.Equal(t.Fdi / 10, t.Quadrant);
            Assert.Equal(t.Fdi % 10, t.Position);
            Assert.Equal(ToothNumbering.DentitionOf(t.Quadrant), t.Dentition);
            Assert.Equal(ToothNumbering.JawOf(t.Quadrant), t.Jaw);
            Assert.Equal(ToothNumbering.SideOf(t.Quadrant), t.Side);
            Assert.InRange(t.Position, 1, t.Dentition == Dentition.Primary ? 5 : 8);
            Assert.Equal(ToothNumbering.Universal(t.Quadrant, t.Position), t.Universal);
            Assert.Equal(ToothNumbering.Palmer(t.Quadrant, t.Position), t.Palmer);
            Assert.Equal(ToothTemplate.TypeOf(t.Kind), t.Type);
        }
    }

    [Fact]
    public void Universal_and_palmer_match_the_spec_formulas_for_every_tooth()
    {
        const string letters = "ABCDEFGHIJKLMNOPQRST";
        foreach (var t in Teeth)
        {
            var p = t.Position;
            var expectedUniversal = t.Quadrant switch
            {
                1 => (9 - p).ToString(),
                2 => (8 + p).ToString(),
                3 => (25 - p).ToString(),
                4 => (24 + p).ToString(),
                5 => letters[5 - p].ToString(),
                6 => letters[4 + p].ToString(),
                7 => letters[15 - p].ToString(),
                _ => letters[14 + p].ToString(),
            };
            Assert.Equal(expectedUniversal, t.Universal);

            var n = t.Dentition == Dentition.Primary ? "ABCDE"[p - 1].ToString() : p.ToString();
            var expectedPalmer = (t.Jaw, t.Side) switch
            {
                (Jaw.Upper, Side.Right) => $"{n}┘",
                (Jaw.Upper, Side.Left) => $"└{n}",
                (Jaw.Lower, Side.Right) => $"{n}┐",
                _ => $"┌{n}",
            };
            Assert.Equal(expectedPalmer, t.Palmer);
        }
    }

    [Fact]
    public void Names_follow_the_spec_format()
    {
        foreach (var t in Teeth)
        {
            var jaw = t.Jaw == Jaw.Upper ? "Upper" : "Lower";
            var side = t.Side == Side.Right ? "right" : "left";
            Assert.Equal($"{jaw} {side} {char.ToLowerInvariant(t.ShortName[0])}{t.ShortName[1..]}", t.Name);
            Assert.Equal(t.Dentition == Dentition.Primary, t.ShortName.StartsWith("Primary "));
        }

        Assert.Equal("Upper right first molar", ToothCatalog.Find(16)!.Name);
        Assert.Equal("Upper right primary central incisor", ToothCatalog.Find(51)!.Name);
        Assert.Equal("Wisdom tooth", ToothCatalog.Find(38)!.PopularName);
    }

    [Fact]
    public void Dimensions_are_positive_and_total_length_is_crown_plus_root()
    {
        foreach (var t in Teeth)
        {
            var d = t.Dimensions;
            Assert.All(new[] { d.CrownHeight, d.RootLength, d.TotalLength, d.Mesiodistal, d.MesiodistalCervical, d.Buccolingual, d.BuccolingualCervical },
                v => Assert.True(v > 0, $"{t.Fdi}: dimension must be positive"));
            Assert.InRange(d.TotalLength, d.CrownHeight + d.RootLength - 0.6, d.CrownHeight + d.RootLength + 0.6);
            Assert.True(d.MesiodistalCervical < d.Mesiodistal, $"{t.Fdi}: cervical MD must be narrower than the contact MD");
            Assert.True(d.BuccolingualCervical <= d.Buccolingual, $"{t.Fdi}: cervical BL must not exceed BL");
        }
    }

    // docs/SPEC.md §4.2 — typical roots and cusps per kind.
    [Theory]
    [InlineData(Dentition.Permanent, Jaw.Upper, ToothKind.CentralIncisor, 1, 0)]
    [InlineData(Dentition.Permanent, Jaw.Upper, ToothKind.LateralIncisor, 1, 0)]
    [InlineData(Dentition.Permanent, Jaw.Upper, ToothKind.Canine, 1, 1)]
    [InlineData(Dentition.Permanent, Jaw.Upper, ToothKind.FirstPremolar, 2, 2)]
    [InlineData(Dentition.Permanent, Jaw.Upper, ToothKind.SecondPremolar, 1, 2)]
    [InlineData(Dentition.Permanent, Jaw.Upper, ToothKind.FirstMolar, 3, 4)]
    [InlineData(Dentition.Permanent, Jaw.Upper, ToothKind.SecondMolar, 3, 4)]
    [InlineData(Dentition.Permanent, Jaw.Upper, ToothKind.ThirdMolar, 3, 3)]
    [InlineData(Dentition.Permanent, Jaw.Lower, ToothKind.CentralIncisor, 1, 0)]
    [InlineData(Dentition.Permanent, Jaw.Lower, ToothKind.LateralIncisor, 1, 0)]
    [InlineData(Dentition.Permanent, Jaw.Lower, ToothKind.Canine, 1, 1)]
    [InlineData(Dentition.Permanent, Jaw.Lower, ToothKind.FirstPremolar, 1, 2)]
    [InlineData(Dentition.Permanent, Jaw.Lower, ToothKind.SecondPremolar, 1, 3)]
    [InlineData(Dentition.Permanent, Jaw.Lower, ToothKind.FirstMolar, 2, 5)]
    [InlineData(Dentition.Permanent, Jaw.Lower, ToothKind.SecondMolar, 2, 4)]
    [InlineData(Dentition.Permanent, Jaw.Lower, ToothKind.ThirdMolar, 2, 4)]
    [InlineData(Dentition.Primary, Jaw.Upper, ToothKind.CentralIncisor, 1, 0)]
    [InlineData(Dentition.Primary, Jaw.Upper, ToothKind.LateralIncisor, 1, 0)]
    [InlineData(Dentition.Primary, Jaw.Upper, ToothKind.Canine, 1, 1)]
    [InlineData(Dentition.Primary, Jaw.Upper, ToothKind.FirstMolar, 3, 3)]
    [InlineData(Dentition.Primary, Jaw.Upper, ToothKind.SecondMolar, 3, 4)]
    [InlineData(Dentition.Primary, Jaw.Lower, ToothKind.CentralIncisor, 1, 0)]
    [InlineData(Dentition.Primary, Jaw.Lower, ToothKind.LateralIncisor, 1, 0)]
    [InlineData(Dentition.Primary, Jaw.Lower, ToothKind.Canine, 1, 1)]
    [InlineData(Dentition.Primary, Jaw.Lower, ToothKind.FirstMolar, 2, 4)]
    [InlineData(Dentition.Primary, Jaw.Lower, ToothKind.SecondMolar, 2, 5)]
    public void Roots_and_cusps_match_the_spec(Dentition dentition, Jaw jaw, ToothKind kind, int roots, int cusps)
    {
        var matching = Teeth.Where(t => t.Dentition == dentition && t.Jaw == jaw && t.Kind == kind).ToList();
        Assert.Equal(2, matching.Count); // right + left
        Assert.All(matching, t =>
        {
            Assert.Equal(roots, t.Roots.Count);
            Assert.Equal(roots, t.Roots.Names.Count);
            Assert.Equal(cusps, t.Cusps.Count);
            Assert.Equal(cusps, t.Cusps.Names.Count);
            Assert.True(t.Roots.TypicalCanals >= 1);
            Assert.False(string.IsNullOrWhiteSpace(t.Roots.Canals));
        });
    }

    [Fact]
    public void Every_tooth_has_complete_content()
    {
        foreach (var t in Teeth)
        {
            Assert.False(string.IsNullOrWhiteSpace(t.Description));
            Assert.InRange(t.Functions.Count, 2, 4);
            Assert.InRange(t.ClinicalNotes.Count, 2, 4);
            Assert.False(string.IsNullOrWhiteSpace(t.FunFact));
            Assert.False(string.IsNullOrWhiteSpace(t.Eruption));
            Assert.False(string.IsNullOrWhiteSpace(t.RootCompletion));
            Assert.Equal(t.Dentition == Dentition.Primary, t.Exfoliation is not null);
            Assert.All(t.Functions.Concat(t.ClinicalNotes), s => Assert.False(string.IsNullOrWhiteSpace(s)));

            var layers = t.LayerNotes.Select(n => n.Layer).ToHashSet();
            Assert.Superset(new HashSet<LayerKey> { LayerKey.Enamel, LayerKey.Dentin, LayerKey.Pulp, LayerKey.Nerves }, layers);
            Assert.Equal(t.LayerNotes.Count, layers.Count);
            Assert.All(t.LayerNotes, n => Assert.False(string.IsNullOrWhiteSpace(n.Note)));
        }
    }

    [Fact]
    public void Layers_match_the_spec_order_and_colors()
    {
        var expected = new (LayerKey Key, string Name, LayerCategory Category, string Color)[]
        {
            (LayerKey.Gingiva, "Gingiva", LayerCategory.Support, "#e7848f"),
            (LayerKey.Bone, "Alveolar bone", LayerCategory.Support, "#d8c8ad"),
            (LayerKey.Pdl, "Periodontal ligament", LayerCategory.Support, "#f4a7b9"),
            (LayerKey.Cementum, "Cementum", LayerCategory.Hard, "#cfae72"),
            (LayerKey.Enamel, "Enamel", LayerCategory.Hard, "#f4f0e6"),
            (LayerKey.Dentin, "Dentin", LayerCategory.Hard, "#e9c98b"),
            (LayerKey.Pulp, "Dental pulp", LayerCategory.Soft, "#ef6f7f"),
            (LayerKey.Vessels, "Blood vessels", LayerCategory.Soft, "#e5484d"),
            (LayerKey.Nerves, "Nerves", LayerCategory.Soft, "#ffd54a"),
        };

        var layers = LayerCatalog.All;
        Assert.Equal(expected.Length, layers.Count);
        for (var i = 0; i < expected.Length; i++)
        {
            Assert.Equal(i + 1, layers[i].Order);
            Assert.Equal(expected[i].Key, layers[i].Key);
            Assert.Equal(expected[i].Name, layers[i].Name);
            Assert.Equal(expected[i].Category, layers[i].Category);
            Assert.Equal(expected[i].Color, layers[i].Color);
            Assert.InRange(layers[i].Functions.Count, 3, 4);
            Assert.InRange(layers[i].Facts.Count, 2, 4);
            Assert.False(string.IsNullOrWhiteSpace(layers[i].Description));
            Assert.False(string.IsNullOrWhiteSpace(layers[i].ScientificName));
        }

        Assert.Same(layers[2], LayerCatalog.Find("pdl"));
        Assert.Same(layers[4], LayerCatalog.Find("ENAMEL"));
        Assert.Null(LayerCatalog.Find("crown"));
    }

    [Fact]
    public void Overview_has_the_expected_counts()
    {
        var o = OverviewCatalog.Overview;
        Assert.Equal("DentAtlas", o.Title);
        Assert.Equal(4, o.Stats.Count);
        Assert.InRange(o.Facts.Count, 6, 9);

        var types = o.ToothTypes.ToDictionary(t => t.Type);
        Assert.Equal((8, 8), (types[ToothType.Incisor].PermanentCount, types[ToothType.Incisor].PrimaryCount));
        Assert.Equal((4, 4), (types[ToothType.Canine].PermanentCount, types[ToothType.Canine].PrimaryCount));
        Assert.Equal((8, 0), (types[ToothType.Premolar].PermanentCount, types[ToothType.Premolar].PrimaryCount));
        Assert.Equal((12, 8), (types[ToothType.Molar].PermanentCount, types[ToothType.Molar].PrimaryCount));

        // The counts must agree with the tooth catalog itself.
        foreach (var type in Enum.GetValues<ToothType>())
        {
            Assert.Equal(types[type].PermanentCount, Teeth.Count(t => t.Type == type && t.Dentition == Dentition.Permanent));
            Assert.Equal(types[type].PrimaryCount, Teeth.Count(t => t.Type == type && t.Dentition == Dentition.Primary));
        }

        var systems = o.NumberingSystems.ToDictionary(s => s.Key);
        Assert.Equal("16", systems[NumberingSystem.Fdi].Example);
        Assert.Equal("3", systems[NumberingSystem.Universal].Example);
        Assert.Equal("6┘", systems[NumberingSystem.Palmer].Example);
        var upperRightFirstMolar = ToothCatalog.Find(16)!;
        Assert.Equal(upperRightFirstMolar.Universal, systems[NumberingSystem.Universal].Example);
        Assert.Equal(upperRightFirstMolar.Palmer, systems[NumberingSystem.Palmer].Example);
    }

    [Fact]
    public void Quiz_questions_are_well_formed()
    {
        var quiz = QuizCatalog.All;
        Assert.True(quiz.Count >= 24);
        Assert.Equal(quiz.Count, quiz.Select(q => q.Id).Distinct().Count());
        Assert.Equal(quiz.Count, quiz.Select(q => q.Question).Distinct().Count());

        var categories = new HashSet<string> { "Anatomy", "Layers", "Eruption", "Numbering", "Functions" };
        foreach (var q in quiz)
        {
            Assert.False(string.IsNullOrWhiteSpace(q.Question));
            Assert.False(string.IsNullOrWhiteSpace(q.Explanation));
            Assert.Equal(4, q.Options.Count);
            Assert.Equal(4, q.Options.Distinct().Count());
            Assert.All(q.Options, o => Assert.False(string.IsNullOrWhiteSpace(o)));
            Assert.InRange(q.CorrectIndex, 0, 3);
            Assert.Contains(q.Category, categories);
            if (q.RelatedFdi is { } fdi) Assert.NotNull(ToothCatalog.Find(fdi));
        }

        Assert.True(categories.SetEquals(quiz.Select(q => q.Category)), "Every category must have questions.");
        // The correct answer should not always sit in the same position.
        Assert.True(quiz.Select(q => q.CorrectIndex).Distinct().Count() >= 3);
    }
}
