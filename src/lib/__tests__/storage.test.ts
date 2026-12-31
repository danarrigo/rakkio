import "fake-indexeddb/auto";
import { beforeEach, describe, expect, it } from "vitest";
import type { ExplanationFacts } from "@/lib/explain";
import { createInitialReview, parsePgnGame, SAMPLE_PGN } from "@/lib/pgn";
import {
  clearAllReviews,
  deleteReview,
  getReview,
  listReviews,
  saveMoveExplanation,
  saveReview,
} from "@/lib/storage";

describe("IndexedDB review storage", () => {
  beforeEach(async () => {
    await clearAllReviews();
  });

  it("saves, reads, lists newest-first, updates without duplicates, and deletes reviews", async () => {
    const first = createInitialReview(parsePgnGame("1. e4 e5 2. Nf3 Nc6"));
    first.analyzedAt = 1000;
    first.status = "complete";

    const second = createInitialReview(parsePgnGame(SAMPLE_PGN));
    second.analyzedAt = 2000;
    second.status = "complete";

    await saveReview(first);
    await saveReview(second);

    const loaded = await getReview(second.id);
    expect(loaded?.metadata.white).toBe("Paul Morphy");

    const all = await listReviews();
    expect(all.map((r) => r.id)).toEqual([second.id, first.id]);

    const updatedFirst = { ...first, analyzedAt: 3000 };
    await saveReview(updatedFirst);

    const afterUpdate = await listReviews();
    expect(afterUpdate).toHaveLength(2);
    expect(afterUpdate[0].id).toBe(first.id);

    await deleteReview(second.id);
    const afterDelete = await listReviews();
    expect(afterDelete.map((r) => r.id)).toEqual([first.id]);
  });

  it("persists per-ply explanations and preserves backward compatibility with Step 1 reviews", async () => {
    const legacyReview = createInitialReview(parsePgnGame(SAMPLE_PGN));
    legacyReview.status = "complete";
    await saveReview(legacyReview);

    const loadedLegacy = await getReview(legacyReview.id);
    expect(loadedLegacy).not.toBeNull();
    expect(loadedLegacy?.moves[0].explanation).toBeUndefined();

    const sampleExplanation: ExplanationFacts = {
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
        startFen: legacyReview.moves[17].fenBefore,
        score: { type: "cp", value: 220 },
        movesUci: ["e7c7"],
        movesSan: ["Qc7"],
      },
      refutationLine: {
        startFen: legacyReview.moves[17].fenAfter,
        score: { type: "cp", value: 360 },
        movesUci: ["c3b5"],
        movesSan: ["Nxb5"],
      },
      sentence: "9... b5 drops 9.5 win-chance points (+2.2 to +3.6) against Nxb5. Qc7 was better.",
      computedAt: 12345,
      durationMs: 250,
    };

    const updated = await saveMoveExplanation(legacyReview.id, 18, sampleExplanation);
    expect(updated?.moves[17].explanation?.sentence).toBe(sampleExplanation.sentence);

    const reloaded = await getReview(legacyReview.id);
    expect(reloaded?.moves[17].explanation).toEqual(sampleExplanation);
    expect(reloaded?.moves[0].explanation).toBeUndefined();
  });
});
