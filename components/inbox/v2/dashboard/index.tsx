import React, { useEffect, useState } from "react";
import { useRouter } from "next/router";
import { Bar, Line, CartesianGrid, Cell, ComposedChart, LabelList, ReferenceDot, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts";
import { Button } from "@/components/ui/button";
import { PageDialog } from "@/components/inbox/v2/ui";
import FeaturePage from "@/components/inbox/v2/automation/common/feature-page";
import { NeoStar, ArrowUp, ChevronRight, Download } from "@/components/icons";
import {
  addForecastNote,
  exportMis,
  useDashboard,
} from "@/hooks/pages/inbox/use-dashboard";
import {
  compact,
  marginOf,
  monthName,
  netOf,
  opexTotal,
  useOwnerDashboard,
} from "@/hooks/pages/inbox/use-owner-insights";
import { useStartChat } from "@/hooks/pages/neo/use-start-chat";
import { OPEX_LABEL, type OwnerMonth } from "@/config/pages/inbox/mock-owner";
import { rupees } from "@/utils/pages/inbox/ai-calculations";
import { companyOf } from "@/components/inbox/v2/store";
import { compactRupees } from "@/lib/viz";
import { cn } from "@/lib/utils";

/**
 * Owner dashboard (10 Nov 2026, sixth pass: one story per measure). The
 * user: the chart followed the KPI cards but "the rest looks irrelevant
 * around it… random"; fewer stats, each clearly defined. So the page has
 * three bands and every card belongs to one:
 *   1  Three measures (revenue · net profit · cash). Picking one sets the
 *      focus card; gross margin lives inside the profit story.
 *   2  The focus card: that measure's six month-ends as bars (the open month
 *      dark) and, beside it, what drove it, always in one form: a headline
 *      sentence, a line of context, a ranked bar list, one action.
 *        Revenue   billed → how much is still to collect, by age
 *        Profit    the drivers against last month
 *        Cash      in, out, owed both ways; the low point ahead
 *   3  What needs you: Dex's ranked actions · the government's deadlines.
 * Grid is 2 : 1 throughout, so the chart sits under the first two measures
 * and the drivers under the third. One chart hue; status colours only on
 * deltas, Dex's dots and deadlines. Styles: "Owner dashboard, one story per
 * measure" (od-*) in styles/neo-workspace.css.
 */
type Metric = "revenue" | "net" | "cash";
const METRICS: {
  id: Metric;
  label: string;
  /** What the number is, in one line, under the figure. */
  hint: string;
  value: (m: OwnerMonth) => number;
}[] = [
  { id: "revenue", label: "Revenue", hint: "Invoiced this month", value: (m) => m.revenue },
  { id: "net", label: "Net profit", hint: "Revenue less every cost", value: netOf },
  { id: "cash", label: "Cash in bank", hint: "Balance at month end", value: (m) => m.bank },
];

/* One hue. */
/* Colour roles from foundations §11 (styles/system.css): never raw ramps. */
const HIGHLIGHT = "var(--viz-highlight)";
const CONTEXT = "var(--viz-context)";

const AXIS_X = { tickLine: false, axisLine: false, tick: { fill: "var(--viz-label)" }, tickMargin: 10 } as const;
const AXIS_Y = { tickLine: false, axisLine: false, tick: { fill: "var(--viz-label)" }, width: 48, tickCount: 4 } as const;
const GRID = { stroke: "var(--viz-grid)", vertical: false } as const;

const useReducedMotion = () => {
  const [reduce, setReduce] = useState(false);
  useEffect(() => {
    const q = window.matchMedia("(prefers-reduced-motion: reduce)");
    setReduce(q.matches);
    const on = () => setReduce(q.matches);
    q.addEventListener("change", on);
    return () => q.removeEventListener("change", on);
  }, []);
  return reduce;
};

const Tip = ({ label, rows }: { label?: string; rows: { name: string; value: string; swatch?: string; strong?: boolean }[] }) => (
  <div className="od-tip">
    {label ? <p className="od-tip-label">{label}</p> : null}
    {rows.map((r) => (
      <p key={r.name} className={cn("od-tip-row", r.strong && "is-strong")}>
        <span>
          {r.swatch ? <i style={{ background: r.swatch }} /> : null}
          {r.name}
        </span>
        <b className="fig">{r.value}</b>
      </p>
    ))}
  </div>
);

const Delta = ({ now, was, pts, higherIsBetter = true, vs }: { now: number; was?: number; pts?: boolean; higherIsBetter?: boolean; vs?: string }) => {
  if (was === undefined) return <span className="od-delta is-flat">First month</span>;
  const d = pts ? now - was : was ? ((now - was) / Math.abs(was)) * 100 : 0;
  if (Math.abs(d) < 0.05)
    return (
      <span className="od-delta is-flat">
        Flat{vs ? <em> vs {vs}</em> : null}
      </span>
    );
  const good = d >= 0 === higherIsBetter;
  return (
    <span className={cn("od-delta", good ? "is-good" : "is-bad")}>
      <ArrowUp className={cn("size-icon-xs", d < 0 && "rotate-180")} />
      {pts ? `${Math.abs(d).toFixed(1)} pts` : `${Math.abs(d).toFixed(1)}%`}
      {vs ? <em> vs {vs}</em> : null}
    </span>
  );
};

const Card = ({
  title,
  meta,
  action,
  className,
  children,
}: {
  title: React.ReactNode;
  meta?: React.ReactNode;
  action?: React.ReactNode;
  className?: string;
  children: React.ReactNode;
}) => (
  <section className={cn("od-card", className)}>
    <header className="od-card-head">
      <div className="min-w-0">
        <h2>{title}</h2>
        {meta ? <p>{meta}</p> : null}
      </div>
      {action}
    </header>
    {children}
  </section>
);

/* The drivers panel picks its form by the data's job (dataviz: choosing a
 * form), so each measure gets the honest picture, not one shared list:
 *   Split      one whole split into ordered parts → a thin segmented bar
 *              (ordinal ramp, 2px gaps) over a list with swatch, share, amount
 *   Diverging  signed contributions → bars from a zero line, left = hurt
 *              (adverse), right = helped (favourable); the sign is printed too
 *   Pairs      two comparisons → paired bars on one scale per group, the net
 *              under each pair; flows and balances never share a scale
 * Figures stay in ink. */
type Fill = "ord-1" | "ord-2" | "ord-3" | "ord-4" | "ord-5" | "favourable" | "adverse";
type Part = { label: string; value: number; fill: Fill };
type Move = { label: string; value: number };
type Pair = { title: string; a: { label: string; value: number; fill: Fill }; b: { label: string; value: number; fill: Fill }; net: string };
type Viz = { kind: "split"; parts: Part[] } | { kind: "diverging"; moves: Move[] } | { kind: "pairs"; pairs: Pair[] };

const Split = ({ parts }: { parts: Part[] }) => {
  const total = parts.reduce((n, p) => n + p.value, 0) || 1;
  return (
    <div className="od-split">
      <div className="od-split-bar" role="img" aria-label={parts.map((p) => `${p.label} ${compact(p.value)}`).join(", ")}>
        {parts.map((p) =>
          p.value > 0 ? <span key={p.label} style={{ flexGrow: p.value, background: `var(--viz-${p.fill})` }} /> : null
        )}
      </div>
      <ul className="od-split-rows">
        {parts.map((p) => (
          <li key={p.label}>
            <i style={{ background: `var(--viz-${p.fill})` }} aria-hidden />
            <span className="od-split-name">{p.label}</span>
            <span className="od-split-share fig">{Math.round((p.value / total) * 100)}%</span>
            <b className="fig">{compact(p.value)}</b>
          </li>
        ))}
      </ul>
    </div>
  );
};

const Diverging = ({ moves }: { moves: Move[] }) => {
  const max = Math.max(...moves.map((m) => Math.abs(m.value)), 1);
  return (
    <ul className="od-div">
      {moves.map((m) => {
        const w = `${(Math.abs(m.value) / max) * 50}%`;
        return (
          <li key={m.label}>
            <span className="od-row-top">
              <span className="od-row-name">{m.label}</span>
              <b className="fig">{Math.abs(m.value) < 1 ? "–" : signed(m.value)}</b>
            </span>
            <span className="od-div-plot" aria-hidden>
              <span
                className="od-div-bar"
                style={m.value < 0 ? { right: "50%", width: w, background: "var(--viz-adverse)" } : { left: "50%", width: w, background: "var(--viz-favourable)" }}
              />
            </span>
          </li>
        );
      })}
      <li className="od-div-legend" aria-hidden>
        <span>← Hurt profit</span>
        <span>Helped profit →</span>
      </li>
    </ul>
  );
};

const Pairs = ({ pairs }: { pairs: Pair[] }) => (
  <div className="od-pairs">
    {pairs.map((p) => {
      const max = Math.max(p.a.value, p.b.value, 1);
      return (
        <section key={p.title}>
          <p className="od-pairs-title">{p.title}</p>
          {[p.a, p.b].map((x) => (
            <div key={x.label} className="od-pairs-row">
              <span className="od-row-top">
                <span className="od-row-name">{x.label}</span>
                <b className="fig">{compact(x.value)}</b>
              </span>
              <span className="od-pairs-plot" aria-hidden>
                <span style={{ width: `${(x.value / max) * 100}%`, background: `var(--viz-${x.fill})` }} />
              </span>
            </div>
          ))}
          <p className="od-pairs-net">{p.net}</p>
        </section>
      );
    })}
  </div>
);

const signed = (n: number) => (n > 0 ? `+${compact(n)}` : n < 0 ? compact(n) : "0");

const Dashboard = ({ company }: { company: string }) => {
  const router = useRouter();
  const startChat = useStartChat();
  const reduce = useReducedMotion();
  const [monthIdx, setMonthIdx] = useState<number | undefined>(undefined);
  const o = useOwnerDashboard(company, monthIdx);
  const [metric, setMetric] = useState<Metric>("revenue");
  const period = o.cur?.month === "2026-08" ? "2026-08" : "2026-09";
  const d = useDashboard(company, period);
  const [source, setSource] = useState(false);
  const [note, setNote] = useState("");
  const [noting, setNoting] = useState(false);
  const [error, setError] = useState("");
  const name = companyOf(company)?.name ?? "This company";
  const anim = { isAnimationActive: !reduce, animationDuration: 600, animationEasing: "ease-out" as const };

  if (!o.series.length || !o.cur)
    return (
      <div className="dashboard-view flex min-h-0 min-w-0 flex-1">
        <FeaturePage title="Dashboard">
          <p className="text-body text-pi-body">
            No monthly figures are available for {name} yet. They appear once the books are synced.
          </p>
        </FeaturePage>
      </div>
    );

  const cur = o.cur;
  const prev = o.prev;
  const m = METRICS.find((x) => x.id === metric)!;
  const bars = o.series.map((s, i) => ({ label: s.label, i, value: m.value(s), revenue: s.revenue, costs: s.cogs + opexTotal(s), net: netOf(s), bank: s.bank }));

  /* Header sentence */
  const dNet = prev ? netOf(cur) - netOf(prev) : 0;
  const growth = prev ? ((cur.revenue - prev.revenue) / prev.revenue) * 100 : 0;
  const steps = o.bridge.filter((s) => s.kind === "step");
  const mover = steps.filter((s) => Math.sign(s.delta) === Math.sign(dNet)).sort((a, b) => Math.abs(b.delta) - Math.abs(a.delta))[0];
  const pct = prev ? Math.abs((dNet / Math.abs(netOf(prev) || 1)) * 100).toFixed(1) : "";
  const summary = prev ? (
    <>
      Profit {dNet < 0 ? "fell" : "rose"} <b>{pct}%</b> to <b>{compact(netOf(cur))}</b>{" "}
      {Math.abs(growth) < 0.5 ? "on flat sales" : growth > 0 ? `as sales rose ${growth.toFixed(1)}%` : `as sales fell ${Math.abs(growth).toFixed(1)}%`}
      {mover ? (
        <>
          ; {mover.label.toLowerCase()} {dNet < 0 ? "took" : "added"} <b>{compact(Math.abs(mover.delta))}</b> of the {compact(Math.abs(dNet))}.
        </>
      ) : (
        "."
      )}
    </>
  ) : (
    <>Profit was <b>{compact(netOf(cur))}</b>.</>
  );

  /* The drivers panel for the picked measure: headline, context, rows, action. */
  const dso = (s: OwnerMonth) => Math.round(s.debtors / (s.revenue / 30));
  const weeks = o.forecast.weeks;
  const low = weeks.reduce((acc, w, i) => (w.estimated < acc.v ? { v: w.estimated, i } : acc), { v: Infinity, i: 0 });
  const pastDueShare = o.ageing.reduce((n, a) => n + a.amount, 0) ? (o.pastDue / o.ageing.reduce((n, a) => n + a.amount, 0)) * 100 : 0;
  const story: {
    title: string;
    verdict: { label: string; tone: "good" | "warn" | "bad" };
    figure: string;
    figureLabel: string;
    context: string;
    viz: Viz;
    action?: { label: string; run: () => void };
  } =
    metric === "revenue"
      ? {
          title: "Still to collect",
          verdict: pastDueShare > 35 ? { label: "Collections slipping", tone: "bad" } : pastDueShare > 15 ? { label: "Watch collections", tone: "warn" } : { label: "Collections on track", tone: "good" },
          figure: compact(cur.debtors),
          figureLabel: "not yet paid",
          context: `Customers take ${dso(cur)} days to pay${prev ? `, ${dso(cur) === dso(prev) ? "same as" : `${Math.abs(dso(cur) - dso(prev))} ${dso(cur) > dso(prev) ? "slower than" : "faster than"}`} ${prev.label}` : ""}.`,
          viz: {
            kind: "split",
            parts: o.ageing.map((a, n) => ({
              label: a.bucket === "Not due" ? "Not yet due" : `${a.bucket} days late`,
              value: a.amount,
              fill: (["ord-1", "ord-2", "ord-3", "ord-4", "ord-5"] as Fill[])[Math.min(n + 5 - o.ageing.length, 4)],
            })),
          },
          action: o.overdueTotal > 0 ? { label: `Draft reminders for ${compact(o.overdueTotal)} overdue`, run: () => void startChat("Draft collection reminders") } : { label: "Who owes us", run: () => void startChat("Who owes us money?") },
        }
      : metric === "net"
        ? {
            title: prev ? `What moved it since ${prev.label}` : "What moved it",
            verdict: dNet < 0 ? { label: `Down on ${prev?.label ?? "last month"}`, tone: "bad" } : { label: `Up on ${prev?.label ?? "last month"}`, tone: "good" },
            figure: prev ? `${dNet < 0 ? "−" : "+"}${compact(Math.abs(dNet))}` : compact(netOf(cur)),
            figureLabel: prev ? `profit vs ${prev.label}` : "net profit",
            context: `Gross margin ${marginOf(cur).toFixed(1)}%${prev ? ` (${(marginOf(cur) - marginOf(prev) >= 0 ? "+" : "−") + Math.abs(marginOf(cur) - marginOf(prev)).toFixed(1)} pts)` : ""} · overheads ${compact(opexTotal(cur))}.`,
            viz: { kind: "diverging", moves: [...steps].sort((a, b) => Math.abs(b.delta) - Math.abs(a.delta)).map((s) => ({ label: s.label, value: s.delta })) },
            action: { label: "See the ledgers", run: () => setSource(true) },
          }
        : {
            title: "Money in and out",
            verdict: cur.cashOut > cur.cashIn ? { label: "Spending ran ahead", tone: "warn" } : { label: "Cash building", tone: "good" },
            figure: Number.isFinite(low.v) && weeks[low.i] ? compact(low.v) : compact(cur.bank),
            figureLabel: Number.isFinite(low.v) && weeks[low.i] ? `low point, ${weeks[low.i].week}` : "in bank",
            context: `The next 10 weeks, counting bills due and receipts expected.`,
            viz: {
              kind: "pairs",
              pairs: [
                {
                  title: `Cash in ${monthName(cur)}`,
                  a: { label: "Came in", value: cur.cashIn, fill: "favourable" },
                  b: { label: "Went out", value: cur.cashOut, fill: "adverse" },
                  net: `Net ${cur.cashIn - cur.cashOut >= 0 ? "+" : "−"}${compact(Math.abs(cur.cashIn - cur.cashOut))}`,
                },
                {
                  title: `Owed at ${cur.label} end`,
                  a: { label: "Customers owe you", value: cur.debtors, fill: "favourable" },
                  b: { label: "You owe suppliers", value: cur.creditors, fill: "adverse" },
                  net: `Net ${cur.debtors - cur.creditors >= 0 ? "+" : "−"}${compact(Math.abs(cur.debtors - cur.creditors))} in your favour`.replace("−", "−").replace(/Net −(.*) in your favour/, "Net −$1 against you"),
                },
              ],
            },
            action: { label: "Add a cash assumption", run: () => setNoting(true) },
          };

  return (
    <div className="dashboard-view flex min-h-0 min-w-0 flex-1">
      <FeaturePage title="Dashboard">
        <div className="od">
          <header className="od-top">
            <div className="min-w-0">
              <p className="od-top-meta">
                {name} · Monthly review · FY 2026–27
              </p>
              <h2 className="od-top-title">{monthName(cur)} 2026</h2>
            </div>
            <div className="od-top-controls">
              <div className="od-months" role="tablist" aria-label="Month">
                {o.series.map((s, i) => (
                  <button key={s.month} type="button" role="tab" aria-selected={i === o.i} onClick={() => setMonthIdx(i)}>
                    {s.label}
                  </button>
                ))}
              </div>
              <Button variant="outline" onClick={() => exportMis(company, period)}>
                <Download className="size-icon-sm" />
                Export MIS
              </Button>
            </div>
            <p className="od-top-sub">{summary}</p>
          </header>

          {/* Band 1 + 2 · the measures and the story of the picked one */}
          <h3 className="od-band">How {monthName(cur)} went</h3>
          <section className="od-focus" aria-label="How the month went">
            <div className="od-kpis" role="tablist" aria-label="Measure">
              {METRICS.map((k) => (
                <button key={k.id} type="button" role="tab" aria-selected={metric === k.id} className={cn("od-kpi", metric === k.id && "is-on")} onClick={() => setMetric(k.id)}>
                  <span className="od-kpi-label">{k.label}</span>
                  <span className="od-kpi-hint">{k.hint}</span>
                  <span className="od-kpi-foot">
                    <span className="od-kpi-value">{compact(k.value(cur))}</span>
                    <Delta now={k.value(cur)} was={prev ? k.value(prev) : undefined} vs={prev?.label} />
                  </span>
                </button>
              ))}
            </div>

            <div className="od-story">
              <div className="od-story-chart">
                <header className="od-story-head">
                  <h2>
                    {m.label}, {o.series[0].label}–{o.series[o.series.length - 1].label}
                  </h2>
                  <p>{metric === "cash" ? "Bank balance at each month end" : metric === "net" ? "Profit after cost of goods and overheads, by month" : "Invoiced sales, by month"} · click to open a month</p>
                </header>
                <div className="od-plot">
                  <ResponsiveContainer width="100%" height="100%">
                    <ComposedChart
                      data={bars}
                      margin={{ top: 28, right: 16, bottom: 0, left: 0 }}
                      onClick={(e) => {
                        if (e?.activeTooltipIndex !== undefined) setMonthIdx(Number(e.activeTooltipIndex));
                      }}
                    >
                      <CartesianGrid {...GRID} />
                      <XAxis {...AXIS_X} dataKey="label" padding={metric === "cash" ? { left: 24, right: 24 } : undefined} />
                      {/* Bars must start at zero; a balance line may not, so its axis hugs the data. */}
                      <YAxis
                        {...AXIS_Y}
                        tickFormatter={compactRupees}
                        domain={metric === "cash" ? [(v: number) => Math.floor((v * 0.9) / 5e7) * 5e7, (v: number) => Math.ceil((v * 1.06) / 5e7) * 5e7] : [0, "auto"]}
                        tickCount={5}
                      />
                      <Tooltip
                        cursor={metric === "cash" ? { stroke: "var(--pi-line-strong)", strokeWidth: 1 } : { fill: "var(--pi-fill)" }}
                        content={({ active, payload }) => {
                          const p = payload?.[0]?.payload as (typeof bars)[number] | undefined;
                          if (!active || !p) return null;
                          const s = o.series[p.i];
                          const rows =
                            metric === "net"
                              ? [
                                  { name: "Revenue", value: compact(p.revenue) },
                                  { name: "Costs", value: compact(p.costs) },
                                  { name: "Net profit", value: compact(p.net), strong: true },
                                ]
                              : metric === "cash"
                                ? [
                                    { name: "Came in", value: compact(s.cashIn) },
                                    { name: "Went out", value: compact(s.cashOut) },
                                    { name: "Month-end balance", value: compact(p.bank), strong: true },
                                  ]
                                : [
                                    { name: "Costs", value: compact(p.costs) },
                                    { name: "Revenue", value: compact(p.revenue), strong: true },
                                  ];
                          return <Tip label={`${monthName(s)} 2026`} rows={rows} />;
                        }}
                      />
                      {metric === "cash" ? (
                        /* A balance is a level, so a straight line through the month ends; no fill, because the axis does not start at zero. The open month carries the big dot and the label. */
                        <>
                          <Line type="linear" dataKey="value" stroke={HIGHLIGHT} strokeWidth={2} dot={{ r: 3, fill: HIGHLIGHT, stroke: "var(--pi-surface-panel)", strokeWidth: 2 }} activeDot={{ r: 4, fill: HIGHLIGHT, stroke: "var(--pi-surface-panel)", strokeWidth: 2 }} {...anim} />
                          <ReferenceDot
                            x={cur.label}
                            y={cur.bank}
                            r={4}
                            fill={HIGHLIGHT}
                            stroke="var(--pi-surface-panel)"
                            strokeWidth={2}
                            label={{ value: compact(cur.bank), position: "top", offset: 10, className: "od-bar-label is-on" }}
                          />
                        </>
                      ) : (
                        /* Monthly flows are discrete amounts, so columns: 24px at most, the open month in the accent and the only one labelled. */
                        <Bar dataKey="value" radius={[4, 4, 0, 0]} maxBarSize={24} cursor="pointer" {...anim}>
                          {bars.map((b) => (
                            <Cell key={b.label} fill={b.i === o.i ? HIGHLIGHT : CONTEXT} />
                          ))}
                          <LabelList
                            dataKey="value"
                            content={(lp: { x?: number | string; y?: number | string; width?: number | string; value?: string | number; index?: number }) =>
                              lp.index === o.i ? (
                                <text x={Number(lp.x ?? 0) + Number(lp.width ?? 0) / 2} y={Number(lp.y ?? 0) - 10} textAnchor="middle" className="od-bar-label is-on">
                                  {compact(Number(lp.value ?? 0))}
                                </text>
                              ) : null
                            }
                          />
                        </Bar>
                      )}
                    </ComposedChart>
                  </ResponsiveContainer>
                </div>
              </div>

              <div className="od-story-why">
                <header className="od-story-head">
                  <h2>{story.title}</h2>
                  <p>{story.context}</p>
                </header>
                <div className="od-story-figure">
                  <p>
                    <span className="od-story-num">{story.figure}</span>
                    {story.figureLabel}
                  </p>
                  <span className={cn("od-pill", `is-${story.verdict.tone}`)}>{story.verdict.label}</span>
                </div>
                {story.viz.kind === "split" ? <Split parts={story.viz.parts} /> : story.viz.kind === "diverging" ? <Diverging moves={story.viz.moves} /> : <Pairs pairs={story.viz.pairs} />}
                {story.action ? (
                  <button type="button" className="od-story-action" onClick={story.action.run}>
                    {story.action.label}
                    <ChevronRight className="size-icon-xs" />
                  </button>
                ) : null}
                {metric === "cash" && d.notes.length ? <p className="od-story-note">Assumes {d.notes.map((n) => n.text).join(" · ")}</p> : null}
              </div>
            </div>
          </section>

          {/* Band 3 · what needs you */}
          <h3 className="od-band">What needs you</h3>
          <div className="od-row">
            <Card
              className="od-neo"
              title={
                <span className="od-neo-title">
                  <span className="od-neo-mark" aria-hidden>
                    <NeoStar className="size-icon-xs" />
                  </span>
                  Needs you
                </span>
              }
              meta="Ranked by rupee impact and deadline. Click one to work it with Dex."
              action={<span className="od-count fig">{Math.min(4, o.insights.length)}</span>}
            >
              {o.insights.length ? (
                <ol className="od-neo-list">
                  {o.insights.slice(0, 4).map((x) => (
                    <li key={x.id}>
                      <button type="button" className="od-neo-item" onClick={() => void startChat(x.act.prompt)} title={x.act.label}>
                        <span className="min-w-0 flex-1">
                          <span className="od-neo-line">
                            <span className={cn("od-pill", x.tone === "negative" ? "is-bad" : x.tone === "notice" ? "is-warn" : "is-good")}>
                              {x.tone === "negative" ? "Act now" : x.tone === "notice" ? "Watch" : "Good news"}
                            </span>
                            <span className="od-neo-name">{x.title}</span>
                          </span>
                          <span className="od-neo-why">{x.evidence}</span>
                        </span>
                        <ChevronRight className="od-neo-go size-icon-xs" />
                      </button>
                    </li>
                  ))}
                </ol>
              ) : (
                <p className="od-empty">Nothing in the books needs you this month.</p>
              )}
            </Card>

            <Card
              title="Due to the government"
              meta="Statutory filings and payments, next first"
              action={
                <button type="button" className="od-link" onClick={() => void router.push("/inbox?module=GST")}>
                  GST
                </button>
              }
            >
              <ol className="od-due">
                {o.deadlines.map((dl) => {
                  const date = new Date(`${dl.due}T00:00:00+05:30`);
                  return (
                    <li key={dl.id} className={cn(dl.days <= 7 && "is-soon", dl.days < 0 && "is-late")}>
                      <span className="od-due-date">
                        <b>{date.getDate()}</b>
                        {date.toLocaleDateString("en-IN", { month: "short" })}
                      </span>
                      <span className="min-w-0 flex-1">
                        <span className="od-due-name">{dl.label}</span>
                        <span className="od-due-meta">{dl.period}</span>
                      </span>
                      <span className={cn("od-due-days", dl.days <= 7 && "od-pill is-warn", dl.days < 0 && "od-pill is-bad")}>
                        {dl.days < 0 ? "Overdue" : dl.days === 0 ? "Due today" : `In ${dl.days} days`}
                      </span>
                    </li>
                  );
                })}
              </ol>
            </Card>
          </div>
        </div>

        <PageDialog open={noting} title="Add a cash assumption" onClose={() => setNoting(false)}>
          <p className="mb-4 text-body text-pi-body">Dex re-runs the 10-week forecast with it. Name the payee, amount and date.</p>
              <form
                className="od-note"
                onSubmit={(e) => {
                  e.preventDefault();
                  try {
                    addForecastNote(company, note);
                    setNote("");
                    setError("");
                    setNoting(false);
                  } catch (err) {
                    setError((err as Error).message);
                  }
                }}
              >
                <input aria-label="Add a cash assumption" value={note} onChange={(e) => setNote(e.target.value)} placeholder="Add an assumption, e.g. Paying ₹4L advance to Sparkline on 1 Nov" />
                <Button type="submit" variant="outline" disabled={!note.trim()}>
                  Re-run
                </Button>
              </form>
              {error ? (
                <p role="alert" className="mt-2 text-small text-pi-danger">
                  {error}
                </p>
              ) : null}
              
        </PageDialog>
        <PageDialog open={source} title="Monthly report source records" onClose={() => setSource(false)}>
          <p className="mb-4 text-body text-pi-body">ERP MIS ledger totals · {period}.</p>
          {d.metrics.rows.map((p) => (
            <div key={p.id} className="space-y-1 border-t border-pi-line py-4 text-body">
              <p className="font-medium">
                {p.voucherNo} · {p.party}
              </p>
              <p>
                {p.ledger} · {rupees(p.amount)}
              </p>
            </div>
          ))}
        </PageDialog>
      </FeaturePage>
    </div>
  );
};
export default Dashboard;
