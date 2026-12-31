import { Chess } from "chess.js";
import { describe, expect, it, vi } from "vitest";
import {
  buildImmediateLines,
  explainMove,
  isExplainableMove,
  previewFenAtStep,
  renderExplanationSentence,
  type ExplanationFacts,
} from "@/lib/explain";
import { compareFuturesAndWalkBack } from "@/lib/explain/positional";
import { playUciLine } from "@/lib/explain/board-utils";
import { findRealGameFollowUp } from "@/lib/explain/follow-up";
import { parsePgnGame } from "@/lib/pgn";
import type { AnalyzeOptions, EngineAnalyzer } from "@/lib/stockfish-client";
import type { MoveAnalysis, PositionEval, Score } from "@/lib/types";
import { uciLineToSan } from "@/lib/uci";
import { scoreToWinChanceWhite, winChanceForSide } from "@/lib/win-chance";

function makeLine(fen: string, multipv: number, score: Score, pvUci: string[]) {
  const pvSan = uciLineToSan(fen, pvUci, Math.max(12, pvUci.length));
  return {
    multipv,
    score,
    bestMoveUci: pvUci[0] ?? "",
    bestMoveSan: pvSan[0] ?? pvUci[0] ?? "",
    pvUci,
    pvSan,
  };
}

function makeEval(
  fen: string,
  entries: Array<{ score: Score; pvUci: string[] }>,
  depth = 13
): PositionEval {
  const lines = entries.map((e, idx) => makeLine(fen, idx + 1, e.score, e.pvUci));
  const primaryScore = lines[0]?.score ?? { type: "cp" as const, value: 0 };
  return {
    depth,
    score: primaryScore,
    winChanceWhite: scoreToWinChanceWhite(primaryScore),
    lines,
  };
}

function makeMoveFromFen(params: {
  fenBefore: string;
  playedUci: string;
  bestLines: Array<{ score: Score; pvUci: string[] }>;
  afterLines: Array<{ score: Score; pvUci: string[] }>;
  label?: "meh" | "bad" | "blunder";
  moveNumber?: number;
  ply?: number;
  afterDepth?: number;
}): MoveAnalysis {
  const chess = new Chess(params.fenBefore);
  const from = params.playedUci.slice(0, 2);
  const to = params.playedUci.slice(2, 4);
  const promotion = params.playedUci.length > 4 ? params.playedUci[4] : undefined;
  const move = chess.move({ from, to, promotion });
  if (!move) {
    throw new Error(`Illegal test move ${params.playedUci} in ${params.fenBefore}`);
  }
  const fenAfter = chess.fen();
  const evalBefore = makeEval(params.fenBefore, params.bestLines, 13);
  const evalAfter = makeEval(fenAfter, params.afterLines, params.afterDepth ?? 13);
  const winChanceBefore = winChanceForSide(evalBefore.winChanceWhite, move.color);
  const winChanceAfter = winChanceForSide(evalAfter.winChanceWhite, move.color);
  const winChanceLost = Math.max(0, Math.round((winChanceBefore - winChanceAfter) * 100) / 100);

  return {
    ply: params.ply ?? 15,
    moveNumber: params.moveNumber ?? 8,
    color: move.color,
    san: move.san,
    uci: params.playedUci,
    from: move.from,
    to: move.to,
    fenBefore: params.fenBefore,
    fenAfter,
    evalBefore,
    evalAfter,
    winChanceBefore,
    winChanceAfter,
    winChanceLost,
    label: params.label ?? "blunder",
  };
}

function makeStubEngine(
  handler?: (fen: string, options?: AnalyzeOptions) => PositionEval | null
): EngineAnalyzer {
  return {
    init: vi.fn(async () => {}),
    analyzePosition: vi.fn(async (fen: string, options?: AnalyzeOptions) => {
      if (handler) return handler(fen, options);
      return null;
    }),
    terminate: vi.fn(),
  };
}

