import type { EngineAnalyzer } from "../stockfish-client";
import type { MoveAnalysis, MoveLabel, PositionEval } from "../types";
import { uciLineToSan } from "../uci";
import { scoreToWinChanceWhite, winChanceForSide } from "../win-chance";
import { playUciLine } from "./board-utils";
import { verifyTacticCounterfactual } from "./counterfactual";
import { findRealGameFollowUp } from "./follow-up";
import { analyzePositionalMistake } from "./positional";
import { renderExplanationSentence } from "./sentence";
import { computeMaterialGainCp, detectTacticCandidates } from "./tactics";
import type {
  CounterfactualProof,
  ExplanationFacts,
  ExplanationPattern,
  LinePreview,
  MistakeLabel,
  PositionalDiff,
  TacticDetail,
} from "./types";

export * from "./types";
export { previewFenAtStep } from "./positional";
export { renderExplanationSentence } from "./sentence";

export function isExplainableLabel(label: MoveLabel | null): label is MistakeLabel {
  return label === "meh" || label === "bad" || label === "blunder";
}

export function isExplainableMove(move: MoveAnalysis | null): move is MoveAnalysis {
  return Boolean(
    move &&
      isExplainableLabel(move.label) &&
      move.evalBefore &&
      move.evalAfter &&
      move.evalBefore.lines.length > 0
  );
}

export function buildImmediateLines(move: MoveAnalysis): {
  bestLine: LinePreview;
  refutationLine: LinePreview;
} {
  const bestEngineLine = move.evalBefore?.lines[0];
  const refEngineLine = move.evalAfter?.lines[0];

  const bestUci = bestEngineLine?.pvUci ?? [];
  const bestSan =
    bestEngineLine?.pvSan && bestEngineLine.pvSan.length === bestUci.length
      ? bestEngineLine.pvSan
      : uciLineToSan(move.fenBefore, bestUci, Math.max(12, bestUci.length));

  const refUci = refEngineLine?.pvUci ?? [];
  const refSan =
    refEngineLine?.pvSan && refEngineLine.pvSan.length === refUci.length
      ? refEngineLine.pvSan
      : uciLineToSan(move.fenAfter, refUci, Math.max(12, refUci.length));

  return {
    bestLine: {
      startFen: move.fenBefore,
      score: bestEngineLine?.score ?? move.evalBefore?.score ?? { type: "cp", value: 0 },
      movesUci: bestUci,
      movesSan: bestSan,
    },
    refutationLine: {
      startFen: move.fenAfter,
      score: refEngineLine?.score ?? move.evalAfter?.score ?? { type: "cp", value: 0 },
      movesUci: refUci,
      movesSan: refSan,
    },
  };
}

export interface ExplainMoveOptions {
  moves?: MoveAnalysis[];
  counterfactualDepth?: number;
  counterfactualMovetimeMs?: number;
  rolloutPlies?: number;
  rolloutDepth?: number;
  rolloutMovetimeMs?: number;
  skipPositionalRollout?: boolean;
  signal?: AbortSignal;
}

