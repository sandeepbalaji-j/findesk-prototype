const fs = require("fs");
const path = require("path");
const os = require("os");
const {
  Document, Packer, Paragraph, TextRun, HeadingLevel, Table, TableRow, TableCell, WidthType, ShadingType,
  BorderStyle, ImageRun, AlignmentType, LevelFormat, Footer, Header, PageNumber, PageBreak, TableOfContents,
} = require("docx");
const C = require("./content.cjs");

const OUT = path.join(os.homedir(), "Downloads/AIA-2.0-Final-main/docs/ui-audit");
const IMG = path.join(OUT, "img");
const INK = "1B1F27", BODY = "4A5160", FAINT = "7A818E", BRAND = "324CA8", LINE = "E4E6E9";
const SEV = { High: ["FFF1EF", "A20611"], Medium: ["FFF5EA", "864000"], Low: ["F2F3F7", "4A5160"] };
const W = 9026; // A4 content width in DXA (11906 − 2 × 1440)
const FONT = "Arial";

const t = (text, o = {}) => new TextRun({ text, font: FONT, size: o.size || 21, bold: o.bold, color: o.color || BODY, italics: o.italics });
const p = (runs, o = {}) => new Paragraph({ children: Array.isArray(runs) ? runs : [t(runs, o)], spacing: { after: o.after ?? 120, before: o.before ?? 0, line: 300 }, alignment: o.align, keepNext: o.keepNext });
const h1 = (s) => new Paragraph({ heading: HeadingLevel.HEADING_1, children: [new TextRun({ text: s, font: FONT })] });
const h2 = (s) => new Paragraph({ heading: HeadingLevel.HEADING_2, children: [new TextRun({ text: s, font: FONT })] });
const bullet = (runs) => new Paragraph({ numbering: { reference: "bullets", level: 0 }, children: Array.isArray(runs) ? runs : [t(runs)], spacing: { after: 80, line: 300 } });
const numbered = (runs) => new Paragraph({ numbering: { reference: "numbers", level: 0 }, children: runs, spacing: { after: 100, line: 300 } });
const border = { style: BorderStyle.SINGLE, size: 4, color: LINE };
const borders = { top: border, bottom: border, left: border, right: border };

const cell = (content, width, o = {}) => new TableCell({
  width: { size: width, type: WidthType.DXA },
  borders,
  shading: o.fill ? { type: ShadingType.CLEAR, color: "auto", fill: o.fill } : undefined,
  margins: { top: 80, bottom: 80, left: 120, right: 120 },
  children: (Array.isArray(content) ? content : [content]).map((c) => (typeof c === "string" ? p([t(c, { bold: o.bold, color: o.color, size: o.size || 19 })], { after: 0 }) : c)),
});
const table = (widths, head, rows, rowFill) => new Table({
  width: { size: W, type: WidthType.DXA },
  columnWidths: widths,
  rows: [
    new TableRow({ tableHeader: true, children: head.map((h, i) => cell(h, widths[i], { bold: true, color: INK, fill: "F2F3F7" })) }),
    ...rows.map((r, ri) => new TableRow({ cantSplit: true, children: r.map((c, i) => cell(c, widths[i], rowFill ? rowFill(r, i, ri) : {})) })),
  ],
});
const image = (name, width = 600) => {
  const file = path.join(IMG, `${name}.jpg`);
  const buf = fs.readFileSync(file);
  const w = buf.readUInt16BE ? null : null; // dimensions read below
  const { width: iw, height: ih } = jpegSize(buf);
  const shownW = Math.min(width, 600), shownH = Math.round((ih / iw) * shownW);
  return new Paragraph({ children: [new ImageRun({ type: "jpg", data: buf, transformation: { width: shownW, height: shownH }, altText: { title: name, description: name, name } })], spacing: { after: 120 }, alignment: AlignmentType.CENTER });
};
function jpegSize(buf) {
  let i = 2;
  while (i < buf.length) {
    if (buf[i] !== 0xff) { i++; continue; }
    const marker = buf[i + 1];
    const len = buf.readUInt16BE(i + 2);
    if (marker >= 0xc0 && marker <= 0xc3) return { height: buf.readUInt16BE(i + 5), width: buf.readUInt16BE(i + 7) };
    i += 2 + len;
  }
  return { width: 1200, height: 750 };
}