describe("tactical detectors and counterfactual proof", () => {
  it("detects a hanging piece moved to an undefended square and verifies via MultiPV 2", async () => {
    const fenBefore = "4k3/8/8/8/2b5/8/5N2/4K3 w - - 0 1";
    const move = makeMoveFromFen({
      fenBefore,
      playedUci: "f2d3",
      bestLines: [{ score: { type: "cp", value: 0 }, pvUci: ["f2e4", "c4d5"] }],
      afterLines: [
        { score: { type: "cp", value: -340 }, pvUci: ["c4d3", "e1d2"] },
        { score: { type: "cp", value: 0 }, pvUci: ["e8d7", "e1d2"] },
      ],
    });

    const facts = await explainMove(move, makeStubEngine());

    expect(facts.pattern).toBe("hanging_piece");
    expect(facts.verified).toBe(true);
    expect(facts.tactic?.victim?.type).toBe("n");
    expect(facts.tactic?.victim?.square).toBe("d3");
    expect(facts.counterfactual?.verified).toBe(true);
    expect(facts.sentence).toMatch(/Hanging piece:/);
    expect(facts.sentence).toMatch(/knight/);
    expect(facts.sentence).toMatch(/d3/);
  });

  it("detects lost defender when the played move removes defense of another piece", async () => {
    const fenBefore = "4k3/8/3r4/8/8/3N4/8/3RK3 w - - 0 1";
    const move = makeMoveFromFen({
      fenBefore,
      playedUci: "d1a1",
      bestLines: [{ score: { type: "cp", value: 300 }, pvUci: ["e1e2", "d6e6"] }],
      afterLines: [
        { score: { type: "cp", value: -10 }, pvUci: ["d6d3", "a1a8"] },
        { score: { type: "cp", value: 290 }, pvUci: ["e8d7", "a1a7"] },
      ],
    });

    const facts = await explainMove(move, makeStubEngine());

    expect(facts.pattern).toBe("lost_defender");
    expect(facts.verified).toBe(true);
    expect(facts.tactic?.lostDefenderMode).toBe("removed");
    expect(facts.tactic?.victim?.square).toBe("d3");
    expect(facts.sentence).toMatch(/Lost defender:/);
    expect(facts.sentence).toMatch(/stops defending the knight on d3/i);
  });

  it("detects lost defender when the played move blocks a sliding defender", async () => {
    const fenBefore = "4k3/8/3r4/8/8/3N4/8/2BRK3 w - - 0 1";
    const move = makeMoveFromFen({
      fenBefore,
      playedUci: "c1d2",
      bestLines: [{ score: { type: "cp", value: 550 }, pvUci: ["c1e3", "d6e6"] }],
      afterLines: [
        { score: { type: "cp", value: 250 }, pvUci: ["d6d3", "d2b4"] },
        { score: { type: "cp", value: 540 }, pvUci: ["e8d7", "d2f4"] },
      ],
      label: "bad",
    });

    const facts = await explainMove(move, makeStubEngine());

    expect(facts.pattern).toBe("lost_defender");
    expect(facts.tactic?.lostDefenderMode).toBe("blocked");
    expect(facts.sentence).toMatch(/blocks the rook on d1/i);
  });

  it("detects lost defender when a defender is overloaded in the refutation PV", async () => {
    const fenBefore = "k7/8/3r4/6r1/6B1/3N4/4Q3/4K3 w - - 0 1";
    const move = makeMoveFromFen({
      fenBefore,
      playedUci: "e1f1",
      bestLines: [{ score: { type: "cp", value: 450 }, pvUci: ["g4f3", "g5g6"] }],
      afterLines: [
        { score: { type: "cp", value: 90 }, pvUci: ["d6d3", "e2d3", "g5g4"] },
        { score: { type: "cp", value: 440 }, pvUci: ["a8b8", "g4f3"] },
      ],
      label: "blunder",
    });

    const facts = await explainMove(move, makeStubEngine());

    expect(facts.pattern).toBe("lost_defender");
    expect(facts.tactic?.lostDefenderMode).toBe("overloaded");
    expect(facts.sentence).toMatch(/overloaded/);
  });

  it("detects a queen fork attacking two valuable targets", async () => {
    const fenBefore = "4k3/8/2q5/4N3/8/8/6P1/4K3 w - - 0 1";
    const move = makeMoveFromFen({
      fenBefore,
      playedUci: "e1f2",
      bestLines: [{ score: { type: "cp", value: -500 }, pvUci: ["e5c6", "e8d7"] }],
      afterLines: [
        { score: { type: "cp", value: -900 }, pvUci: ["c6f6", "f2g1", "f6e5"] },
        { score: { type: "cp", value: -490 }, pvUci: ["e8e7", "e5c6"] },
      ],
    });

    const facts = await explainMove(move, makeStubEngine());

    expect(facts.pattern).toBe("fork");
    expect(facts.verified).toBe(true);
    expect(facts.tactic?.attacker?.type).toBe("q");
    expect(facts.tactic?.targets?.length).toBeGreaterThanOrEqual(2);
    expect(facts.sentence).toMatch(/Fork: the queen/);
    expect(facts.sentence).toMatch(/knight on e5/);
  });

  it("detects a pin along a diagonal winning the pinned piece", async () => {
    const fenBefore = "4k3/8/6b1/8/8/3N4/2K5/8 w - - 0 1";
    const move = makeMoveFromFen({
      fenBefore,
      playedUci: "c2b1",
      bestLines: [{ score: { type: "cp", value: 0 }, pvUci: ["d3e5", "g6e4"] }],
      afterLines: [
        { score: { type: "cp", value: -310 }, pvUci: ["g6f5", "b1a1", "f5d3"] },
        { score: { type: "cp", value: 0 }, pvUci: ["e8d7", "d3e5"] },
      ],
    });

    const facts = await explainMove(move, makeStubEngine());

    expect(facts.pattern).toBe("pin");
    expect(facts.verified).toBe(true);
    expect(facts.tactic?.pinnedPiece?.square).toBe("d3");
    expect(facts.tactic?.shieldedPiece?.type).toBe("k");
    expect(facts.sentence).toMatch(/Pin: Bf5 pins the knight on d3 to the king on b1/);
  });

  it("detects a skewer attacking the king and winning a rook behind it", async () => {
    const fenBefore = "4k3/8/8/8/8/1r6/8/1K5R w - - 0 1";
    const move = makeMoveFromFen({
      fenBefore,
      playedUci: "b1c1",
      bestLines: [{ score: { type: "cp", value: 0 }, pvUci: ["b1a2", "b3b7"] }],
      afterLines: [
        { score: { type: "cp", value: -500 }, pvUci: ["b3b1", "c1c2", "b1h1"] },
        { score: { type: "cp", value: 0 }, pvUci: ["e8d7", "h1d1"] },
      ],
    });

    const facts = await explainMove(move, makeStubEngine());

    expect(facts.pattern).toBe("skewer");
    expect(facts.verified).toBe(true);
    expect(facts.tactic?.pinnedPiece?.type).toBe("k");
    expect(facts.tactic?.shieldedPiece?.type).toBe("r");
    expect(facts.sentence).toMatch(/Skewer: Rb1\+ attacks the king on c1 and wins the rook on h1/);
  });

  it("detects forced checkmate threat", async () => {
    const fenBefore = "rnbqkbnr/pppp1ppp/8/4p3/8/5P2/PPPPP1PP/RNBQKBNR w KQkq - 0 2";
    const move = makeMoveFromFen({
      fenBefore,
      playedUci: "g2g4",
      bestLines: [{ score: { type: "cp", value: -80 }, pvUci: ["e2e4", "g8f6"] }],
      afterLines: [
        { score: { type: "mate", value: -1 }, pvUci: ["d8h4"] },
        { score: { type: "cp", value: -90 }, pvUci: ["g8f6", "e2e4"] },
      ],
    });

    const facts = await explainMove(move, makeStubEngine());

    expect(facts.pattern).toBe("mate_threat");
    expect(facts.verified).toBe(true);
    expect(facts.tactic?.mateIn).toBe(1);
    expect(facts.sentence).toMatch(/Checkmate threat: g4 allows forced mate in 1 starting with Qh4#/);
  });

  it("rejects tactical claim via counterfactual when multiple unrelated refutations exist", async () => {
    const fenBefore = "4k3/8/8/8/2b5/8/5N2/4K3 w - - 0 1";
    const move = makeMoveFromFen({
      fenBefore,
      playedUci: "f2d3",
      bestLines: [{ score: { type: "cp", value: 120 }, pvUci: ["f2e4", "c4d5"] }],
      afterLines: [
        { score: { type: "cp", value: -450 }, pvUci: ["c4d3", "e1d2"] },
        { score: { type: "cp", value: -420 }, pvUci: ["e8d7", "e1d2"] },
      ],
    });

    const facts = await explainMove(move, makeStubEngine(), {
      skipPositionalRollout: true,
    });

    expect(facts.counterfactual?.verified).toBe(false);
    expect(facts.pattern).toBe("eval_swing");
    expect(facts.verified).toBe(false);
    expect(facts.tactic).toBeUndefined();
    expect(facts.sentence).toMatch(/drops .* win-chance points/);
    expect(facts.sentence).toMatch(/Ne4 was better/);
  });

  it("uses Stockfish searchMoves exclusion when MultiPV 2 is unavailable", async () => {
    const fenBefore = "4k3/8/8/8/2b5/8/5N2/4K3 w - - 0 1";
    const move = makeMoveFromFen({
      fenBefore,
      playedUci: "f2d3",
      bestLines: [{ score: { type: "cp", value: 0 }, pvUci: ["f2e4", "c4d5"] }],
      afterLines: [{ score: { type: "cp", value: -340 }, pvUci: ["c4d3", "e1d2"] }],
      afterDepth: 13,
    });

    const receivedSearchMoves: string[][] = [];
    const engine = makeStubEngine((fen, opts) => {
      if (opts?.searchMoves) {
        receivedSearchMoves.push(opts.searchMoves);
        return makeEval(fen, [{ score: { type: "cp", value: 5 }, pvUci: ["e8d7"] }], 11);
      }
      return null;
    });

    const facts = await explainMove(move, engine);

    expect(receivedSearchMoves).toHaveLength(1);
    expect(receivedSearchMoves[0]).not.toContain("c4d3");
    expect(facts.pattern).toBe("hanging_piece");
    expect(facts.verified).toBe(true);
    expect(facts.counterfactual?.verified).toBe(true);
  });
});

describe("slow positional rollout and walkback", () => {
  it("detects slow material loss and walks back to the earliest ply", () => {
    const fenBefore = "4k3/3p4/8/2P5/8/8/8/4K3 w - - 0 1";
    const move = makeMoveFromFen({
      fenBefore,
      playedUci: "c5c6",
      bestLines: [{ score: { type: "cp", value: 30 }, pvUci: ["e1d2", "e8d8"] }],
      afterLines: [{ score: { type: "cp", value: -160 }, pvUci: ["d7c6", "e1d2", "e8d7"] }],
      label: "bad",
    });

    const playedSteps = playUciLine(move.fenAfter, [
      "d7c6",
      "e1d2",
      "e8d7",
      "d2d3",
      "d7d6",
      "d3c4",
    ]);
    const bestSteps = playUciLine(move.fenBefore, [
      "e1d2",
      "e8d8",
      "d2c3",
      "d8c7",
      "c3c4",
      "c7c6",
    ]);

    const diff = compareFuturesAndWalkBack({ move, playedSteps, bestSteps });

    expect(diff).not.toBeNull();
    expect(diff?.theme).toBe("material_loss");
    expect(diff?.earliestPlyOffset).toBe(1);
  });

  it("detects opponent passed pawn allowed with equal material and walks back", () => {
    const fenBefore = "4k3/1p6/8/2P5/8/8/8/4K3 w - - 0 1";
    const move = makeMoveFromFen({
      fenBefore,
      playedUci: "c5c6",
      bestLines: [{ score: { type: "cp", value: 0 }, pvUci: ["e1d2", "e8d7"] }],
      afterLines: [{ score: { type: "cp", value: -160 }, pvUci: ["b7b5", "e1d2", "e8d8"] }],
      label: "bad",
    });

    const playedSteps = playUciLine(move.fenAfter, ["b7b5", "e1d2", "e8d8", "d2c3", "d8c7"]);
    const bestSteps = playUciLine(move.fenBefore, ["e1d2", "e8d7", "d2c3", "d7c6", "c3c4"]);

    const diff = compareFuturesAndWalkBack({ move, playedSteps, bestSteps });

    expect(diff).not.toBeNull();
    expect(diff?.theme).toBe("passed_pawn_allowed");
    expect(diff?.targetFile).toBe("b");
    expect(diff?.earliestPlyOffset).toBe(1);
  });

  it("detects king safety exposure when king stays uncastled in center vs castling", () => {
    const fenBefore = "r3k2r/ppp2ppp/2n5/3q4/8/5N2/PPP2PPP/R3K2R w KQkq - 0 1";
    const move = makeMoveFromFen({
      fenBefore,
      playedUci: "e1e2",
      bestLines: [{ score: { type: "cp", value: 40 }, pvUci: ["e1g1", "e8c8"] }],
      afterLines: [{ score: { type: "cp", value: -180 }, pvUci: ["e8c8", "h1d1", "h8e8"] }],
      label: "bad",
    });

    const playedSteps = playUciLine(move.fenAfter, [
      "e8c8",
      "h1d1",
      "h8e8",
      "e2f1",
      "d5c4",
      "f1e1",
    ]);
    const bestSteps = playUciLine(move.fenBefore, [
      "e1g1",
      "e8c8",
      "f1e1",
      "h8e8",
      "c2c3",
      "d5c4",
    ]);

    const diff = compareFuturesAndWalkBack({ move, playedSteps, bestSteps });

    expect(diff).not.toBeNull();
    expect(diff?.theme).toBe("king_safety");
    expect(diff?.earliestPlyOffset).toBeGreaterThanOrEqual(1);
  });

  it("detects a trapped or passive piece boxed in behind pawns", () => {
    const fenBefore = "4k3/pp3ppp/2p5/8/8/2P5/PP1P1PPP/2B1K3 w - - 0 1";
    const move = makeMoveFromFen({
      fenBefore,
      playedUci: "e1e2",
      bestLines: [{ score: { type: "cp", value: 50 }, pvUci: ["d2d4", "e8d7"] }],
      afterLines: [{ score: { type: "cp", value: -60 }, pvUci: ["e8d7", "e2d3", "d7e6"] }],
      label: "meh",
    });

    const playedSteps = playUciLine(move.fenAfter, [
      "e8d7",
      "e2d3",
      "d7e6",
      "d3d4",
      "e6d6",
      "d4c4",
    ]);
    const bestSteps = playUciLine(move.fenBefore, [
      "d2d4",
      "e8d7",
      "e1e2",
      "d7e6",
      "e2d3",
      "e6d5",
    ]);

    const diff = compareFuturesAndWalkBack({ move, playedSteps, bestSteps });

    expect(diff).not.toBeNull();
    expect(diff?.theme).toBe("trapped_or_passive_piece");
    expect(diff?.piece?.type).toBe("b");
  });

  it("detects pawn structure weakness (doubled pawns) and walks back to the recapture ply", () => {
    const fenBefore = "4k3/1pp5/8/2b5/8/2N5/1PP5/4K3 w - - 0 1";
    const move = makeMoveFromFen({
      fenBefore,
      playedUci: "e1d2",
      bestLines: [{ score: { type: "cp", value: 40 }, pvUci: ["c3e4", "c5b6"] }],
      afterLines: [{ score: { type: "cp", value: -70 }, pvUci: ["c5b4", "d2d3", "b4c3", "b2c3"] }],
      label: "meh",
    });

    const playedSteps = playUciLine(move.fenAfter, [
      "c5b4",
      "d2d3",
      "b4c3",
      "b2c3",
      "e8d7",
      "d3d4",
    ]);
    const bestSteps = playUciLine(move.fenBefore, [
      "c3e4",
      "c5b6",
      "e1d2",
      "e8d7",
      "d2d3",
      "d7e6",
    ]);

    const diff = compareFuturesAndWalkBack({ move, playedSteps, bestSteps });

    expect(diff).not.toBeNull();
    expect(diff?.theme).toBe("pawn_structure");
    expect(diff?.detailText).toMatch(/doubled pawns on the c-file/);
    expect(diff?.earliestPlyOffset).toBe(4);
    expect(diff?.earliestMoveSan).toBe("bxc3");
  });

  it("extends short PVs using Stockfish during slow-mistake rollout", async () => {
    const fenBefore = "4k3/1pp5/8/2b5/8/2N5/1PP5/4K3 w - - 0 1";
    const move = makeMoveFromFen({
      fenBefore,
      playedUci: "e1d2",
      bestLines: [{ score: { type: "cp", value: 40 }, pvUci: ["c3e4", "c5b6"] }],
      afterLines: [{ score: { type: "cp", value: -70 }, pvUci: ["c5b4", "d2d3"] }],
      label: "meh",
    });

    const calls: string[] = [];
    const engine = makeStubEngine((fen) => {
      calls.push(fen);
      const chess = new Chess(fen);
      if (chess.get("b4")?.type === "b") {
        return makeEval(
          fen,
          [{ score: { type: "cp", value: -70 }, pvUci: ["b4c3", "b2c3", "e8d7", "d3d4"] }],
          10
        );
      }
      if (chess.get("b6")?.type === "b") {
        return makeEval(
          fen,
          [{ score: { type: "cp", value: 40 }, pvUci: ["e1d2", "e8d7", "d2d3", "d7e6"] }],
          10
        );
      }
      return null;
    });

    const facts = await explainMove(move, engine, { rolloutPlies: 6 });

    expect(calls.length).toBeGreaterThanOrEqual(2);
    expect(facts.pattern).toBe("positional");
    expect(facts.positional?.theme).toBe("pawn_structure");
    expect(facts.sentence).toMatch(/Pawn structure:/);
  });
});

describe("real-game follow-up and plain-English rendering", () => {
  it("detects when the opponent later won the targeted pawn in the actual game", () => {
    const parsed = parsePgnGame(
      "1. e4 e5 2. Nf3 Nc6 3. d4 exd4 4. Nxd4 Bc5 5. c3 Qf6 6. Be3 Nge7 7. Qd2 d6 8. Bb5 O-O 9. O-O Ne5 10. f4 Ng4 11. h3 Nxe3 12. Qxe3 c6 13. Be2 Bb6 14. e5 dxe5 15. fxe5 Qh4"
    );

    const followUp = findRealGameFollowUp({
      moves: parsed.moves,
      mistakeIndex: 12,
      refutationMoveUci: "c6b5",
      positional: {
        theme: "pawn_structure",
        horizonPlies: 12,
        earliestPlyOffset: 2,
        earliestMoveSan: "dxe5",
        materialDeltaCp: 0,
        targetSquare: "e5",
        metrics: {},
      },
    });

    expect(followUp).toBeDefined();
    expect(followUp?.moveNumber).toBe(14);
    expect(followUp?.sentence).toBe("Later on move 14, Black won the pawn on e5.");
  });

  it("formats honest fallback when no deeper pattern is verified", () => {
    const sentence = renderExplanationSentence({
      version: 1,
      ply: 18,
      moveNumber: 9,
      color: "b",
      playedMoveSan: "b5",
      playedMoveUci: "b7b5",
      bestMoveSan: "Qc7",
      bestMoveUci: "e7c7",
      label: "meh",
      pattern: "eval_swing",
      verified: false,
      winChanceBefore: 30.6,
      winChanceAfter: 21.1,
      winChanceLost: 9.5,
      evalBefore: { type: "cp", value: 220 },
      evalAfter: { type: "cp", value: 360 },
      materialGainCp: 0,
      refutationMoveSan: "Nxb5",
      refutationMoveUci: "c3b5",
      bestLine: {
        startFen: "",
        score: { type: "cp", value: 220 },
        movesUci: ["e7c7"],
        movesSan: ["Qc7"],
      },
      refutationLine: {
        startFen: "",
        score: { type: "cp", value: 360 },
        movesUci: ["c3b5"],
        movesSan: ["Nxb5"],
      },
      computedAt: 0,
      durationMs: 0,
    });

    expect(sentence).toBe(
      "9... b5 drops 9.5 win-chance points (+2.2 to +3.6) against Nxb5. Qc7 was better."
    );
  });

  it("builds immediate line previews and steps cleanly with previewFenAtStep", () => {
    const fenBefore = "rnbqkbnr/pppppppp/8/8/4P3/8/PPPP1PPP/RNBQKBNR b KQkq - 0 1";
    const move = makeMoveFromFen({
      fenBefore,
      playedUci: "f7f6",
      bestLines: [{ score: { type: "cp", value: 20 }, pvUci: ["e7e5", "g1f3", "b8c6"] }],
      afterLines: [{ score: { type: "cp", value: 180 }, pvUci: ["d2d4", "e7e6", "b1c3"] }],
      label: "bad",
    });

    expect(isExplainableMove(move)).toBe(true);
    const { bestLine, refutationLine } = buildImmediateLines(move);
    expect(bestLine.movesSan).toEqual(["e5", "Nf3", "Nc6"]);
    expect(refutationLine.movesSan).toEqual(["d4", "e6", "Nc3"]);

    const step2 = previewFenAtStep(refutationLine.startFen, refutationLine.movesUci, 2);
    expect(step2.from).toBe("e7");
    expect(step2.to).toBe("e6");
    expect(new Chess(step2.fen).get("e6")?.type).toBe("p");
  });

  it("validates JSON serializability of ExplanationFacts", async () => {
    const fenBefore = "4k3/8/8/8/2b5/8/5N2/4K3 w - - 0 1";
    const move = makeMoveFromFen({
      fenBefore,
      playedUci: "f2d3",
      bestLines: [{ score: { type: "cp", value: 0 }, pvUci: ["f2e4", "c4d5"] }],
      afterLines: [
        { score: { type: "cp", value: -340 }, pvUci: ["c4d3", "e1d2"] },
        { score: { type: "cp", value: 0 }, pvUci: ["e8d7", "e1d2"] },
      ],
    });

    const facts = await explainMove(move, makeStubEngine());
    const roundTripped = JSON.parse(JSON.stringify(facts)) as ExplanationFacts;
    expect(roundTripped).toEqual(facts);
  });
});
