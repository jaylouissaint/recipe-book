import type { NextConfig } from "next";
import { PHASE_DEVELOPMENT_SERVER } from "next/constants";

// Security headers (docs/UI_AUDIT.md batch 7), on every response of the production site. Here
// rather than in vercel.json so `next start` serves them too: the production build and
// `npm run check:ui` test exactly what Vercel sends. Not in development, where Next needs eval.
//
// - Scripts only from the site itself. 'unsafe-inline' is for the small scripts Next.js writes
//   into each page (and the menu-position script in layout.tsx); nonces would make every page
//   render on each visit, losing the cached pages that keep tabs instant and work offline.
// - Network calls only to the site and the project's Supabase (data, Realtime, Storage).
// - Pictures from the site, Supabase, and any https site: recipe sites' photos show on the writing
//   page during Save from the web (pictures can't run code). blob: and data: for local previews.
// - Fonts from the site only: next/font copies the Google Fonts in at build time.
// - The service worker (public/sw.js) is the site's own; blob: frames show a chosen PDF.
// - Nobody can put the site in a frame; no camera, microphone, location, payment or USB. Keeping
//   the screen awake (Start Cooking) stays allowed; choosing a photo uses the system picker.
function securityHeaders() {
  const supabase = process.env.NEXT_PUBLIC_SUPABASE_URL ? new URL(process.env.NEXT_PUBLIC_SUPABASE_URL).origin : "";
  const realtime = supabase.replace(/^http/, "ws");
  const csp = [
    "default-src 'self'",
    "script-src 'self' 'unsafe-inline'",
    "style-src 'self' 'unsafe-inline'",
    `img-src 'self' data: blob: https: ${supabase}`,
    "font-src 'self'",
    `connect-src 'self' ${supabase} ${realtime}`,
    "worker-src 'self'",
    "manifest-src 'self'",
    "frame-src 'self' blob:",
    "object-src 'none'",
    "base-uri 'self'",
    "form-action 'self'",
    "frame-ancestors 'none'",
  ].join("; ");
  return [
    { key: "Content-Security-Policy", value: csp },
    { key: "X-Frame-Options", value: "DENY" },
    { key: "X-Content-Type-Options", value: "nosniff" },
    { key: "Referrer-Policy", value: "strict-origin-when-cross-origin" },
    { key: "Permissions-Policy", value: "camera=(), microphone=(), geolocation=(), payment=(), usb=()" },
  ];
}

export default function config(phase: string): NextConfig {
  return {
    async headers() {
      return phase === PHASE_DEVELOPMENT_SERVER ? [] : [{ source: "/:path*", headers: securityHeaders() }];
    },
  };
}
