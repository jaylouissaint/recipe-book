// SVG stand-ins for the stickers in the book. Decorative only. Colors are tokens (globals.css).

type Props = { className?: string };

export function RollingPin({ className }: Props) {
  return (
    <svg aria-hidden viewBox="0 0 120 24" className={className}>
      <rect x="2" y="9" width="22" height="6" rx="3" fill="var(--sticker-mint)" />
      <rect x="96" y="9" width="22" height="6" rx="3" fill="var(--sticker-mint)" />
      <rect x="22" y="3" width="76" height="18" rx="5" fill="var(--tab-orange)" />
      <rect x="26" y="6" width="68" height="3" rx="1.5" fill="var(--surface)" opacity="0.35" />
    </svg>
  );
}

export function WhiskAndSpoon({ className }: Props) {
  return (
    <svg aria-hidden viewBox="0 0 110 100" className={className}>
      {/* spoon */}
      <ellipse cx="62" cy="22" rx="11" ry="14" transform="rotate(35 62 22)" fill="var(--sticker-blue)" />
      <path d="M55 32 L14 90" stroke="var(--sticker-blue)" strokeWidth="6" strokeLinecap="round" />
      {/* whisk */}
      <g transform="rotate(-30 70 50)" fill="none" stroke="var(--sticker-green)" strokeWidth="2">
        <path d="M70 6 C54 20, 58 44, 70 56 C82 44, 86 20, 70 6 Z" />
        <path d="M70 6 C62 22, 64 42, 70 56 C76 42, 78 22, 70 6" />
        <path d="M70 6 L70 56" />
      </g>
      <path d="M85 74 L96 92" stroke="var(--tab-orange)" strokeWidth="7" strokeLinecap="round" />
    </svg>
  );
}

export function PlateSetting({ className }: Props) {
  return (
    <svg aria-hidden viewBox="0 0 120 64" className={className}>
      {/* knife */}
      <rect x="6" y="4" width="7" height="56" rx="3.5" fill="var(--steel)" />
      {/* plate */}
      <circle cx="54" cy="32" r="26" fill="var(--tab-mustard)" />
      <circle cx="54" cy="32" r="17" fill="none" stroke="var(--surface)" strokeOpacity="0.55" strokeWidth="2" />
      {/* fork and spoon */}
      <rect x="88" y="22" width="5" height="38" rx="2.5" fill="var(--steel)" />
      <path d="M84 6 v14 a6 6 0 0 0 13 0 V6" fill="none" stroke="var(--steel)" strokeWidth="3" />
      <rect x="106" y="24" width="5" height="36" rx="2.5" fill="var(--steel)" />
      <ellipse cx="108.5" cy="15" rx="6" ry="10" fill="var(--steel)" />
    </svg>
  );
}

// The wooden spoon and whisk from the Home Screen icon (src/app/icon.svg), for the book's cover.
export function SpoonAndWhisk({ className }: Props) {
  return (
    <svg aria-hidden viewBox="0 0 100 100" className={className}>
      <g transform="rotate(-40 50 50)">
        <rect x="46.5" y="40" width="7" height="52" rx="3.5" fill="var(--wood)" />
        <rect x="48.5" y="44" width="1.6" height="44" rx="0.8" fill="var(--wood-dark)" opacity=".6" />
        <ellipse cx="50" cy="27" rx="12.5" ry="17" fill="var(--wood)" />
        <ellipse cx="50" cy="28" rx="8.5" ry="12.5" fill="var(--wood-dark)" />
        <ellipse cx="47" cy="24" rx="3" ry="6" fill="var(--wood-light)" opacity=".7" />
      </g>
      <g transform="rotate(40 50 50)">
        <rect x="46" y="58" width="8" height="34" rx="4" fill="var(--accent)" />
        <rect x="47" y="55" width="6" height="6" rx="1.5" fill="var(--steel)" />
        <g fill="none" stroke="var(--steel)" strokeWidth="2.2">
          <path d="M50 57 C34 44 34 16 50 8 C66 16 66 44 50 57 Z" />
          <path d="M50 57 C41 44 41 18 50 8 C59 18 59 44 50 57" />
          <path d="M50 57 L50 8" />
        </g>
      </g>
    </svg>
  );
}
