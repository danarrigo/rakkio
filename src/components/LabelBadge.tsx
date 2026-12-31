import type { MoveLabel } from "@/lib/types";
import { LABEL_META } from "@/lib/labels";

export function LabelBadge({
  label,
  size = "sm",
}: {
  label: MoveLabel;
  size?: "sm" | "md";
}) {
  const meta = LABEL_META[label];
  return (
    <span
      className={`inline-block shrink-0 rounded border font-sans font-semibold leading-none ${
        size === "md" ? "px-2 py-1 text-sm" : "px-1.5 py-[3px] text-[11px]"
      } ${meta.bgClass} ${meta.textClass} ${meta.borderClass}`}
    >
      {meta.display}
    </span>
  );
}
