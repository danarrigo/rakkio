import { describe, expect, it } from "vitest";
import { matchOpeningBook } from "@/lib/openings";
import { parsePgnGame, SAMPLE_PGN } from "@/lib/pgn";

describe("matchOpeningBook", () => {
  it("recognizes Ruy Lopez opening moves and stops after leaving book", () => {
    const result = matchOpeningBook(["e4", "e5", "Nf3", "Nc6", "Bb5", "h5", "a4"]);
    expect(result.bookPlies).toBeGreaterThanOrEqual(5);
    expect(result.opening?.eco).toMatch(/^C6/);
    expect(result.opening?.name).toContain("Ruy Lopez");
    expect(result.bookPlies).toBeLessThan(7);
  });

  it("recognizes Sicilian Defense", () => {
    const result = matchOpeningBook(["e4", "c5", "Nf3", "d6", "d4", "cxd4", "Nxd4"]);
    expect(result.bookPlies).toBeGreaterThanOrEqual(5);
    expect(result.opening?.name).toContain("Sicilian");
  });
});

describe("parsePgnGame", () => {
  it("parses the sample Opera Game with headers, moves, and opening", () => {
    const parsed = parsePgnGame(SAMPLE_PGN);
    expect(parsed.metadata.white).toBe("Paul Morphy");
    expect(parsed.metadata.black).toBe("Duke Karl / Count Isouard");
    expect(parsed.metadata.result).toBe("1-0");
    expect(parsed.moves).toHaveLength(33);
    expect(parsed.moves[0].san).toBe("e4");
    expect(parsed.moves[0].uci).toBe("e2e4");
    expect(parsed.moves[32].san).toBe("Rd8#");
    expect(parsed.bookPlies).toBeGreaterThanOrEqual(4);
    expect(parsed.metadata.opening).toBeDefined();
  });

  it("throws a clear error on empty PGN", () => {
    expect(() => parsePgnGame("   ")).toThrow(/Paste a PGN/i);
  });

  it("throws a clear error on invalid PGN", () => {
    expect(() => parsePgnGame("1. Zz9 ???")).toThrow(/Could not read/i);
  });

  it("throws a clear error on PGN with no moves", () => {
    expect(() => parsePgnGame('[White "A"]\n[Black "B"]\n\n*')).toThrow(/no moves/i);
  });
});
