/*
 * Table headers, light and dark (UI audit H7, 10 Nov 2026). The dark theme
 * once clipped the pinned "Actions" header to "ction" because a padding rule
 * was written for the light theme only. This walks every page-level table in
 * both themes and fails when any header label is cut, or when a sort, filter
 * or row-menu control has a hit area under 24px (H4).
 *
 * Needs the dev server on :3006 and Playwright with system Chrome:
 *   PLAYWRIGHT=/path/to/node_modules/playwright node tests/table-headers-browser.cjs
 */
const { chromium } = require(
  process.env.PLAYWRIGHT || "/tmp/aia-playwright/node_modules/playwright"
);
const assert = require("node:assert/strict");

const BASE = process.env.BASE_URL || "http://localhost:3006";
const PAGES = [
  "/inbox",
  "/inbox?module=AP",
  "/inbox?module=AR",
  "/inbox?module=JV",
  "/inbox?module=BANK",
  "/inbox?module=COA",
  "/inbox?module=INV",
];

const audit = () => {
  const cut = [];
  const small = [];
  for (const th of document.querySelectorAll("main th")) {
    for (const el of th.querySelectorAll("span, th")) {
      if (el.children.length || !el.textContent.trim()) continue;
      if (el.clientWidth > 0 && el.scrollWidth > el.clientWidth + 1)
        cut.push(el.textContent.trim());
    }
    if (!th.children.length && th.scrollWidth > th.clientWidth + 1)
      cut.push(th.textContent.trim());
  }
  const controls = document.querySelectorAll(
    'main th button, main td button[aria-label^="Actions"], main td button[aria-label^="More"], main td button[aria-label^="Expand"]'
  );
  for (const el of controls) {
    const r = el.getBoundingClientRect();
    if (!r.width) continue;
    let w = r.width;
    let h = r.height;
    const c = getComputedStyle(el, "::before");
    if (c.content !== "none" && c.position === "absolute") {
      w = Math.max(w, r.width - (parseFloat(c.left) || 0) - (parseFloat(c.right) || 0));
      h = Math.max(h, r.height - (parseFloat(c.top) || 0) - (parseFloat(c.bottom) || 0));
    }
    if (w < 24 || h < 24)
      small.push(`${el.getAttribute("aria-label") || el.textContent} ${Math.round(w)}x${Math.round(h)}`);
  }
  // The table's frame must paint above the sticky header, or the table has
  // no top border (10 Nov 2026: the frame layer sat under the opaque thead).
  let frameHidden = false;
  const frame = document.querySelector('[data-slot="table-viewport-frame"]');
  if (frame) {
    const r = frame.getBoundingClientRect();
    frame.style.pointerEvents = "auto";
    const hit = document.elementFromPoint(r.left + r.width / 2, r.top);
    frame.style.pointerEvents = "";
    frameHidden = hit !== frame;
  }
  return { cut, small, frameHidden };
};

(async () => {
  const browser = await chromium.launch({ channel: "chrome", headless: true });
  const failures = [];
  try {
    for (const theme of ["light", "dark"]) {
      const page = await browser.newPage({
        viewport: { width: 1440, height: 900 },
        reducedMotion: "reduce",
      });
      await page.addInitScript((t) => {
        try {
          localStorage.setItem("aia-theme", t);
        } catch (e) {}
      }, theme);
      for (const path of PAGES) {
        await page.goto(BASE + path, { waitUntil: "networkidle" }).catch(() => {});
        await page.waitForTimeout(1200);
        const { cut, small, frameHidden } = await page.evaluate(audit);
        if (frameHidden) failures.push(`${theme} ${path}: table frame top edge is covered`);
        if (cut.length) failures.push(`${theme} ${path}: header cut: ${cut.join(", ")}`);
        if (small.length) failures.push(`${theme} ${path}: under 24px: ${small.join(", ")}`);
      }
      await page.close();
    }
  } finally {
    await browser.close();
  }
  assert.deepEqual(failures, [], failures.join("\n"));
  console.log("Table headers: no label cut, no control under 24px, top border in view, light and dark.");
})();
