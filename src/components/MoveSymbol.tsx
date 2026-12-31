import type { MoveLabel } from "@/lib/types";
import { BADGE_INK, LABEL_META } from "@/lib/labels";

interface MoveSymbolProps {
  label: MoveLabel;
  size?: "sm" | "md" | "board";
  decorative?: boolean;
}

const SIZE_CLASSES: Record<NonNullable<MoveSymbolProps["size"]>, string> = {
  sm: "h-[18px] w-[18px]",
  md: "h-5 w-5",
  board: "h-6 w-6 shadow-[0_2px_6px_rgba(0,0,0,0.28)] ring-2 ring-white/95",
};

function renderGlyph(label: MoveLabel) {
  switch (label) {
    case "book":
      return (
        <path
          d="M5.5 7.5c2-.8 4.2-.8 6 .4 1.8-1.2 4-1.2 6-.4v9.2c-2-.8-4.2-.7-6 .5-1.8-1.2-4-1.3-6-.5V7.5zm6 .4v9.3"
          fill="none"
          stroke={BADGE_INK}
          strokeWidth="2"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
      );
    case "best":
      return (
        <path
          d="M12 4.6l2.15 4.45 4.9.68-3.57 3.43.86 4.89L12 15.7l-4.34 2.35.86-4.89-3.57-3.43 4.9-.68L12 4.6z"
          fill={BADGE_INK}
        />
      );
    case "good":
      return (
        <path
          d="M6.8 12.6l3.4 3.4 7-7.4"
          fill="none"
          stroke={BADGE_INK}
          strokeWidth="2.6"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
      );
    case "great":
      return (
        <text
          x="12"
          y="12.5"
          textAnchor="middle"
          dominantBaseline="central"
          fill={BADGE_INK}
          fontSize="15.5"
          fontWeight="800"
          fontFamily="var(--font-sans), ui-sans-serif, system-ui, sans-serif"
        >
          !
        </text>
      );
    case "meh":
      return (
        <text
          x="12"
          y="12.5"
          textAnchor="middle"
          dominantBaseline="central"
          fill={BADGE_INK}
          fontSize="11.5"
          fontWeight="800"
          letterSpacing="-0.5"
          fontFamily="var(--font-sans), ui-sans-serif, system-ui, sans-serif"
        >
          ?!
        </text>
      );
    case "bad":
      return (
        <text
          x="12"
          y="12.5"
          textAnchor="middle"
          dominantBaseline="central"
          fill={BADGE_INK}
          fontSize="15"
          fontWeight="800"
          fontFamily="var(--font-sans), ui-sans-serif, system-ui, sans-serif"
        >
          ?
        </text>
      );
    case "blunder":
      return (
        <text
          x="12"
          y="12.5"
          textAnchor="middle"
          dominantBaseline="central"
          fill={BADGE_INK}
          fontSize="11.5"
          fontWeight="800"
          letterSpacing="-0.7"
          fontFamily="var(--font-sans), ui-sans-serif, system-ui, sans-serif"
        >
          ??
        </text>
      );
  }
}

export function MoveSymbol({
  label,
  size = "sm",
  decorative = false,
}: MoveSymbolProps) {
  const meta = LABEL_META[label];

  return (
    <span
      title={meta.display}
      aria-label={decorative ? undefined : meta.display}
      aria-hidden={decorative || undefined}
      className={`inline-flex shrink-0 items-center justify-center rounded-full select-none ${SIZE_CLASSES[size]}`}
      style={{ backgroundColor: meta.color }}
    >
      <svg viewBox="0 0 24 24" className="h-full w-full" aria-hidden="true">
        {renderGlyph(label)}
      </svg>
    </span>
  );
}
