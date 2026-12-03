using DentalAtlas.Api.Models;

namespace DentalAtlas.Api.Data;

/// <summary>
/// Tooth numbering rules (docs/SPEC.md §4.2).
/// FDI quadrants: 1 upper right, 2 upper left, 3 lower left, 4 lower right (permanent); 5–8 the same for primary teeth.
/// Positions are counted from the midline: 1–8 permanent, 1–5 primary.
/// </summary>
public static class ToothNumbering
{
    private const string UniversalLetters = "ABCDEFGHIJKLMNOPQRST";
    private const string PrimaryPositions = "ABCDE";

    public static bool IsPrimaryQuadrant(int quadrant) => quadrant is >= 5 and <= 8;

    public static int MaxPosition(int quadrant) => IsPrimaryQuadrant(quadrant) ? 5 : 8;

    public static Dentition DentitionOf(int quadrant) => IsPrimaryQuadrant(quadrant) ? Dentition.Primary : Dentition.Permanent;

    public static Jaw JawOf(int quadrant) => quadrant is 1 or 2 or 5 or 6 ? Jaw.Upper : Jaw.Lower;

    public static Side SideOf(int quadrant) => quadrant is 1 or 4 or 5 or 8 ? Side.Right : Side.Left;

    /// <summary>The FDI quadrant for a dentition, jaw and patient side.</summary>
    public static int QuadrantOf(Dentition dentition, Jaw jaw, Side side)
    {
        var q = (jaw, side) switch
        {
            (Jaw.Upper, Side.Right) => 1,
            (Jaw.Upper, Side.Left) => 2,
            (Jaw.Lower, Side.Left) => 3,
            _ => 4,
        };
        return dentition == Dentition.Primary ? q + 4 : q;
    }

    public static int Fdi(int quadrant, int position)
    {
        Validate(quadrant, position);
        return quadrant * 10 + position;
    }

    /// <summary>
    /// Universal (ADA): permanent 1–32 starting at 18 (= 1) → 11 (= 8), 21 (= 9) → 28 (= 16), 38 (= 17) → 31 (= 24), 41 (= 25) → 48 (= 32);
    /// primary A–T: 55 = A … 51 = E, 61 = F … 65 = J, 75 = K … 71 = O, 81 = P … 85 = T.
    /// </summary>
    public static string Universal(int quadrant, int position)
    {
        Validate(quadrant, position);
        return quadrant switch
        {
            1 => (9 - position).ToString(),
            2 => (8 + position).ToString(),
            3 => (25 - position).ToString(),
            4 => (24 + position).ToString(),
            5 => UniversalLetters[5 - position].ToString(),
            6 => UniversalLetters[4 + position].ToString(),
            7 => UniversalLetters[15 - position].ToString(),
            _ => UniversalLetters[14 + position].ToString(),
        };
    }

    /// <summary>
    /// Palmer: upper right "n┘", upper left "└n", lower right "n┐", lower left "┌n";
    /// n = 1–8 for permanent teeth, A–E for primary teeth (A = central incisor).
    /// </summary>
    public static string Palmer(int quadrant, int position)
    {
        Validate(quadrant, position);
        var n = IsPrimaryQuadrant(quadrant) ? PrimaryPositions[position - 1].ToString() : position.ToString();
        return ((quadrant - 1) % 4) switch
        {
            0 => $"{n}┘",
            1 => $"└{n}",
            2 => $"┌{n}",
            _ => $"{n}┐",
        };
    }

    private static void Validate(int quadrant, int position)
    {
        if (quadrant is < 1 or > 8)
            throw new ArgumentOutOfRangeException(nameof(quadrant), quadrant, "FDI quadrants are 1–8.");
        if (position < 1 || position > MaxPosition(quadrant))
            throw new ArgumentOutOfRangeException(nameof(position), position, $"Quadrant {quadrant} has positions 1–{MaxPosition(quadrant)}.");
    }
}
