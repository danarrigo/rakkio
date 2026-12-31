const PATHS = {
  first: "M7 6v12M17 6l-7 6 7 6V6z",
  previous: "M15 6l-6 6 6 6",
  next: "M9 6l6 6-6 6",
  last: "M17 6v12M7 6l7 6-7 6V6z",
  arrow: "M6 18L18 6M9 6h9v9",
  flip: "M7 4v15M4 7l3-3 3 3M17 20V5M14 17l3 3 3-3",
  trash: "M5 7h14M10 7V4.5h4V7M7 7l1 12.5h8L17 7M10.5 11v5M13.5 11v5",
  check: "M5 12.5l4.5 4.5L19 7.5",
  plus: "M12 5v14M5 12h14",
  stop: "M7 7h10v10H7z",
  alert: "M12 4l9 15.5H3L12 4zM12 10v4.5M12 17v.01",
  rook: "M7 21h10M8.5 18h7M9 18l1-7h4l1 7M8 8h8l-1.5 3h-5L8 8zM8 8V4h2.5v2h3V4H16v4",
} as const;

export function Icon({
  name,
  className = "h-4 w-4",
}: {
  name: keyof typeof PATHS;
  className?: string;
}) {
  return (
    <svg
      viewBox="0 0 24 24"
      className={`shrink-0 ${className}`}
      fill="none"
      stroke="currentColor"
      strokeWidth="1.75"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
    >
      <path d={PATHS[name]} />
    </svg>
  );
}
