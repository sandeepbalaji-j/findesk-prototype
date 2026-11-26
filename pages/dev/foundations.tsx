import React from "react";
import {
  Bar,
  BarChart,
  CartesianGrid,
  Legend,
  Line,
  LineChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import { Button } from "@/components/ui/button";
import {
  Check,
  FileText,
  Inbox,
  Search,
  Sparkle,
  Upload,
} from "@/components/icons";
import {
  BAR,
  BAR_GROUP,
  GRID,
  LEGEND,
  LINE,
  TOOLTIP,
  VIZ,
  X_AXIS,
  Y_AXIS,
  compactRupees,
} from "@/lib/viz";

/**
 * Dev-only reference for the visual foundations (9 Nov 2026): every role in
 * styles/system.css, the type rungs and spacing/radius roles in globals.css,
 * rendered live from the tokens, so what you see here is what the product
 * uses. Colour primitives live on /dev/palette.
 */

const Section = ({
  id,
  title,
  lede,
  children,
}: {
  id: string;
  title: string;
  lede: string;
  children: React.ReactNode;
}) => (
  <section id={id} className="scroll-mt-6 border-t border-pi-line pt-8">
    <h2 className="text-h2 text-pi-ink">{title}</h2>
    <p className="mt-2 max-w-2xl text-body text-pi-body">{lede}</p>
    <div className="mt-6">{children}</div>
  </section>
);

const Token = ({ children }: { children: React.ReactNode }) => (
  <code className="font-mono text-caption text-pi-faint">{children}</code>
);

const Row = ({
  name,
  token,
  use,
  children,
}: {
  name: string;
  token: string;
  use: string;
  children: React.ReactNode;
}) => (
  <div className="grid grid-cols-1 items-center gap-4 border-b border-pi-line py-4 sm:grid-cols-[160px_1fr_280px]">
    <div>
      <p className="text-small font-medium text-pi-ink">{name}</p>
      <Token>{token}</Token>
    </div>
    <div className="min-w-0">{children}</div>
    <p className="text-small text-pi-body">{use}</p>
  </div>
);

const TYPE = [
  ["display", "Display · 32/40 · 700", "Rare page-level heading"],
  ["h1", "Heading 1 · 24/32 · 600", "Page title (sr-only), big headings"],
  ["h2", "Heading 2 · 20/28 · 600", "Dialog titles"],
  ["h3", "Heading 3 · 18/24 · 600", "Sheet, panel and empty-state titles"],
  ["title", "Title · 16/24 · 600", "Card and section titles"],
  ["lead", "Lead · 16/24 · 400", "Intro lines"],
  ["body", "Body · 14/20 · 400", "Running text"],
  ["label", "Label · 14/20 · 500", "Field labels, controls, tabs, headers"],
  ["small", "Small · 14/20 · 400", "Table cells, dense text"],
  ["caption", "Caption · 12/16 · 400", "Meta lines, helper text, chart labels"],
  ["overline", "OVERLINE · 12/16 · 600", "Uppercase section labels only"],
  ["figure", "Figure · 28/36 · 300", "KPI and summary figures (tabular)"],
] as const;

// Literal class names so Tailwind compiles them.
const TYPE_CLASS: Record<string, string> = {
  display: "text-display",
  h1: "text-h1",
  h2: "text-h2",
  h3: "text-h3",
  title: "text-title",
  lead: "text-lead",
  body: "text-body",
  label: "text-label",
  small: "text-small",
  caption: "text-caption",
  overline: "text-overline uppercase",
  figure: "fig text-figure",
};

const SPACE = [
  ["2", "Hairline nudge"],
  ["4", "Icon to label inside a chip"],
  ["8", "gap-inline: icon to label, items in a row"],
  ["12", "gap-stack: label to field, title to body"],
  ["16", "gap-field / p-card: fields, card padding, cards"],
  ["20", "p-card-lg: large card padding"],
  ["24", "p-section / px-page: sections, page gutter"],
  ["32", "section-gap: between sections"],
  ["48", "Empty-state breathing room"],
] as const;

const RADIUS = [
  ["0", "--", "Table cells, edge-to-edge tables, the top bar"],
  ["xs", "--radius-xs", "4 · checkboxes, badges, kbd, menu items"],
  ["sm", "--radius-sm", "6 · every button, input, select, chip"],
  ["md", "--radius-md", "8 · menus, popovers, cards, table frames"],
  ["lg", "--radius-lg", "12 · dialogs only"],
  ["full", "999px", "Avatars, dots, switches, status pills"],
] as const;

const ELEVATION = [
  ["0", "--elevation-0", "Page, cards, tables: a hairline does the work"],
  ["1", "--elevation-1", "Controls resting on a surface"],
  ["2", "--elevation-2", "Menus, popovers, toasts, tooltips, bulk bar"],
  ["3", "--elevation-3", "Dialogs, sheets, the Jump to palette"],
] as const;

const MOTION = [
  ["fast", "100ms", "Press, toggle, checkbox, colour on hover"],
  ["base", "150ms", "Hover fills, tooltips, focus rings"],
  ["moderate", "200ms", "Menus, popovers, tabs, accordions"],
  ["slow", "250ms", "Dialogs, sheets, panels in"],
  ["slower", "400ms", "Longest UI move; page-level reveals"],
] as const;

const SERIES = ["Blue", "Teal", "Violet", "Orange", "Magenta"];

const sample = [
  { m: "Jun", a: 4200000, b: 3100000 },
  { m: "Jul", a: 5100000, b: 3600000 },
  { m: "Aug", a: 4800000, b: 3900000 },
  { m: "Sep", a: 6200000, b: 4100000 },
];

const MotionDemo = ({ dur }: { dur: string }) => {
  const [on, setOn] = React.useState(false);
  return (
    <button
      type="button"
      onClick={() => setOn((v) => !v)}
      className="relative h-8 w-full max-w-[320px] rounded-sm bg-pi-fill"
      aria-label={`Play the ${dur} transition`}
    >
      <span
        className="absolute left-1 top-1 size-6 rounded-xs bg-pi-brand"
        style={{
          transform: on ? "translateX(calc(320px - 40px))" : "none",
          transition: `transform var(--duration-${dur}) var(--ease-standard)`,
        }}
      />
    </button>
  );
};

export default function FoundationsReference() {
  const nav = [
    ["type", "Typography"],
    ["space", "Spacing"],
    ["sizing", "Sizing"],
    ["colour", "Colour"],
    ["radius", "Shape & radius"],
    ["lines", "Lines & borders"],
    ["elevation", "Elevation"],
    ["icons", "Iconography"],
    ["imagery", "Imagery"],
    ["viz", "Data visualisation"],
    ["motion", "Motion"],
  ];
  return (
    <main className="min-h-screen bg-background">
      <div className="mx-auto max-w-5xl px-6 py-10">
        <p className="text-overline font-semibold uppercase tracking-caps text-pi-faint">
          FinOps · foundations
        </p>
        <h1 className="mt-1 text-h1 text-pi-ink">Visual foundations</h1>
        <p className="mt-2 max-w-2xl text-body text-pi-body">
          A ledger, not a landing page: precise, quiet, dense. Depth comes from
          hairlines and tone; shadows only for things that float. Every value
          here is a role in <Token>styles/system.css</Token> or{" "}
          <Token>globals.css</Token>, and <Token>npm run foundations:check</Token>{" "}
          fails on anything else.
        </p>
        <nav className="mt-6 flex flex-wrap gap-2" aria-label="Sections">
          {nav.map(([id, label]) => (
            <a
              key={id}
              href={`#${id}`}
              className="rounded-sm border border-pi-line-2 px-3 py-1 text-small text-pi-body transition-colors duration-base hover:border-pi-line-strong hover:text-pi-ink"
            >
              {label}
            </a>
          ))}
        </nav>

        <div className="mt-10 space-y-section-gap">
          <Section
            id="type"
            title="Typography"
            lede="IBM Plex Sans (variable) for the UI, Plex Mono for IDs, Source Serif for Dex answers. Eight sizes on a 4px baseline (12 · 14 · 16 · 18 · 20 · 24 · 28 · 32), twelve roles, five weights with one job each: 300 large figures, 400 text, 500 labels and controls, 600 titles and totals, 700 display."
          >
            <div className="mb-6 grid grid-cols-5 gap-4 rounded-md bg-pi-sunken p-card">
              {[
                ["300", "Light", "font-light"], // type-exempt: weight specimen
                ["400", "Regular", "font-normal"],
                ["500", "Medium", "font-medium"],
                ["600", "Semibold", "font-semibold"],
                ["700", "Bold", "font-bold"], // type-exempt: weight specimen
              ].map(([w, n, c]) => (
                <div key={w}>
                  <p className={`text-h2 text-pi-ink ${c}`}>Ag ₹ 12</p>
                  <p className="text-caption text-pi-body">
                    {w} · {n}
                  </p>
                </div>
              ))}
            </div>
            {TYPE.map(([role, name, use]) => (
              <Row key={role} name={name} token={`text-${role}`} use={use}>
                <p className={`${TYPE_CLASS[role]} truncate text-pi-ink`}>
                  {role === "figure" ? "₹45,15,000.00" : "Movewell Logistics Ltd"}
                </p>
              </Row>
            ))}
          </Section>

          <Section
            id="space"
            title="Spacing"
            lede="An 8-point grid with 4 for fine-tuning. Inside is always tighter than outside: control padding < field gap < card padding < card gap < section < page gutter."
          >
            {SPACE.map(([px, use]) => (
              <Row key={px} name={`${px}px`} token={`${Number(px) / 4}`} use={use}>
                <span
                  className="block h-3 rounded-xs bg-pi-brand-tint ring-1 ring-inset ring-pi-brand-border"
                  style={{ width: `${px}px` }}
                />
              </Row>
            ))}
          </Section>

          <Section
            id="sizing"
            title="Sizing"
            lede="Controls take their height from where they sit, on a 4px ladder. Dialogs come in four widths; side sheets in one. Breakpoints are Tailwind's: lg 1024 is the operator minimum, design at 1440."
          >
            {[
              ["xs · 20", "h-control-xs", "Icon buttons in a cell or chip", "var(--control-xs)"],
              ["24", "h-control-compact", "Compact chips, count pills", "var(--control-compact)"],
              ["sm · 28", "h-control-sm", "Toolbar icon buttons, dense rows", "var(--control-sm)"],
              ["md · 32", "h-control", "Default: buttons, inputs, selects, chips", "var(--control-md)"],
              ["36", "h-control-nav", "Sidebar items, top-bar controls", "var(--control-nav)"],
              ["field · 38", "h-control-field", "Review and master form fields", "var(--control-field)"],
              ["lg · 40", "h-control-lg", "Primary actions on empty states", "var(--control-lg)"],
            ].map(([n, t, use, h]) => (
              <Row key={t} name={n} token={t} use={use}>
                <span
                  className="flex w-40 items-center rounded-sm border border-pi-line-2 bg-background px-3 text-small text-pi-body"
                  style={{ height: h }}
                >
                  Label
                </span>
              </Row>
            ))}
            <div className="mt-6 space-y-2">
              {[
                ["sm · 480", "max-w-dialog-sm", "Confirmations, short forms", 480],
                ["md · 640", "max-w-dialog-md", "Forms, mapping, settings", 640],
                ["lg · 960", "max-w-dialog-lg", "Tables, previews, journeys", 960],
                ["sheet · 440", "max-w-sheet", "Side sheets (history, details)", 440],
              ].map(([n, t, use, w]) => (
                <div key={t as string} className="flex items-center gap-4">
                  <span
                    className="block h-3 rounded-xs bg-pi-brand-tint ring-1 ring-inset ring-pi-brand-border"
                    style={{ width: `${(w as number) / 2}px` }}
                  />
                  <span className="text-small text-pi-ink">{n as string}</span>
                  <Token>{t as string}</Token>
                  <span className="text-small text-pi-body">{use as string}</span>
                </div>
              ))}
            </div>
          </Section>

          <Section
            id="colour"
            title="Colour"
            lede="Ink plus one brand blue. Status colours (success, warning, danger) mean only that and always come with a word or icon. Text and icons on a fill use on-fill. Full ramps: /dev/palette."
          >
            <div className="grid grid-cols-2 gap-4 sm:grid-cols-4">
              {[
                ["Ink", "var(--pi-ink)", "pi-ink"],
                ["Body", "var(--pi-body)", "pi-body"],
                ["Faint", "var(--pi-faint)", "pi-faint"],
                ["Brand", "var(--pi-brand)", "pi-brand"],
                ["Brand tint", "var(--pi-brand-tint)", "pi-brand-tint"],
                ["Success", "var(--pi-success)", "pi-success"],
                ["Warning", "var(--pi-warning)", "pi-warning"],
                ["Danger", "var(--pi-danger)", "pi-danger"],
              ].map(([name, v, t]) => (
                <div key={name} className="rounded-md border border-pi-line p-3">
                  <span
                    className="block h-10 rounded-sm"
                    style={{ background: v }}
                  />
                  <p className="mt-2 text-small font-medium text-pi-ink">{name}</p>
                  <Token>{t}</Token>
                </div>
              ))}
            </div>
          </Section>

          <Section
            id="radius"
            title="Shape & radius"
            lede="One medium personality, anchored on 6px buttons. Radius follows nesting: a child is smaller than its parent (a 6px button inside an 8px card inside a 12px dialog)."
          >
            {RADIUS.map(([n, t, use]) => (
              <Row key={n} name={n} token={t} use={use}>
                <span
                  className="block h-10 w-24 border border-pi-line-2 bg-pi-fill"
                  style={{
                    borderRadius:
                      n === "0" ? 0 : n === "full" ? 999 : `var(--radius-${n})`,
                  }}
                />
              </Row>
            ))}
          </Section>

          <Section
            id="lines"
            title="Lines & borders"
            lede="Three weights and three tones. A border separates; it is never decoration. Inset edges mark selection; rings mark focus."
          >
            {[
              ["Subtle", "--line-subtle · 1px", "Dividers inside a surface, table rules", "var(--line-subtle)", 1],
              ["Default", "--line-default · 1px", "Control and card edges", "var(--line-default)", 1],
              ["Emphasis", "--line-emphasis · 1px", "Hover edge, strong separators", "var(--line-emphasis)", 1],
              ["Strong", "--border-strong · 2px", "Active tab, selected card", "var(--pi-brand)", 2],
              ["Indicator", "--border-indicator · 3px", "Active row / nav rail", "var(--pi-brand)", 3],
            ].map(([n, t, use, c, w]) => (
              <Row key={n as string} name={n as string} token={t as string} use={use as string}>
                <span
                  className="block w-full max-w-[320px]"
                  style={{ borderTop: `${w}px solid ${c}` }}
                />
              </Row>
            ))}
            <Row name="Focus ring" token="shadow-focus" use="Every focusable control">
              <span className="inline-block h-9 w-40 rounded-sm border border-pi-brand bg-background shadow-focus" />
            </Row>
          </Section>

          <Section
            id="elevation"
            title="Elevation"
            lede="Four levels. Resting surfaces are flat. Dark mode deepens the shadow and adds a hairline, because dark shadows barely read."
          >
            <div className="grid grid-cols-2 gap-6 bg-pi-sunken p-6 sm:grid-cols-4">
              {ELEVATION.map(([n, t, use]) => (
                <div key={n}>
                  <span
                    className="block h-20 rounded-md border border-pi-line bg-background"
                    style={{ boxShadow: `var(${t})` }}
                  />
                  <p className="mt-3 text-small font-medium text-pi-ink">
                    Level {n} · <Token>shadow-e{n}</Token>
                  </p>
                  <p className="text-caption text-pi-body">{use}</p>
                </div>
              ))}
            </div>
          </Section>

          <Section
            id="icons"
            title="Iconography"
            lede="One family (the in-house Lucide-derived set), one stroke: 1.75, or 2 at 12px. Icons take currentColor from the text beside them. The sparkle means only “the AI decided this value”."
          >
            {[
              ["xs", "12px", "Inside 20px chips and kbd hints", 12],
              ["sm", "16px", "Default: buttons, inputs, table actions", 16],
              ["md", "20px", "Nav rail, glyph tiles", 20],
              ["lg", "24px", "Page-level empty states", 24],
            ].map(([n, px, use, s]) => (
              <Row key={n as string} name={`${n} · ${px}`} token={`size-icon-${n}`} use={use as string}>
                <span className="flex items-center gap-4 text-pi-body">
                  {[Inbox, FileText, Upload, Search, Check, Sparkle].map((I, i) => (
                    <I key={i} style={{ width: s as number, height: s as number }} />
                  ))}
                </span>
              </Row>
            ))}
          </Section>

          <Section
            id="imagery"
            title="Imagery"
            lede="No stock photography, no decorative illustration, no gradients on surfaces. Images are content: the source document, glyph tiles for empty states, initials avatars."
          >
            <div className="grid gap-6 sm:grid-cols-3">
              <div>
                <div className="grid h-32 place-items-center rounded-md bg-pi-sunken p-4">
                  <span className="block h-full w-20 rounded-xs border border-pi-line-2 bg-canvas shadow-e1" />
                </div>
                <p className="mt-2 text-small font-medium text-pi-ink">Document canvas</p>
                <p className="text-caption text-pi-body">White in both themes, hairline, level 1</p>
              </div>
              <div>
                <div className="grid h-32 place-items-center rounded-md bg-pi-sunken">
                  <span className="grid size-10 place-items-center rounded-md bg-pi-fill text-pi-body">
                    <Inbox className="size-5" />
                  </span>
                </div>
                <p className="mt-2 text-small font-medium text-pi-ink">Glyph tile</p>
                <p className="text-caption text-pi-body">20px icon, 40px tile, radius md</p>
              </div>
              <div>
                <div className="flex h-32 items-center justify-center gap-3 rounded-md bg-pi-sunken">
                  <span className="grid size-6 place-items-center rounded-full bg-pi-fill text-caption font-semibold text-pi-body">PR</span>
                  <span className="grid size-8 place-items-center rounded-full bg-pi-fill text-small font-semibold text-pi-body">SB</span>
                </div>
                <p className="mt-2 text-small font-medium text-pi-ink">Avatar</p>
                <p className="text-caption text-pi-body">Initials, 24 / 32px, radius full</p>
              </div>
            </div>
          </Section>

          <Section
            id="viz"
            title="Data visualisation"
            lede="Brand blue first, then hues that are never status colours, in a fixed order. Validated for colour-blind separation in both themes. Neutral is for comparison and estimates only. One y-axis per chart; recessive grid; 4px data ends; 2px lines."
          >
            <div className="flex flex-wrap gap-4">
              {VIZ.series.map((c, i) => (
                <div key={c} className="flex items-center gap-2">
                  <span className="size-4 rounded-xs" style={{ background: c }} />
                  <span className="text-small text-pi-ink">
                    {i + 1} · {SERIES[i]}
                  </span>
                </div>
              ))}
              <div className="flex items-center gap-2">
                <span className="size-4 rounded-xs" style={{ background: VIZ.neutral }} />
                <span className="text-small text-pi-ink">Comparison</span>
              </div>
            </div>
            <div className="mt-6 grid gap-card lg:grid-cols-2">
              <div className="h-64 rounded-md border border-pi-line p-card">
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart data={sample} {...BAR_GROUP}>
                    <CartesianGrid {...GRID} />
                    <XAxis {...X_AXIS} dataKey="m" />
                    <YAxis {...Y_AXIS} tickFormatter={compactRupees} />
                    <Tooltip {...TOOLTIP} />
                    <Legend {...LEGEND} />
                    <Bar {...BAR} dataKey="a" name="Revenue" fill={VIZ.series[0]} />
                    <Bar {...BAR} dataKey="b" name="Expense" fill={VIZ.series[1]} />
                  </BarChart>
                </ResponsiveContainer>
              </div>
              <div className="h-64 rounded-md border border-pi-line p-card">
                <ResponsiveContainer width="100%" height="100%">
                  <LineChart data={sample}>
                    <CartesianGrid {...GRID} />
                    <XAxis {...X_AXIS} dataKey="m" />
                    <YAxis {...Y_AXIS} tickFormatter={compactRupees} />
                    <Tooltip {...TOOLTIP} />
                    <Legend {...LEGEND} />
                    <Line {...LINE} dataKey="a" name="Scheduled" stroke={VIZ.series[0]} />
                    <Line {...LINE} dataKey="b" name="Estimated" stroke={VIZ.neutral} strokeDasharray="4 4" />
                  </LineChart>
                </ResponsiveContainer>
              </div>
            </div>
          </Section>

          <Section
            id="motion"
            title="Motion"
            lede="Precise and restrained, as a finance tool should be. Decelerate in, accelerate out, no overshoot; exits ~70% of the entrance. Only transform, opacity and colour animate. Reduced motion turns it all off. Click a track to play it."
          >
            {MOTION.map(([n, ms, use]) => (
              <Row key={n} name={`${n} · ${ms}`} token={`duration-${n}`} use={use}>
                <MotionDemo dur={n} />
              </Row>
            ))}
            <div className="mt-6 flex flex-wrap gap-3">
              <Button>Primary</Button>
              <Button variant="secondary">Secondary</Button>
              <Button variant="outline">Outline</Button>
              <Button variant="ghost">Ghost</Button>
              <Button disabled>Disabled</Button>
            </div>
          </Section>
        </div>
      </div>
    </main>
  );
}
