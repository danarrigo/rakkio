import type { MoveLabel } from "./types";

export interface LabelMeta {
  label: MoveLabel;
  display: string;
  color: string;
}

export const BADGE_INK = "#ffffff";

export const LABEL_META: Record<MoveLabel, LabelMeta> = {
  book: { label: "book", display: "Book", color: "#5d4037" },
  best: { label: "best", display: "Best", color: "#157347" },
  great: { label: "great", display: "Great", color: "#1d4ed8" },
  good: { label: "good", display: "Good", color: "#0b657d" },
  meh: { label: "meh", display: "Meh", color: "#785a00" },
  bad: { label: "bad", display: "Bad", color: "#a84400" },
  blunder: { label: "blunder", display: "Blunder", color: "#be123c" },
};

export const LABEL_ORDER: MoveLabel[] = [
  "book",
  "best",
  "great",
  "good",
  "meh",
  "bad",
  "blunder",
];
