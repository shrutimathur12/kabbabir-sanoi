interface MeteorMarkProps {
  compact?: boolean;
  className?: string;
}

export function MeteorMark({ compact = false, className = "" }: MeteorMarkProps) {
  return (
    <svg
      className={`${compact ? "size-7" : "size-8 sm:size-9"} ${className}`.trim()}
      viewBox="0 0 48 48"
      aria-hidden="true"
      fill="none"
    >
      <path d="M7 41 19 18 41 7 30 29 7 41Z" fill="currentColor" opacity="0.18" />
      <path d="m8 40 18-11L40 8 29 21 8 40Z" fill="currentColor" />
      <path d="m18 31 11-10 4 4-15 6Z" fill="#070809" opacity="0.92" />
      <path d="M5 26 19 19M10 34l12-9" stroke="currentColor" strokeWidth="2" />
    </svg>
  );
}
