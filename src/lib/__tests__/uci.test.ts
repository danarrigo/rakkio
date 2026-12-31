import { describe, expect, it } from "vitest";
import {
  buildPositionEval,
  getSideToMoveFromFen,
  parseUciInfoLine,
  type ParsedUciInfo,
} from "@/lib/uci";
import { STANDARD_START_FEN } from "@/lib/pgn";

describe("parseUciInfoLine", () => {
  it("parses MultiPV lines and preserves score when white is to move", () => {
    const line =
      "info depth 14 seldepth 19 multipv 2 score cp 32 nodes 12000 pv d2d4 d7d5 c2c4";
    const parsed = parseUciInfoLine(line, "w");
    expect(parsed).toEqual({
      depth: 14,
      multipv: 2,
      score: { type: "cp", value: 32 },
      pvUci: ["d2d4", "d7d5", "c2c4"],
    });
  });

  it("flips score to white perspective when black is to move", () => {
    const line = "info depth 12 multipv 1 score cp 180 pv e7e5 g1f3";
    const parsed = parseUciInfoLine(line, "b");
    expect(parsed?.score).toEqual({ type: "cp", value: -180 });
  });

  it("parses mate scores and normalizes perspective", () => {
    const line = "info depth 16 multipv 1 score mate 3 pv d8h4 g2g3 h4e4";
    const parsed = parseUciInfoLine(line, "b");
    expect(parsed?.score).toEqual({ type: "mate", value: -3 });
  });

  it("ignores upperbound, lowerbound, and non-info lines", () => {
    expect(parseUciInfoLine("bestmove e2e4 ponder e7e5", "w")).toBeNull();
    expect(
      parseUciInfoLine("info depth 12 multipv 1 score cp 40 upperbound pv e2e4", "w")
    ).toBeNull();
    expect(
      parseUciInfoLine("info depth 12 multipv 1 score cp 40 lowerbound pv e2e4", "w")
    ).toBeNull();
  });
});

describe("buildPositionEval", () => {
  it("builds top 3 sorted MultiPV lines with SAN conversion", () => {
    const map = new Map<number, ParsedUciInfo>();
    const rawLines = [
      "info depth 13 multipv 3 score cp 20 pv g1f3 d7d5",
      "info depth 13 multipv 1 score cp 35 pv e2e4 e7e5 g1f3",
      "info depth 13 multipv 2 score cp 28 pv d2d4 d7d5 c2c4",
    ];
    for (const raw of rawLines) {
      const parsed = parseUciInfoLine(raw, "w");
      if (parsed) map.set(parsed.multipv, parsed);
    }

    const posEval = buildPositionEval(STANDARD_START_FEN, map, 3);
    expect(posEval).not.toBeNull();
    expect(posEval!.depth).toBe(13);
    expect(posEval!.lines).toHaveLength(3);
    expect(posEval!.lines.map((l) => l.bestMoveSan)).toEqual(["e4", "d4", "Nf3"]);
    expect(posEval!.lines[0].pvSan).toEqual(["e4", "e5", "Nf3"]);
    expect(posEval!.lines[1].pvSan).toEqual(["d4", "d5", "c4"]);
    expect(posEval!.lines[2].pvSan).toEqual(["Nf3", "d5"]);
  });
});

describe("getSideToMoveFromFen", () => {
  it("reads active turn from FEN", () => {
    expect(getSideToMoveFromFen(STANDARD_START_FEN)).toBe("w");
    expect(
      getSideToMoveFromFen(
        "rnbqkbnr/pppppppp/8/8/4P3/8/PPPP1PPP/RNBQKBNR b KQkq - 0 1"
      )
    ).toBe("b");
  });
});