const children = [];
// Cover
children.push(
  p([t("UI AUDIT", { size: 18, bold: true, color: BRAND })], { before: 2400, after: 120 }),
  new Paragraph({ heading: HeadingLevel.TITLE, children: [new TextRun({ text: C.title, font: FONT })] }),
  p([t(C.subtitle, { size: 28, color: BODY })], { after: 480 }),
  p([t(C.date, { size: 21, color: FAINT })], { after: 80 }),
  p([t("Reference document. A local HTML copy with the same content is at docs/ui-audit/index.html.", { size: 19, color: FAINT })]),
  new Paragraph({ children: [new PageBreak()] }),
  p([t("Contents", { size: 34, bold: true, color: INK })], { after: 160 }),
  new TableOfContents("Contents", { hyperlink: true, headingStyleRange: "1-1" }),
  p([t("Right-click the table and choose Update Field if page numbers are missing.", { size: 17, color: FAINT, italics: true })]),
  new Paragraph({ children: [new PageBreak()] }),
);
// 1 Summary
children.push(h1("1. Summary"), p([t(C.verdict, { size: 22, color: INK })], { after: 200 }), h2("Scope"), p(C.scope));
children.push(h2("Scorecard"), p("Scores are out of 5 and reflect the prototype as reviewed, against what a production accounting tool needs.", { color: FAINT, size: 19 }),
  table([3400, 900, 4726], ["Dimension", "Score", "Why"], C.scores.map(([d, s, w]) => [d, `${s} / 5`, w]), (r, i) => (i === 1 ? { bold: true, color: r[1].startsWith("2") ? SEV.High[1] : r[1].startsWith("3") ? SEV.Medium[1] : "00692C" } : {})));
// 2 Retain
children.push(new Paragraph({ children: [new PageBreak()] }), h1("2. Retain at all costs"), p("These are the parts that make the product work. Any redesign must keep them, and changes elsewhere should be judged against them."));
C.retain.forEach(([head, why]) => children.push(numbered([t(head + ". ", { bold: true, color: INK }), t(why)])));
// 3 What works
children.push(h1("3. What already works"));
C.works.forEach((w) => children.push(bullet(w)));
// 4 Findings
const sevCount = (s) => C.findings.filter((f) => f[1] === s).length;
children.push(new Paragraph({ children: [new PageBreak()] }), h1("4. What needs rework or change"),
  ...(C.statusNote ? [p([t(C.statusNote, { bold: true, color: INK })])] : []),
  p(`${C.findings.length} findings: ${sevCount("High")} high, ${sevCount("Medium")} medium, ${sevCount("Low")} low. High means it breaks trust, accessibility or the layout; medium means it weakens consistency or clarity; low is polish. IDs are referenced in the screen notes and the roadmap.`));
["High", "Medium", "Low"].forEach((sev) => {
  children.push(h2(`${sev} priority`));
  C.findings.filter((f) => f[1] === sev).forEach(([id, s, area, finding, evidence, rec]) => {
    children.push(new Table({
      width: { size: W, type: WidthType.DXA }, columnWidths: [1200, 7826],
      rows: [
        new TableRow({ cantSplit: true, children: [
          cell([p([t(id, { bold: true, color: SEV[s][1], size: 22 })], { after: 0 }), p([t(s, { size: 17, color: SEV[s][1] })], { after: 0 })], 1200, { fill: SEV[s][0] }),
          cell([
            p([t(finding, { bold: true, color: INK, size: 21 })], { after: 60 }),
            p([t("Where: ", { bold: true, size: 18, color: FAINT }), t(area, { size: 18, color: FAINT })], { after: 80 }),
            p([t("Evidence: ", { bold: true, size: 19, color: INK }), t(evidence, { size: 19 })], { after: 80 }),
            p([t("Recommendation: ", { bold: true, size: 19, color: BRAND }), t(rec, { size: 19 })], { after: C.status && C.status[id] ? 80 : 0 }),
            ...(C.status && C.status[id]
              ? [p([t(`Fixed, ${C.statusDate}: `, { bold: true, size: 19, color: INK }), t(C.status[id], { size: 19 })], { after: 0 })]
              : []),
          ], 7826),
        ] }),
      ],
    }), p("", { after: 120 }));
  });
});
// 5 Screens
children.push(new Paragraph({ children: [new PageBreak()] }), h1("5. Screen by screen"), p("Each screenshot was taken at 1440 × 900 (phone views at 390 × 844) on 10 Nov 2026."));
C.screens.forEach(([img, name, note], i) => {
  children.push(h2(name), image(img), p(note), ...(i % 2 === 1 && i < C.screens.length - 1 ? [new Paragraph({ children: [new PageBreak()] })] : []));
});
// 6 Accessibility
children.push(new Paragraph({ children: [new PageBreak()] }), h1("6. Accessibility, measured"),
  table([2200, 900, 5926], ["Check", "Result", "Detail"], C.a11y, (r, i) => (i === 1 ? { bold: true, color: r[1] === "Fail" ? SEV.High[1] : r[1] === "Pass" ? "00692C" : BODY } : {})));
