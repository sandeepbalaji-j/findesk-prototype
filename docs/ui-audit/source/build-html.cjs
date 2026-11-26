const fs = require("fs");
const path = require("path");
const os = require("os");
const C = require("./content.cjs");
const OUT = path.join(os.homedir(), "Downloads/AIA-2.0-Final-main/docs/ui-audit/index.html");
const esc = (s) => String(s).replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;");
const count = (s) => C.findings.filter((f) => f[1] === s).length;
const scoreTone = (n) => (n >= 4 ? "good" : n >= 3 ? "warn" : "bad");

const html = `<!doctype html>
<html lang="en">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>AIA UI Audit</title>
<link rel="preconnect" href="https://fonts.googleapis.com">
<link href="https://fonts.googleapis.com/css2?family=IBM+Plex+Sans:wght@400;500;600&family=IBM+Plex+Mono:wght@500&display=swap" rel="stylesheet">
<style>
/* Tokens mirror the prototype's foundations (Ink Navy, Plex, 4/8 spacing, radius 4/6/8/12). */
:root {
  --ink: #1b1f27; --body: #4a5160; --faint: #7a818e; --line: #e4e6e9; --fill: #f2f3f7; --head: #f8fafd;
  --surface: #ffffff; --page: #ffffff; --brand: #324ca8; --brand-tint: #f1f7ff; --brand-border: #c9dcff;
  --good: #00692c; --good-bg: #effaf1; --warn: #864000; --warn-bg: #fff5ea; --bad: #a20611; --bad-bg: #fff1ef;
  --r-sm: 6px; --r-md: 8px; --r-lg: 12px;
  --shadow: 0 1px 2px rgba(16, 24, 40, .06);
  --sans: "IBM Plex Sans", -apple-system, "Segoe UI", sans-serif; --mono: "IBM Plex Mono", ui-monospace, monospace;
}
@media (prefers-color-scheme: dark) { :root:not([data-theme="light"]) {
  --ink: #eef0f4; --body: #b6bcc8; --faint: #8a91a0; --line: #2a2e37; --fill: #1e222a; --head: #0f131b;
  --surface: #12161e; --page: #0b0e16; --brand: #a7c2ff; --brand-tint: #1a264b; --brand-border: #364983;
  --good: #97d6a7; --good-bg: #112a19; --warn: #eeb87e; --warn-bg: #362107; --bad: #ffa498; --bad-bg: #3c1714; --shadow: none;
} }
:root[data-theme="dark"] {
  --ink: #eef0f4; --body: #b6bcc8; --faint: #8a91a0; --line: #2a2e37; --fill: #1e222a; --head: #0f131b;
  --surface: #12161e; --page: #0b0e16; --brand: #a7c2ff; --brand-tint: #1a264b; --brand-border: #364983;
  --good: #97d6a7; --good-bg: #112a19; --warn: #eeb87e; --warn-bg: #362107; --bad: #ffa498; --bad-bg: #3c1714; --shadow: none;
}
* { box-sizing: border-box; }
html { scroll-behavior: smooth; scroll-padding-top: 24px; }
body { margin: 0; background: var(--page); color: var(--body); font: 400 15px/1.6 var(--sans); }
a { color: var(--brand); }
.wrap { display: grid; grid-template-columns: 240px minmax(0, 1fr); gap: 48px; max-width: 1240px; margin: 0 auto; padding: 48px 24px 96px; }
nav.toc { position: sticky; top: 24px; align-self: start; font-size: 14px; }
nav.toc p { margin: 0 0 8px; font-size: 12px; font-weight: 600; letter-spacing: .06em; text-transform: uppercase; color: var(--faint); }
nav.toc a { display: block; padding: 6px 12px; border-left: 2px solid var(--line); color: var(--body); text-decoration: none; }
nav.toc a:hover { color: var(--ink); border-color: var(--faint); }
nav.toc a.on { color: var(--brand); border-color: var(--brand); font-weight: 500; }
.theme { margin-top: 24px; display: inline-flex; padding: 2px; border: 1px solid var(--line); border-radius: var(--r-sm); }
.theme button { height: 28px; padding: 0 12px; border: 0; border-radius: 4px; background: none; color: var(--body); font: 500 13px var(--sans); cursor: pointer; }
.theme button[aria-pressed="true"] { background: var(--ink); color: var(--page); }
header.cover { padding-bottom: 32px; margin-bottom: 40px; border-bottom: 1px solid var(--line); }
.over { margin: 0; font-size: 12px; font-weight: 600; letter-spacing: .06em; text-transform: uppercase; color: var(--brand); }
h1 { margin: 8px 0 8px; font-size: 40px; line-height: 1.15; font-weight: 600; letter-spacing: -.02em; color: var(--ink); }
.sub { margin: 0; font-size: 18px; color: var(--body); }
.meta { margin-top: 16px; font-size: 13px; color: var(--faint); }
section { margin-bottom: 64px; }
h2 { margin: 0 0 16px; font-size: 26px; line-height: 1.25; font-weight: 600; letter-spacing: -.01em; color: var(--ink); }
h3 { margin: 32px 0 12px; font-size: 18px; font-weight: 600; color: var(--ink); }
.lede { max-width: 72ch; font-size: 17px; line-height: 1.65; color: var(--ink); }
p { max-width: 72ch; }
.card { border: 1px solid var(--line); border-radius: var(--r-lg); background: var(--surface); box-shadow: var(--shadow); }
.scores { display: grid; grid-template-columns: repeat(2, minmax(0, 1fr)); gap: 12px; }
.score { padding: 16px 20px; }
.score-top { display: flex; justify-content: space-between; gap: 12px; align-items: baseline; }
.score-top b { color: var(--ink); font-weight: 600; }
.score-top span { font-weight: 600; white-space: nowrap; }
.track { height: 8px; margin: 10px 0 8px; border-radius: 999px; background: var(--fill); overflow: hidden; }
.track i { display: block; height: 100%; border-radius: 999px; }
.good { color: var(--good); } .warn { color: var(--warn); } .bad { color: var(--bad); }
.track i.good { background: var(--good); } .track i.warn { background: var(--warn); } .track i.bad { background: var(--bad); }
.score small { font-size: 13px; color: var(--body); }
ol.retain { list-style: none; counter-reset: r; margin: 0; padding: 0; display: grid; gap: 12px; }
ol.retain li { counter-increment: r; display: grid; grid-template-columns: 40px minmax(0, 1fr); gap: 12px; padding: 16px 20px; }
ol.retain li::before { content: counter(r, decimal-leading-zero); font: 600 15px var(--mono); color: var(--brand); padding-top: 2px; }
ol.retain b { display: block; color: var(--ink); font-weight: 600; margin-bottom: 4px; }
ul.works { margin: 0; padding-left: 20px; display: grid; gap: 8px; }
.filters { display: flex; flex-wrap: wrap; gap: 8px; margin: 16px 0 20px; }
.filters button { height: 32px; padding: 0 12px; border: 1px solid var(--line); border-radius: var(--r-sm); background: var(--surface); color: var(--body); font: 500 13px var(--sans); cursor: pointer; }
.filters button[aria-pressed="true"] { border-color: var(--brand-border); background: var(--brand-tint); color: var(--brand); }
.finding { display: grid; grid-template-columns: 88px minmax(0, 1fr); margin-bottom: 12px; overflow: hidden; }
.finding .sev { padding: 16px; font-weight: 600; }
.finding .sev b { display: block; font: 600 18px var(--mono); }
.finding .sev small { font-size: 12px; }
.sev.High { background: var(--bad-bg); color: var(--bad); } .sev.Medium { background: var(--warn-bg); color: var(--warn); } .sev.Low { background: var(--fill); color: var(--body); }
.finding .body { padding: 16px 20px; }
.finding h4 { margin: 0 0 4px; font-size: 16px; font-weight: 600; color: var(--ink); }
.finding .where { margin: 0 0 12px; font-size: 13px; color: var(--faint); }
.finding dl { margin: 0; display: grid; gap: 8px; }
.finding dt { font-size: 12px; font-weight: 600; letter-spacing: .04em; text-transform: uppercase; color: var(--faint); }
.finding dd { margin: 0; }
.finding dd.rec { color: var(--ink); }
.shots { display: grid; grid-template-columns: repeat(2, minmax(0, 1fr)); gap: 16px; }
.shot { overflow: hidden; }
.shot button { display: block; width: 100%; padding: 0; border: 0; border-bottom: 1px solid var(--line); background: var(--head); cursor: zoom-in; }
.shot img { display: block; width: 100%; height: 220px; object-fit: cover; object-position: top left; }
.shot div { padding: 12px 16px 16px; }
.shot b { color: var(--ink); font-weight: 600; }
.shot p { margin: 4px 0 0; font-size: 14px; }
.ref { font: 500 12px var(--mono); color: var(--brand); }
table { width: 100%; border-collapse: collapse; font-size: 14px; }
th, td { padding: 10px 16px; text-align: left; vertical-align: top; border-bottom: 1px solid var(--line); }
th { font-weight: 600; color: var(--ink); background: var(--head); }
tr:last-child td { border-bottom: 0; }
.pill { display: inline-flex; align-items: center; height: 22px; padding: 0 8px; border-radius: 999px; font-size: 12px; font-weight: 600; }
.pill.Pass { background: var(--good-bg); color: var(--good); } .pill.Fail { background: var(--bad-bg); color: var(--bad); } .pill.Note { background: var(--fill); color: var(--body); }
.phases { display: grid; grid-template-columns: repeat(3, minmax(0, 1fr)); gap: 12px; }
.phase { padding: 16px 20px; }
.phase h3 { margin: 0 0 8px; font-size: 16px; }
.phase ul { margin: 0; padding-left: 18px; display: grid; gap: 6px; font-size: 14px; }
dialog { max-width: min(1240px, 94vw); padding: 0; border: 1px solid var(--line); border-radius: var(--r-lg); background: var(--surface); }
dialog::backdrop { background: rgba(11, 14, 22, .6); }
dialog img { display: block; max-width: 100%; max-height: 82vh; }
dialog form { display: flex; justify-content: space-between; align-items: center; padding: 8px 8px 8px 16px; border-top: 1px solid var(--line); color: var(--ink); font-weight: 500; }
dialog button { height: 32px; padding: 0 12px; border: 1px solid var(--line); border-radius: var(--r-sm); background: var(--surface); color: var(--ink); font: 500 13px var(--sans); cursor: pointer; }
:focus-visible { outline: 2px solid var(--brand); outline-offset: 2px; }
@media (max-width: 900px) {
  .wrap { grid-template-columns: minmax(0, 1fr); gap: 24px; padding: 32px 16px 64px; }
  nav.toc { position: static; }
  nav.toc .links { display: flex; flex-wrap: wrap; gap: 4px; }
  nav.toc a { border-left: 0; border: 1px solid var(--line); border-radius: var(--r-sm); padding: 4px 10px; }
  .scores, .shots, .phases { grid-template-columns: minmax(0, 1fr); }
  h1 { font-size: 30px; }
  .tablewrap { overflow-x: auto; }
}
</style>
</head>
<body>
<div class="wrap">
  <nav class="toc" aria-label="Contents">
    <p>Contents</p>
    <div class="links">
      <a href="#summary">1 · Summary</a><a href="#retain">2 · Retain at all costs</a><a href="#works">3 · What works</a>
      <a href="#findings">4 · Rework and change</a><a href="#screens">5 · Screen by screen</a><a href="#a11y">6 · Accessibility</a>
      <a href="#consistency">7 · Consistency</a><a href="#roadmap">8 · Priorities</a><a href="#method">9 · Method</a>
    </div>
    <div class="theme" role="group" aria-label="Theme">
      <button type="button" data-t="light">Light</button><button type="button" data-t="dark">Dark</button><button type="button" data-t="auto">Auto</button>
    </div>
  </nav>
  <main>
    <header class="cover">
      <p class="over">UI audit</p>
      <h1>${esc(C.title)}</h1>
      <p class="sub">${esc(C.subtitle)}</p>
      <p class="meta">${esc(C.date)} · ${C.findings.length} findings (${count("High")} high, ${count("Medium")} medium, ${count("Low")} low) · Word version: <a href="AIA-2.0-UI-Audit-2026-11-10.docx">AIA-2.0-UI-Audit-2026-11-10.docx</a></p>
      ${C.statusNote ? `<p class="meta" style="color:var(--ink)">${esc(C.statusNote)}</p>` : ""}
    </header>

    <section id="summary">
      <h2>1. Summary</h2>
      <p class="lede">${esc(C.verdict)}</p>
      <h3>Scope</h3><p>${esc(C.scope)}</p>
      <h3>Scorecard</h3>
      <div class="scores">
        ${C.scores.map(([d, s, w]) => `<div class="card score"><div class="score-top"><b>${esc(d)}</b><span class="${scoreTone(s)}">${s} / 5</span></div><div class="track" role="img" aria-label="${s} out of 5"><i class="${scoreTone(s)}" style="width:${(s / 5) * 100}%"></i></div><small>${esc(w)}</small></div>`).join("\n        ")}
      </div>
    </section>

    <section id="retain">
      <h2>2. Retain at all costs</h2>
      <p>These are the parts that make the product work. Any redesign must keep them; judge changes elsewhere against them.</p>
      <ol class="retain">
        ${C.retain.map(([h, w]) => `<li class="card"><div><b>${esc(h)}</b>${esc(w)}</div></li>`).join("\n        ")}
      </ol>
    </section>

    <section id="works">
      <h2>3. What already works</h2>
      <ul class="works">${C.works.map((w) => `<li>${esc(w)}</li>`).join("")}</ul>
    </section>

    <section id="findings">
      <h2>4. What needs rework or change</h2>
      <p>High breaks trust, accessibility or the layout; medium weakens consistency or clarity; low is polish. IDs are used in the screen notes and the priorities.</p>
      <div class="filters" role="group" aria-label="Filter by severity">
        <button type="button" data-f="all" aria-pressed="true">All ${C.findings.length}</button>
        <button type="button" data-f="High" aria-pressed="false">High ${count("High")}</button>
        <button type="button" data-f="Medium" aria-pressed="false">Medium ${count("Medium")}</button>
        <button type="button" data-f="Low" aria-pressed="false">Low ${count("Low")}</button>
      </div>
      ${C.findings.map(([id, s, area, f, ev, rec]) => `<article class="card finding" id="${id}" data-sev="${s}"><div class="sev ${s}"><b>${id}</b><small>${s}</small></div><div class="body"><h4>${esc(f)}</h4><p class="where">${esc(area)}</p><dl><dt>Evidence</dt><dd>${esc(ev)}</dd><dt>Recommendation</dt><dd class="rec">${esc(rec)}</dd>${C.status && C.status[id] ? `<dt>Status · ${esc(C.statusDate)}</dt><dd><span class="pill Pass">Fixed</span> ${esc(C.status[id])}</dd>` : ""}</dl></div></article>`).join("\n      ")}
    </section>

    <section id="screens">
      <h2>5. Screen by screen</h2>
      <p>Screenshots at 1440 × 900 (phone views at 390 × 844), 10 Nov 2026. Select one to see it full size.</p>
      <div class="shots">
        ${C.screens.map(([img, name, note]) => `<figure class="card shot" style="margin:0"><button type="button" data-img="img/${img}.jpg" data-name="${esc(name)}" aria-label="Enlarge ${esc(name)}"><img src="img/${img}.jpg" alt="${esc(name)} screenshot" loading="lazy"></button><div><b>${esc(name)}</b><p>${esc(note).replace(/\b([HML]\d)\b/g, '<a class="ref" href="#$1">$1</a>')}</p></div></figure>`).join("\n        ")}
      </div>
    </section>

    <section id="a11y">
      <h2>6. Accessibility, measured</h2>
      <div class="card tablewrap"><table><thead><tr><th>Check</th><th>Result</th><th>Detail</th></tr></thead><tbody>
        ${C.a11y.map(([c, r, d]) => `<tr><td>${esc(c)}</td><td><span class="pill ${r}">${r}</span></td><td>${esc(d).replace(/\b([HML]\d)\b/g, '<a class="ref" href="#$1">$1</a>')}</td></tr>`).join("\n        ")}
      </tbody></table></div>
    </section>

    <section id="consistency">
      <h2>7. Consistency audit</h2>
      <div class="card tablewrap"><table><thead><tr><th>Element</th><th>Today</th><th>Rule to adopt</th></tr></thead><tbody>
        ${C.consistency.map(([e, n, r]) => `<tr><td><b style="color:var(--ink);font-weight:600">${esc(e)}</b></td><td>${esc(n)}</td><td>${esc(r).replace(/\b([HML]\d)\b/g, '<a class="ref" href="#$1">$1</a>')}</td></tr>`).join("\n        ")}
      </tbody></table></div>
    </section>

    <section id="roadmap">
      <h2>8. Priorities</h2>
      <div class="phases">
        ${C.roadmap.map(([ph, items]) => `<div class="card phase"><h3>${esc(ph)}</h3><ul>${items.map((i) => `<li>${esc(i).replace(/\b([HML]\d)\b/g, '<a class="ref" href="#$1">$1</a>')}</li>`).join("")}</ul></div>`).join("\n        ")}
      </div>
    </section>

    <section id="method">
      <h2>9. Method</h2>
      <ul class="works">${C.method.map((m) => `<li>${esc(m)}</li>`).join("")}</ul>
    </section>
  </main>
</div>
<dialog id="zoom"><img alt=""><form method="dialog"><span></span><button>Close</button></form></dialog>
<script>
(() => {
  const root = document.documentElement;
  const setTheme = (t) => { if (t === "auto") root.removeAttribute("data-theme"); else root.setAttribute("data-theme", t);
    document.querySelectorAll(".theme button").forEach((b) => b.setAttribute("aria-pressed", String(b.dataset.t === t)));
    try { localStorage.setItem("aia-audit-theme", t); } catch (e) {} };
  let saved = "auto"; try { saved = localStorage.getItem("aia-audit-theme") || "auto"; } catch (e) {}
  setTheme(saved);
  document.querySelectorAll(".theme button").forEach((b) => b.addEventListener("click", () => setTheme(b.dataset.t)));
  document.querySelectorAll(".filters button").forEach((b) => b.addEventListener("click", () => {
    document.querySelectorAll(".filters button").forEach((x) => x.setAttribute("aria-pressed", String(x === b)));
    document.querySelectorAll(".finding").forEach((f) => { f.hidden = b.dataset.f !== "all" && f.dataset.sev !== b.dataset.f; });
  }));
  const dlg = document.getElementById("zoom");
  document.querySelectorAll(".shot button").forEach((b) => b.addEventListener("click", () => {
    dlg.querySelector("img").src = b.dataset.img; dlg.querySelector("img").alt = b.dataset.name + " screenshot"; dlg.querySelector("span").textContent = b.dataset.name; dlg.showModal(); }));
  dlg.addEventListener("click", (e) => { if (e.target === dlg) dlg.close(); });
  const links = [...document.querySelectorAll("nav.toc a")];
  const io = new IntersectionObserver((es) => es.forEach((e) => { if (e.isIntersecting) links.forEach((a) => a.classList.toggle("on", a.getAttribute("href") === "#" + e.target.id)); }), { rootMargin: "-20% 0px -70% 0px" });
  document.querySelectorAll("main section").forEach((s) => io.observe(s));
})();
</script>
</body>
</html>
`;
fs.writeFileSync(OUT, html);
console.log("wrote", OUT, Math.round(html.length / 1024) + " KB");
