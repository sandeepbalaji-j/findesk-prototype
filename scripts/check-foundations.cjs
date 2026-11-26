#!/usr/bin/env node
/*
  Foundations hygiene check (9 Nov 2026). Companion to check-type.cjs: every
  visual value outside type must be a role from styles/system.css (or the
  spacing / radius roles in globals.css). Fails on:

    colour     hex in TSX classes or CSS outside the token files; Tailwind's
               raw palette (white, black, gray-500…)
    spacing    Tailwind half steps (1.5 / 2.5 / 3.5)
    radius     rounded-[…]; CSS radius in px other than 0 / 2 (progress) /
               999 / 50%
    elevation  shadow-[…] drops (inset edges and rings are lines, allowed);
               CSS box-shadow with a raw rgb drop
    motion     duration-[…] / ease-[…]; CSS transition/animation with a raw
               time ≤ 700ms (longer loops are allowed) or a raw easing
    layers     z-[…] above 2; CSS z-index above 2 written as a number
    tracking   tracking-[…]; CSS letter-spacing not a --tracking-* role or 0
    leading    leading-[Npx] off the 4px baseline
    spacing    arbitrary p-/m-/gap-[…] off the grid (1–3px nudges allowed);
               CSS padding/margin/gap in an off-grid px value
    sizing     dialog max-w-[Npx] (use max-w-dialog-*), icon sizes off
               12/16/20/24

  A line containing `foundations-exempt` is skipped. The paper files (the
  source document facsimile) and the generated token files are skipped.
*/
const fs = require("fs");
const path = require("path");

const ROOT = path.resolve(__dirname, "..");
const DIRS = ["components", "pages", "styles"];
const SKIP = [
  /preview\.module\.css$/,
  /document-loader\.module\.css$/,
  /upload-animation\.module\.css$/,
  /v2\/preview\.tsx$/,
  /detail\/file-preview\.tsx$/,
  /styles\/(palette|foundations|system)\.css$/,
  /pages\/dev\//,
  /components\/icons\//,
];

