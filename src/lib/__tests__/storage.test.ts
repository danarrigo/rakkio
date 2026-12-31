import "fake-indexeddb/auto";
import { beforeEach, describe, expect, it } from "vitest";
import { createInitialReview, parsePgnGame, SAMPLE_PGN } from "@/lib/pgn";
import {
  clearAllReviews,
  deleteReview,
  getReview,
  listReviews,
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
});
