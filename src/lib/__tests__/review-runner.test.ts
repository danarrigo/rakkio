import { describe, expect, it, vi } from "vitest";
import { parsePgnGame } from "@/lib/pgn";
import { getTerminalPositionEval, runGameReview } from "@/lib/review-runner";
import type { EngineAnalyzer } from "@/lib/stockfish-client";
import type { PositionEval } from "@/lib/types";
import { scoreToWinChanceWhite } from "@/lib/win-chance";

function makeEval(cp: number, bestMoves: [string, string][]): PositionEval {
  return {
    depth: 13,
    score: { type: "cp", value: cp },
    winChanceWhite: scoreToWinChanceWhite({ type: "cp", value: cp }),
    lines: bestMoves.map(([uci, san], i) => ({
      multipv: i + 1,
      score: { type: "cp", value: cp - i * 15 },
      bestMoveUci: uci,
      bestMoveSan: san,
      pvUci: [uci],
      pvSan: [san],
    })),
  };
}

describe("getTerminalPositionEval", () => {
  it("detects checkmate delivered by white", () => {
    const parsed = parsePgnGame("1. f3 e5 2. g4 Qh4#");
    const lastFen = parsed.moves[parsed.moves.length - 1].fenAfter;
    const evalRes = getTerminalPositionEval(lastFen);
    expect(evalRes).not.toBeNull();
    expect(evalRes!.score).toEqual({ type: "mate", value: -1 });
    expect(evalRes!.winChanceWhite).toBe(0);
  });
});

describe("runGameReview", () => {
  it("streams progress, saves top 3 lines, labels moves, and skips engine on checkmate", async () => {
    const parsed = parsePgnGame("1. a4 e5 2. f3 Nc6 3. g4 Qh4#");
    const evalQueue: PositionEval[] = [
      makeEval(25, [
        ["e2e4", "e4"],
        ["d2d4", "d4"],
        ["g1f3", "Nf3"],
      ]),
      makeEval(20, [
        ["d7d5", "d5"],
        ["g8f6", "Nf6"],
        ["e7e6", "e6"],
      ]),
      makeEval(120, [
        ["d4e5", "dxe5"],
        ["d4d5", "d5"],
        ["g1f3", "Nf3"],
      ]),
      makeEval(-40, [
        ["b8c6", "Nc6"],
        ["e5d4", "exd4"],
        ["d7d5", "d5"],
      ]),
      makeEval(-35, [
        ["d4e5", "dxe5"],
        ["b1c3", "Nc3"],
        ["g1h3", "Nh3"],
      ]),
      makeEval(-900, [
        ["d8h4", "Qh4#"],
        ["f8c5", "Bc5"],
        ["d7d5", "d5"],
      ]),
    ];

    let callIndex = 0;
    const analyzePosition = vi.fn(async () => evalQueue[callIndex++] ?? makeEval(0, []));
    const engine: EngineAnalyzer = {
      init: vi.fn(async () => {}),
      analyzePosition,
      terminate: vi.fn(),
    };

    const progressEvents: number[] = [];
    const result = await runGameReview(parsed, engine, {
      multiPv: 3,
      onProgress: ({ completedPositions }) => {
        progressEvents.push(completedPositions);
      },
    });

    expect(result.status).toBe("complete");
    expect(analyzePosition).toHaveBeenCalledTimes(6);
    expect(progressEvents).toEqual([1, 2, 3, 4, 5, 6, 7]);
    expect(result.startingEval?.lines).toHaveLength(3);
    expect(result.moves[0].label).toBe("book");
    expect(result.moves[4].label).toBe("blunder");
    expect(result.moves[5].label).toBe("best");
    expect(result.moves[5].evalAfter?.score).toEqual({ type: "mate", value: -1 });
  });

  it("supports cancelling mid-review with AbortController", async () => {
    const parsed = parsePgnGame("1. e4 e5 2. Nf3 Nc6");
    const controller = new AbortController();

    const engine: EngineAnalyzer = {
      init: vi.fn(async () => {}),
      analyzePosition: vi.fn(async () => {
        controller.abort();
        return makeEval(20, [["e2e4", "e4"]]);
      }),
      terminate: vi.fn(),
    };

    await expect(
      runGameReview(parsed, engine, { signal: controller.signal })
    ).rejects.toThrow(/cancelled/i);
  });
});