const TS = [
  [/(?<![\w-])(?:text|bg|border|ring|fill|stroke|from|to|via|outline|divide)-(?:white|black|(?:slate|gray|zinc|neutral|stone|red|orange|amber|yellow|lime|green|emerald|teal|cyan|sky|blue|indigo|violet|purple|fuchsia|pink|rose)-\d{2,3})(?:\/\d+)?(?![\w-])/, "raw palette colour — use a role (text-on-fill, bg-scrim, pi-*)"],
  [/(?<![\w-])(?:bg|text|border|ring|fill|stroke)-\[#[0-9a-fA-F]+\]/, "hex colour — use a role"],
  [/(?<=[\s"'`:])-?(?:p|px|py|pt|pb|pl|pr|m|mx|my|mt|mb|ml|mr|gap|gap-x|gap-y|space-x|space-y)-(?:1\.5|2\.5|3\.5)(?=[\s"'`])/, "half step — use the 4/8 grid"],
  [/(?<![\w-])rounded(?:-[a-z]{1,2})?-\[(?!inherit)[^\]]+\]/, "arbitrary radius — use rounded-xs/sm/md/lg/full"],
  [/(?<![\w-])shadow-\[(?!inset|0_0_0_)[^\]]+\]/, "arbitrary shadow — use shadow-e1/e2/e3, shadow-focus or a ring"],
  [/(?<![\w-])(?:duration|ease|delay)-\[[^\]]+\]/, "arbitrary motion — use duration-fast/base/moderate/slow/slower, ease-enter/exit/standard"],
  [/(?<![\w-])z-\[(?:[3-9]|\d{2,})\]/, "arbitrary layer — use z-sticky/nav/floating/panel/modal/popover/toast/spotlight/tooltip/top"],
  [/(?<![\w-])tracking-\[[^\]]+\]/, "arbitrary tracking — use tracking-normal or the --tracking-* roles"],
  [/(?<![\w-])leading-\[(?:\d*[13579]|\d*[02468][2-9]?)px\]/, "line height off the 4px baseline"],
  [/(?<![\w-])-?(?:p|px|py|pt|pb|pl|pr|m|mx|my|mt|mb|ml|mr|gap|gap-x|gap-y|space-x|space-y)-\[(?!var\()(?!(?:1|2|3|4|8|12|16|20|24|32|40|48|64)px\])[^\]]+\]/, "arbitrary spacing off the grid — use the scale or a role (1–3px nudges allowed)"],
  [/(?:DialogContent|SheetContent|PageDialog|refined-dialog)[^\n]*\bmax-w-\[\d+px\]/, "dialog width — use max-w-dialog-sm/md/lg/xl or max-w-sheet"],
  [/\[&_svg\]:size-\[(?!(?:12|16|20|24)px\])[^\]]+\]/, "icon size off the ladder — 12 / 16 / 20 / 24 (size-icon-*)"],
];
const CSS = [
  [/#[0-9a-fA-F]{3,8}\b/, "hex colour — use a role", (l) => !/^\s*(\/\*|\*)/.test(l) && !/^\s*--[\w-]+\s*:/.test(l) && !/var\([^)]*,\s*#/.test(l) && !/url\(/.test(l)],
  [/border(?:-[a-z-]+)?-radius:\s*(?![^;]*var\()[^;]*\b(?!0\b|2px|99px|999|9999|50%)\d+(?:\.\d+)?px/, "radius off the ladder — use var(--radius-*)"],
  [/box-shadow:[^;]*(?<!inset[^;,]*)\b0\s+\d+px\s+\d+px[^;]*rgba?\(/, "raw drop shadow — use var(--elevation-*)"],
  [/(?:transition|animation)(?:-duration)?:[^;]*(?<![\w.-])(?:[1-6]?\d{1,2}|700)ms\b/, "raw duration — use var(--duration-*)"],
  [/(?:transition|animation)(?:-duration)?:[^;]*(?<![\w.-])0?\.[1-7]\d*s\b/, "raw duration — use var(--duration-*)"],
  [/(?:transition|animation)(?:-timing-function)?:[^;]*(?:cubic-bezier\(|(?<![\w-])ease(?:-in|-out|-in-out)?(?![\w-]))/, "raw easing — use var(--ease-*)"],
  [/z-index:\s*(?:[3-9]|\d{2,})\s*[;!]/, "raw z-index — use var(--layer-*)"],
  [/(?:^|\s)(?:padding|margin|gap|row-gap|column-gap)(?:-[a-z]+)?:[^;]*?(?<![\d.])(?:5|6|7|9|10|11|13|14|15|17|18|19|21|22|23|25|26|27|28|30|36|42|44|60|90)px/, "spacing off the 4/8 grid — use 4 · 8 · 12 · 16 · 20 · 24 · 32 · 40 · 48 · 64"],
  [/letter-spacing:\s*(?!\s|0\s*;|0px|0em|var\(--tracking|normal|inherit)[^;]+;/, "raw tracking — use var(--tracking-*)"],
];

const problems = [];
const walk = (dir) => {
  for (const e of fs.readdirSync(dir, { withFileTypes: true })) {
    const full = path.join(dir, e.name);
    if (e.isDirectory()) {
      if (e.name !== "node_modules") walk(full);
      continue;
    }
    const rel = path.relative(ROOT, full);
    if (SKIP.some((re) => re.test(rel))) continue;
    const isCss = e.name.endsWith(".css");
    const isTs = /\.tsx$/.test(e.name);
    if (!isCss && !isTs) continue;
    const rules = isCss ? CSS : TS;
    fs.readFileSync(full, "utf8")
      .split("\n")
      .forEach((line, i) => {
        if (line.includes("foundations-exempt")) return;
        for (const [re, why, when] of rules) {
          if (when && !when(line)) continue;
          const m = line.match(re);
          if (m) problems.push(`${rel}:${i + 1}  ${m[0].trim().slice(0, 60)}  — ${why}`);
        }
      });
  }
};
DIRS.forEach((d) => fs.existsSync(path.join(ROOT, d)) && walk(path.join(ROOT, d)));

if (problems.length) {
  console.error(problems.join("\n"));
  console.error(`\nFoundations check: ${problems.length} value(s) off the system.`);
  process.exit(1);
}
console.log("Foundations check: every value is a role.");
