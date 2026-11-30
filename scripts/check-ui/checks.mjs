// The checks run inside each page (page.evaluate), so this function must stay self-contained.
// Returns { failures, warnings }, each a list of { check, detail }.
//
// - sideways-scroll: the page is wider than the window.
// - contrast: visible text under 4.5:1 (3:1 for large text: 24px, or 18.66px bold), placeholders
//   included. Disabled controls are exempt (WCAG). Text over a photo is skipped.
// - wrapped: a button, toggle, status label, date or anything marked .nowrap runs onto two lines.
//   Rows that are allowed to wrap (a long recipe title in a list, a card-shaped button) carry
//   data-wrap="ok"; anything marked .nowrap inside one is still checked.
// - loading: a placeholder (aria-busy="true" or .skeleton) is still showing.
// - error-banner: a role="alert" message is showing.
// - inner-scroll (warning): a panel scrolls sideways inside itself.
export function pageChecks() {
  const failures = [];
  const warnings = [];
  const W = document.documentElement.clientWidth;

  const canvas = document.createElement("canvas");
  canvas.width = canvas.height = 1;
  const ctx = canvas.getContext("2d", { willReadFrequently: true });
  // Any CSS color (hex, rgb, oklab, color-mix…) as [r, g, b, a 0–1], by painting it.
  const rgba = (css) => {
    ctx.clearRect(0, 0, 1, 1);
    ctx.fillStyle = "rgba(0,0,0,0)";
    ctx.fillStyle = css;
    ctx.fillRect(0, 0, 1, 1);
    const [r, g, b, a] = ctx.getImageData(0, 0, 1, 1).data;
    return [r, g, b, a / 255];
  };
  const over = (top, bottom) => [0, 1, 2].map((i) => top[i] * top[3] + bottom[i] * (1 - top[3]));
  const lum = (c) =>
    c
      .map((v) => v / 255)
      .map((v) => (v <= 0.03928 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4))
      .reduce((s, v, i) => s + v * [0.2126, 0.7152, 0.0722][i], 0);
  const ratio = (a, b) => {
    const [hi, lo] = [lum(a), lum(b)].sort((x, y) => y - x);
    return (hi + 0.05) / (lo + 0.05);
  };

  const describe = (el) => {
    const cls = typeof el.className === "string" ? el.className.split(/\s+/).slice(0, 3).join(".") : "";
    const text = (el.innerText || el.getAttribute("aria-label") || el.placeholder || "").trim().replace(/\s+/g, " ").slice(0, 40);
    return `<${el.tagName.toLowerCase()}${cls ? "." + cls : ""}>${text ? ` "${text}"` : ""}`;
  };
  const visible = (el) =>
    el.checkVisibility?.({ opacityProperty: true, visibilityProperty: true }) ?? el.getClientRects().length > 0;
  const srOnly = (el) => {
    for (let e = el; e && e !== document.body; e = e.parentElement) {
      const r = e.getBoundingClientRect();
      const cs = getComputedStyle(e);
      if ((r.width <= 1 && r.height <= 1) || cs.clip === "rect(0px, 0px, 0px, 0px)" || cs.clipPath === "inset(50%)") return true;
    }
    return false;
  };
  const disabled = (el) => Boolean(el.closest("button:disabled, input:disabled, textarea:disabled, fieldset:disabled, [aria-disabled='true']"));

  // The color behind an element: its own and its ancestors' backgrounds stacked, null over a photo.
  const background = (el) => {
    const layers = [];
    for (let e = el; e; e = e.parentElement) {
      const cs = getComputedStyle(e);
      if (/url\(/.test(cs.backgroundImage)) return null;
      if (e.tagName === "IMG" || e.tagName === "VIDEO") return null;
      const c = rgba(cs.backgroundColor);
      if (c[3] > 0) {
        layers.push(c);
        if (c[3] >= 1) break;
      }
    }
    let base = [255, 255, 255];
    for (const c of layers.reverse()) base = over(c, base);
    return base;
  };
  const opacity = (el) => {
    let o = 1;
    for (let e = el; e; e = e.parentElement) o *= parseFloat(getComputedStyle(e).opacity);
    return o;
  };

  // ---- sideways scroll
  const pageWidth = document.documentElement.scrollWidth;
  if (pageWidth > W + 1) {
    const contained = (el) => {
      for (let e = el.parentElement; e && e !== document.body; e = e.parentElement) {
        if (/auto|scroll|hidden|clip/.test(getComputedStyle(e).overflowX)) return true;
      }
      return false;
    };
    const culprits = [...document.body.querySelectorAll("*")]
      .filter((el) => el.getBoundingClientRect().right > W + 1 && visible(el) && !contained(el))
      .filter((el, _, all) => !all.some((o) => o !== el && el.contains(o)))
      .slice(0, 3)
      .map(describe);
    failures.push({ check: "sideways-scroll", detail: `page is ${pageWidth}px wide in a ${W}px window: ${culprits.join(", ")}` });
  }

  // ---- contrast
  const seen = new Set();
  const contrast = (el, color, size, weight, label) => {
    const bg = background(el);
    if (!bg) return;
    const fg = rgba(color);
    fg[3] *= opacity(el);
    const shown = over(fg, bg);
    const r = ratio(shown, bg);
    const large = size >= 24 || (size >= 18.66 && weight >= 700);
    const need = large ? 3 : 4.5;
    if (r + 0.005 < need) {
      const key = `${label}|${shown.map(Math.round)}|${bg.map(Math.round)}`;
      if (seen.has(key)) return;
      seen.add(key);
      const hex = (c) => "#" + c.map((v) => Math.round(v).toString(16).padStart(2, "0")).join("");
      failures.push({ check: "contrast", detail: `${r.toFixed(2)}:1 (needs ${need}) ${label} ${hex(shown)} on ${hex(bg)}` });
    }
  };
  for (const el of document.body.querySelectorAll("*")) {
    if (el.closest("svg, canvas, script, style, noscript")) continue;
    const ownText = [...el.childNodes].some((n) => n.nodeType === 3 && n.textContent.trim());
    if (ownText && visible(el) && !srOnly(el) && !disabled(el)) {
      const cs = getComputedStyle(el);
      contrast(el, cs.color, parseFloat(cs.fontSize), parseInt(cs.fontWeight, 10), describe(el));
    }
    if ((el.tagName === "INPUT" || el.tagName === "TEXTAREA") && el.placeholder && !el.value && visible(el) && !disabled(el)) {
      const ph = getComputedStyle(el, "::placeholder");
      contrast(el, ph.color, parseFloat(ph.fontSize), parseInt(ph.fontWeight, 10), `placeholder of ${describe(el)}`);
    }
  }

  // ---- labels, buttons, dates and amounts on one line
  const lines = (el) => {
    const rects = [];
    const walker = document.createTreeWalker(el, NodeFilter.SHOW_TEXT);
    for (let n = walker.nextNode(); n; n = walker.nextNode()) {
      if (!n.textContent.trim() || srOnly(n.parentElement) || !visible(n.parentElement)) continue;
      const range = document.createRange();
      range.selectNodeContents(n);
      rects.push(...[...range.getClientRects()].filter((r) => r.width > 0));
    }
    rects.sort((a, b) => a.top - b.top);
    let count = 0;
    let bottom = -Infinity;
    for (const r of rects) {
      if (r.top >= bottom - 2) {
        count++;
        bottom = r.bottom;
      } else bottom = Math.max(bottom, r.bottom);
    }
    return count;
  };
  const oneLine = 'button, [role="button"], [role="radio"], [role="tab"], summary, time, .btn, .nowrap, [data-nowrap]';
  for (const el of document.body.querySelectorAll(oneLine)) {
    if ((el.closest('[data-wrap="ok"]') && !el.matches(".nowrap, [data-nowrap]")) || !visible(el) || srOnly(el)) continue;
    if (lines(el) > 1) failures.push({ check: "wrapped", detail: describe(el) });
  }

  // ---- placeholders that never finished, and error messages
  for (const el of document.querySelectorAll('[aria-busy="true"], .skeleton')) {
    if (visible(el)) failures.push({ check: "loading", detail: `still loading: ${describe(el)}` });
  }
  for (const el of document.querySelectorAll('[role="alert"]')) {
    if (visible(el) && el.textContent.trim()) failures.push({ check: "error-banner", detail: describe(el) });
  }

  // ---- panels scrolling sideways inside themselves
  for (const el of document.body.querySelectorAll("*")) {
    const cs = getComputedStyle(el);
    if (/auto|scroll/.test(cs.overflowX) && el.scrollWidth > el.clientWidth + 1 && visible(el) && !el.closest("[data-scroll-row]")) {
      warnings.push({ check: "inner-scroll", detail: describe(el) });
    }
  }

  return { failures, warnings };
}