export async function explainMove(
  move: MoveAnalysis,
  engine: EngineAnalyzer,
  options: ExplainMoveOptions = {}
): Promise<ExplanationFacts> {
  const startedAt = Date.now();
  const label: MistakeLabel = isExplainableLabel(move.label) ? move.label : "meh";

  let evalBefore: PositionEval | null = move.evalBefore;
  let evalAfter: PositionEval | null = move.evalAfter;

  if (!evalBefore) {
    evalBefore = await engine.analyzePosition(move.fenBefore, {
      depth: 13,
      movetimeMs: 400,
      multiPv: 3,
      signal: options.signal,
    });
  }
  if (!evalAfter) {
    evalAfter = await engine.analyzePosition(move.fenAfter, {
      depth: 13,
      movetimeMs: 400,
      multiPv: 3,
      signal: options.signal,
    });
  }

  const safeEvalBefore: PositionEval = evalBefore ?? {
    depth: 0,
    score: { type: "cp", value: 0 },
    winChanceWhite: 50,
    lines: [],
  };
  const safeEvalAfter: PositionEval = evalAfter ?? {
    depth: 0,
    score: { type: "cp", value: 0 },
    winChanceWhite: 50,
    lines: [],
  };

  const winChanceBefore =
    move.winChanceBefore ??
    round2(winChanceForSide(scoreToWinChanceWhite(safeEvalBefore.score), move.color));
  const winChanceAfter =
    move.winChanceAfter ??
    round2(winChanceForSide(scoreToWinChanceWhite(safeEvalAfter.score), move.color));
  const winChanceLost =
    move.winChanceLost ?? round2(Math.max(0, winChanceBefore - winChanceAfter));

  const bestEngineLine = safeEvalBefore.lines[0];
  const refEngineLine = safeEvalAfter.lines[0];

  const initialBestUci = bestEngineLine?.pvUci ?? [];
  const initialRefUci = refEngineLine?.pvUci ?? [];

  let bestSteps = playUciLine(move.fenBefore, initialBestUci, 20);
  let refutationSteps = playUciLine(move.fenAfter, initialRefUci, 20);

  const candidates = detectTacticCandidates({
    move,
    evalBefore: safeEvalBefore,
    evalAfter: safeEvalAfter,
    refutationSteps,
    bestSteps,
  });

  let verifiedTactic: TacticDetail | undefined;
  let counterfactual: CounterfactualProof | undefined;

  for (const candidate of candidates) {
    const proof = await verifyTacticCounterfactual({
      move,
      evalAfter: safeEvalAfter,
      tactic: candidate,
      winChanceBefore,
      winChanceAfter,
      winChanceLost,
      engine,
      options: {
        depth: options.counterfactualDepth ?? 11,
        movetimeMs: options.counterfactualMovetimeMs ?? 260,
        signal: options.signal,
      },
    });

    counterfactual = proof;
    if (proof.verified) {
      verifiedTactic = candidate;
      break;
    }
  }

  let positional: PositionalDiff | undefined;

  if (!verifiedTactic && !options.skipPositionalRollout) {
    const rollout = await analyzePositionalMistake({
      move,
      initialRefutationPvUci: initialRefUci,
      initialBestPvUci: initialBestUci,
      engine,
      options: {
        targetPlies: options.rolloutPlies ?? 20,
        depth: options.rolloutDepth ?? 10,
        movetimeMs: options.rolloutMovetimeMs ?? 200,
        signal: options.signal,
      },
    });
    if (rollout.playedSteps.length > refutationSteps.length) {
      refutationSteps = rollout.playedSteps;
    }
    if (rollout.bestSteps.length > bestSteps.length) {
      bestSteps = rollout.bestSteps;
    }
    if (rollout.diff) {
      positional = rollout.diff;
    }
  }

  const pattern: ExplanationPattern = verifiedTactic
    ? verifiedTactic.kind
    : positional
    ? "positional"
    : "eval_swing";
  const verified = Boolean(verifiedTactic || positional);

  const bestMoveUci = bestEngineLine?.bestMoveUci ?? bestSteps[0]?.uci ?? move.uci;
  const bestMoveSan = bestEngineLine?.bestMoveSan ?? bestSteps[0]?.san ?? move.san;
  const refutationMoveUci = refutationSteps[0]?.uci ?? refEngineLine?.bestMoveUci ?? null;
  const refutationMoveSan = refutationSteps[0]?.san ?? refEngineLine?.bestMoveSan ?? null;

  const materialGainCp = verifiedTactic
    ? verifiedTactic.materialGainCp
    : positional
    ? positional.materialDeltaCp
    : computeMaterialGainCp(move, refutationSteps, bestSteps);

  const mistakeIndex = options.moves
    ? options.moves.findIndex((m) => m.ply === move.ply)
    : -1;
  const followUp =
    options.moves && mistakeIndex !== -1
      ? findRealGameFollowUp({
          moves: options.moves,
          mistakeIndex,
          refutationMoveUci,
          tactic: verifiedTactic,
          positional,
        })
      : undefined;

  const bestLine: LinePreview = {
    startFen: move.fenBefore,
    score: bestEngineLine?.score ?? safeEvalBefore.score,
    movesUci: bestSteps.map((s) => s.uci),
    movesSan: bestSteps.map((s) => s.san),
  };

  const refutationLine: LinePreview = {
    startFen: move.fenAfter,
    score: refEngineLine?.score ?? safeEvalAfter.score,
    movesUci: refutationSteps.map((s) => s.uci),
    movesSan: refutationSteps.map((s) => s.san),
  };

  const baseFacts: Omit<ExplanationFacts, "sentence" | "followUpSentence"> = {
    version: 1,
    ply: move.ply,
    moveNumber: move.moveNumber,
    color: move.color,
    playedMoveSan: move.san,
    playedMoveUci: move.uci,
    bestMoveSan,
    bestMoveUci,
    label,
    pattern,
    verified,
    winChanceBefore,
    winChanceAfter,
    winChanceLost,
    evalBefore: safeEvalBefore.score,
    evalAfter: safeEvalAfter.score,
    materialGainCp,
    refutationMoveSan,
    refutationMoveUci,
    bestLine,
    refutationLine,
    ...(verifiedTactic ? { tactic: verifiedTactic } : {}),
    ...(counterfactual ? { counterfactual } : {}),
    ...(positional ? { positional } : {}),
    ...(followUp ? { followUp } : {}),
    computedAt: Date.now(),
    durationMs: Date.now() - startedAt,
  };

  const sentence = renderExplanationSentence(baseFacts);

  return {
    ...baseFacts,
    sentence,
    ...(followUp ? { followUpSentence: followUp.sentence } : {}),
  };
}

function round2(n: number): number {
  return Math.round(n * 100) / 100;
}
