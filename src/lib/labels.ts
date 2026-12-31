import type { MoveLabel } from "./types";

export interface LabelMeta {
  label: MoveLabel;
  display: string;
  color: string;
}

export const BADGE_INK = "#111317";

export const LABEL_META: Record<MoveLabel, LabelMeta> = {
  book: { label: "book", display: "Book", color: "#d3a87a" },
  best: { label: "best", display: "Best", color: "#4fd18b" },
  great: { label: "great", display: "Great", color: "#94acff" },
  good: { label: "good", display: "Good", color: "#5fc8d4" },
  meh: { label: "meh", display: "Meh", color: "#f0d24f" },
  bad: { label: "bad", display: "Bad", color: "#ff9b4a" },
  blunder: { label: "blunder", display: "Blunder", color: "#ff7b73" },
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
