import { useId } from "react";

// Wire binding: one ring repeated down the whole height of the page, however long it is.
// Decorative only. Drawn with the paper and ring tokens (globals.css).

// `ringHeight` scales the rings with the page (the book view); the writing page uses the default.
export default function Spiral({ className = "", ringHeight = 18 }: { className?: string; ringHeight?: number }) {
  const id = `spiral-${useId().replace(/[^a-zA-Z0-9]/g, "")}`;
  const width = (ringHeight * 40) / 18;
  if (!(ringHeight > 0)) return null; // the book view's first measurement, before it has a size
  return (
    <div aria-hidden className={`no-print pointer-events-none absolute ${className}`}>
      <svg width={width} height="100%" className="block">
        <defs>
          <pattern id={id} width={width} height={ringHeight} patternUnits="userSpaceOnUse" viewBox="0 0 40 18">
            <circle cx="30" cy="12" r="2.5" fill="var(--paper)" />
            <path d="M30 12 C 22 3, 4 3, 4 10" stroke="var(--ring)" strokeWidth="3" fill="none" strokeLinecap="round" />
            <path d="M4 10 C 4 16, 18 17, 26 13" stroke="var(--ring)" strokeOpacity="0.6" strokeWidth="3" fill="none" strokeLinecap="round" />
          </pattern>
        </defs>
        <rect width="100%" height="100%" fill={`url(#${id})`} />
      </svg>
    </div>
  );
}
