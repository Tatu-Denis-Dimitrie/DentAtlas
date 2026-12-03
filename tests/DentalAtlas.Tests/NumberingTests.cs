using DentalAtlas.Api.Data;
using DentalAtlas.Api.Models;

namespace DentalAtlas.Tests;

public class NumberingTests
{
    [Theory]
    [InlineData(1, 8, "1")] // 18
    [InlineData(1, 1, "8")] // 11
    [InlineData(2, 1, "9")] // 21
    [InlineData(2, 8, "16")] // 28
    [InlineData(3, 8, "17")] // 38
    [InlineData(3, 1, "24")] // 31
    [InlineData(4, 1, "25")] // 41
    [InlineData(4, 8, "32")] // 48
    [InlineData(1, 6, "3")] // 16 — upper right first molar
    [InlineData(5, 5, "A")] // 55
    [InlineData(5, 1, "E")] // 51
    [InlineData(6, 1, "F")] // 61
    [InlineData(6, 5, "J")] // 65
    [InlineData(7, 5, "K")] // 75
    [InlineData(7, 1, "O")] // 71
    [InlineData(8, 1, "P")] // 81
    [InlineData(8, 5, "T")] // 85
    public void Universal_follows_the_ADA_sequence(int quadrant, int position, string expected) =>
        Assert.Equal(expected, ToothNumbering.Universal(quadrant, position));

    [Theory]
    [InlineData(1, 6, "6┘")]
    [InlineData(2, 6, "└6")]
    [InlineData(3, 6, "┌6")]
    [InlineData(4, 6, "6┐")]
    [InlineData(5, 1, "A┘")]
    [InlineData(6, 5, "└E")]
    [InlineData(7, 3, "┌C")]
    [InlineData(8, 2, "B┐")]
    public void Palmer_uses_quadrant_brackets_and_letters_for_primary_teeth(int quadrant, int position, string expected) =>
        Assert.Equal(expected, ToothNumbering.Palmer(quadrant, position));

    [Fact]
    public void Universal_numbers_cover_1_to_32_and_A_to_T_exactly_once()
    {
        var permanent = Enumerable.Range(1, 4).SelectMany(q => Enumerable.Range(1, 8).Select(p => ToothNumbering.Universal(q, p))).ToList();
        var primary = Enumerable.Range(5, 4).SelectMany(q => Enumerable.Range(1, 5).Select(p => ToothNumbering.Universal(q, p))).ToList();

        Assert.Equal(Enumerable.Range(1, 32).Select(n => n.ToString()).Order(), permanent.Order());
        Assert.Equal("ABCDEFGHIJKLMNOPQRST".Select(c => c.ToString()), primary.Order());
    }

    [Theory]
    [InlineData(0, 1)]
    [InlineData(9, 1)]
    [InlineData(1, 0)]
    [InlineData(1, 9)]
    [InlineData(5, 6)]
    public void Invalid_quadrant_or_position_throws(int quadrant, int position) =>
        Assert.Throws<ArgumentOutOfRangeException>(() => ToothNumbering.Fdi(quadrant, position));

    [Theory]
    [InlineData(Dentition.Permanent, Jaw.Upper, Side.Right, 1)]
    [InlineData(Dentition.Permanent, Jaw.Upper, Side.Left, 2)]
    [InlineData(Dentition.Permanent, Jaw.Lower, Side.Left, 3)]
    [InlineData(Dentition.Permanent, Jaw.Lower, Side.Right, 4)]
    [InlineData(Dentition.Primary, Jaw.Upper, Side.Right, 5)]
    [InlineData(Dentition.Primary, Jaw.Lower, Side.Right, 8)]
    public void Quadrant_matches_jaw_and_side(Dentition dentition, Jaw jaw, Side side, int expected)
    {
        var q = ToothNumbering.QuadrantOf(dentition, jaw, side);
        Assert.Equal(expected, q);
        Assert.Equal(jaw, ToothNumbering.JawOf(q));
        Assert.Equal(side, ToothNumbering.SideOf(q));
        Assert.Equal(dentition, ToothNumbering.DentitionOf(q));
    }
}