// 7 Consistency
children.push(h1("7. Consistency audit"), table([1900, 3600, 3526], ["Element", "Today", "Rule to adopt"], C.consistency));
// 8 Roadmap
children.push(new Paragraph({ children: [new PageBreak()] }), h1("8. Priorities"));
C.roadmap.forEach(([phase, items]) => { children.push(h2(phase)); items.forEach((it) => children.push(bullet(it))); });
// 9 Method
children.push(h1("9. Method"));
C.method.forEach((m) => children.push(bullet(m)));
children.push(p("Evidence files: screenshots in docs/ui-audit/img; measurements in the session scratchpad (audit/measure.json).", { color: FAINT, size: 19, before: 120 }));

const doc = new Document({
  creator: "AI Accountant design",
  title: C.title,
  description: C.subtitle,
  styles: {
    default: { document: { run: { font: FONT, size: 21, color: BODY } } },
    paragraphStyles: [
      { id: "Title", name: "Title", basedOn: "Normal", run: { font: FONT, size: 56, bold: true, color: INK }, paragraph: { spacing: { before: 0, after: 160 }, keepNext: true } },
      { id: "Heading1", name: "Heading 1", basedOn: "Normal", next: "Normal", quickFormat: true, run: { font: FONT, size: 34, bold: true, color: INK }, paragraph: { spacing: { before: 360, after: 160 }, keepNext: true, outlineLevel: 0 } },
      { id: "Heading2", name: "Heading 2", basedOn: "Normal", next: "Normal", quickFormat: true, run: { font: FONT, size: 26, bold: true, color: INK }, paragraph: { spacing: { before: 280, after: 120 }, keepNext: true, outlineLevel: 1 } },
    ],
  },
  numbering: {
    config: [
      { reference: "bullets", levels: [{ level: 0, format: LevelFormat.BULLET, text: "•", alignment: AlignmentType.LEFT, style: { paragraph: { indent: { left: 540, hanging: 300 } } } }] },
      { reference: "numbers", levels: [{ level: 0, format: LevelFormat.DECIMAL, text: "%1.", alignment: AlignmentType.LEFT, style: { paragraph: { indent: { left: 540, hanging: 360 } } } }] },
    ],
  },
  sections: [{
    properties: { page: { size: { width: 11906, height: 16838 }, margin: { top: 1440, bottom: 1440, left: 1440, right: 1440 } } },
    headers: { default: new Header({ children: [p([t("AIA 2.0 Final · UI audit · 10 Nov 2026", { size: 16, color: FAINT })], { align: AlignmentType.RIGHT, after: 0 })] }) },
    footers: { default: new Footer({ children: [new Paragraph({ alignment: AlignmentType.CENTER, children: [new TextRun({ children: [PageNumber.CURRENT], font: FONT, size: 16, color: FAINT })] })] }) },
    children,
  }],
});
Packer.toBuffer(doc).then((buf) => {
  const out = path.join(OUT, "AIA-2.0-UI-Audit-2026-11-10.docx");
  fs.writeFileSync(out, buf);
  console.log("wrote", out, Math.round(buf.length / 1024) + " KB");
});
