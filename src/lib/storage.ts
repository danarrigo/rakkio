import type { ExplanationFacts } from "./explain/types";
import type { GameReview } from "./types";

const DB_NAME = "rakkio-reviews";
const DB_VERSION = 1;
const STORE_NAME = "reviews";

function hasIndexedDB(): boolean {
  return typeof indexedDB !== "undefined";
}

function openDatabase(): Promise<IDBDatabase> {
  return new Promise((resolve, reject) => {
    if (!hasIndexedDB()) {
      reject(new Error("IndexedDB is not available in this environment."));
      return;
    }

    const request = indexedDB.open(DB_NAME, DB_VERSION);

    request.onupgradeneeded = () => {
      const db = request.result;
      if (!db.objectStoreNames.contains(STORE_NAME)) {
        const store = db.createObjectStore(STORE_NAME, { keyPath: "id" });
        store.createIndex("analyzedAt", "analyzedAt", { unique: false });
      }
    };

    request.onsuccess = () => resolve(request.result);
    request.onerror = () => reject(request.error ?? new Error("Failed to open IndexedDB."));
  });
}

export async function saveReview(review: GameReview): Promise<void> {
  if (!hasIndexedDB()) return;
  const db = await openDatabase();
  try {
    await new Promise<void>((resolve, reject) => {
      const tx = db.transaction(STORE_NAME, "readwrite");
      tx.objectStore(STORE_NAME).put(review);
      tx.oncomplete = () => resolve();
      tx.onerror = () => reject(tx.error ?? new Error("Failed to save review."));
    });
  } finally {
    db.close();
  }
}

export async function saveMoveExplanation(
  reviewId: string,
  ply: number,
  explanation: ExplanationFacts
): Promise<GameReview | null> {
  if (!hasIndexedDB()) return null;
  const existing = await getReview(reviewId);
  if (!existing) return null;
  const idx = existing.moves.findIndex((m) => m.ply === ply);
  if (idx === -1) return null;

  const updatedMoves = existing.moves.slice();
  updatedMoves[idx] = { ...updatedMoves[idx], explanation };
  const updated: GameReview = { ...existing, moves: updatedMoves };
  await saveReview(updated);
  return updated;
}

export async function getReview(id: string): Promise<GameReview | null> {
  if (!hasIndexedDB()) return null;
  const db = await openDatabase();
  try {
    return await new Promise<GameReview | null>((resolve, reject) => {
      const tx = db.transaction(STORE_NAME, "readonly");
      const req = tx.objectStore(STORE_NAME).get(id);
      req.onsuccess = () => resolve((req.result as GameReview | undefined) ?? null);
      req.onerror = () => reject(req.error ?? new Error("Failed to read review."));
    });
  } finally {
    db.close();
  }
}

export async function listReviews(): Promise<GameReview[]> {
  if (!hasIndexedDB()) return [];
  const db = await openDatabase();
  try {
    return await new Promise<GameReview[]>((resolve, reject) => {
      const tx = db.transaction(STORE_NAME, "readonly");
      const req = tx.objectStore(STORE_NAME).getAll();
      req.onsuccess = () => {
        const rows = (req.result as GameReview[]) ?? [];
        rows.sort((a, b) => b.analyzedAt - a.analyzedAt);
        resolve(rows);
      };
      req.onerror = () => reject(req.error ?? new Error("Failed to list reviews."));
    });
  } finally {
    db.close();
  }
}

export async function deleteReview(id: string): Promise<void> {
  if (!hasIndexedDB()) return;
  const db = await openDatabase();
  try {
    await new Promise<void>((resolve, reject) => {
      const tx = db.transaction(STORE_NAME, "readwrite");
      tx.objectStore(STORE_NAME).delete(id);
      tx.oncomplete = () => resolve();
      tx.onerror = () => reject(tx.error ?? new Error("Failed to delete review."));
    });
  } finally {
    db.close();
  }
}

export async function clearAllReviews(): Promise<void> {
  if (!hasIndexedDB()) return;
  const db = await openDatabase();
  try {
    await new Promise<void>((resolve, reject) => {
      const tx = db.transaction(STORE_NAME, "readwrite");
      tx.objectStore(STORE_NAME).clear();
      tx.oncomplete = () => resolve();
      tx.onerror = () => reject(tx.error ?? new Error("Failed to clear reviews."));
    });
  } finally {
    db.close();
  }
}
