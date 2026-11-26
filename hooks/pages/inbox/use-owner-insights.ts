import { useMemo } from "react";
import { useStore } from "@/components/inbox/v2/store";
import { getGstState } from "@/hooks/pages/inbox/use-gst";
import { bankBalances } from "@/hooks/pages/inbox/use-banking";
import { cashForecast } from "@/hooks/pages/inbox/use-dashboard";
import {
  DEMO_TODAY,
  itcRisk,
  overdueInvoices,
} from "@/utils/pages/inbox/ai-calculations";
import {
  OPEX_LABEL,
  OWNER_AGEING,
  OWNER_SERIES,
  type OwnerMonth,
} from "@/config/pages/inbox/mock-owner";
import { COMPLIANCE_CALENDAR } from "@/config/pages/neo/mock-firm";

/**
 * The owner dashboard's numbers and Dex's insights (9 Nov 2026). Every
 * insight is computed from the series and the live stores, never written by
 * hand, and carries its evidence and a next step. Ranked by rupee impact.
 *
 * DEV: GET /api/dashboard/owner/insights?companyUuid=…&month=… — the same
 * rules server-side; Dex's wording comes from the evidence, not a model.
 */
export type Insight = {
  id: string;
  tone: "negative" | "notice" | "positive";
  title: string;
  figure: string;
  evidence: string;
  impact: number;
  /** Sort weight: rupee impact, raised for anything with a deadline inside a week. */
  rank: number;
  ask: string;
  /** The work Dex does next, not a re-explanation: a request a Dex task runs. */
  act: { label: string; prompt: string };
  open?: { label: string; href: string };
};

/** One step of the profit bridge: last month's net profit to this month's. */
export type BridgeStep = { label: string; delta: number; kind: "start" | "end" | "step" };

export const compact = (n: number) => {
  const a = Math.abs(n);
  const s = n < 0 ? "−" : "";
  const trim = (v: string) => (v.includes(".") ? v.replace(/\.?0+$/, "") : v);
  if (a >= 1e7) return `${s}₹${trim((a / 1e7).toFixed(a >= 1e9 ? 0 : 2))} Cr`;
  if (a >= 1e5) return `${s}₹${trim((a / 1e5).toFixed(1))}L`;
  if (a >= 1e3) return `${s}₹${(a / 1e3).toFixed(0)}K`;
  return `${s}₹${Math.round(a)}`;
};
export const opexTotal = (m: OwnerMonth) =>
  Object.values(m.opex).reduce((n, v) => n + v, 0);
export const grossOf = (m: OwnerMonth) => m.revenue - m.cogs;
export const netOf = (m: OwnerMonth) => grossOf(m) - opexTotal(m);
export const marginOf = (m: OwnerMonth) => (m.revenue ? (grossOf(m) / m.revenue) * 100 : 0);

const MONTH_NAME: Record<string, string> = {
  Apr: "April", May: "May", Jun: "June", Jul: "July", Aug: "August", Sep: "September",
};
/** "while sales were flat" / "while sales rose 3.1%" */
const salesMove = (cur: OwnerMonth, prev: OwnerMonth) => {
  const g = ((cur.revenue - prev.revenue) / prev.revenue) * 100;
  return Math.abs(g) < 0.5 ? "while sales were flat" : `while sales ${g > 0 ? "rose" : "fell"} ${Math.abs(g).toFixed(1)}%`;
};
export const monthName = (m: OwnerMonth) => MONTH_NAME[m.label] ?? m.label;

const daysTo = (iso: string) =>
  Math.round((+new Date(`${iso}T00:00:00+05:30`) - +DEMO_TODAY) / 86400000);

export const useOwnerDashboard = (company: string, monthIndex?: number) => {
  const state = useStore();
  return useMemo(() => {
    const series = OWNER_SERIES[company] ?? [];
    const i = monthIndex ?? series.length - 1;
    const cur = series[i];
    const prev = series[i - 1];
    const bank = bankBalances(company).reduce((n, b) => n + b.closingBalance, 0);
    const forecast = cashForecast(company);
    const overdue = overdueInvoices(state.items, company);
    const overdueTotal = overdue.reduce((n, x) => n + x.outstanding, 0);
    const q2 = Object.entries(getGstState(company).invoices)
      .filter(([m]) => m >= "2026-07" && m <= "2026-09")
      .flatMap(([, rows]) => rows);
    const itc = itcRisk(q2);
    const review = state.items.filter(
      (x) => x.company === company && (x.status === "Needs Review" || x.status === "Duplicate") && !x.priorVoucher
    ).length;
    const deadlines = COMPLIANCE_CALENDAR.map((d) => ({ ...d, days: daysTo(d.due) })).filter(
      (d) => d.days >= -3
    );

    // Ageing: live overdue invoices when the company has them, else the series.
    const ageing = overdue.length
      ? [
          { bucket: "1–30", amount: overdue.filter((x) => x.days <= 30).reduce((n, x) => n + x.outstanding, 0) },
          { bucket: "31–60", amount: overdue.filter((x) => x.days > 30 && x.days <= 60).reduce((n, x) => n + x.outstanding, 0) },
          { bucket: "61–90", amount: overdue.filter((x) => x.days > 60 && x.days <= 90).reduce((n, x) => n + x.outstanding, 0) },
          { bucket: "90+", amount: overdue.filter((x) => x.days > 90).reduce((n, x) => n + x.outstanding, 0) },
        ]
      : (OWNER_AGEING[company] ?? []);
    const topDebtors = overdue
      .slice()
      .sort((a, b) => b.outstanding - a.outstanding)
      .slice(0, 4)
      .map((x) => ({ id: x.item.id, party: x.item.form.party, amount: x.outstanding, days: x.days }));

    const insights: Insight[] = [];
    if (cur && prev) {
      // 1 Margin movement and its biggest cost driver
      const dm = marginOf(cur) - marginOf(prev);
      const drivers = (Object.keys(cur.opex) as (keyof OwnerMonth["opex"])[])
        .map((k) => ({ k, d: cur.opex[k] - prev.opex[k] }))
        .concat([{ k: "cogs" as never, d: cur.cogs - prev.cogs - (cur.revenue - prev.revenue) * (prev.cogs / prev.revenue) }])
        .sort((a, b) => b.d - a.d);
      const top = drivers[0];
      const topLabel = (top.k as string) === "cogs" ? "Cost of goods" : OPEX_LABEL[top.k];
      if (Math.abs(dm) >= 0.3)
        insights.push({
          id: "margin",
          tone: dm < 0 ? "negative" : "positive",
          title: dm < 0 ? `Gross margin fell to ${marginOf(cur).toFixed(1)}%` : `Gross margin rose to ${marginOf(cur).toFixed(1)}%`,
          figure: `${dm > 0 ? "+" : "−"}${Math.abs(dm).toFixed(1)} pts`,
          evidence: `${topLabel} grew ${compact(top.d)} more than sales did in ${cur.label}. Revenue ${compact(cur.revenue)}, cost of goods ${compact(cur.cogs)}.`,
          impact: Math.abs(dm / 100) * cur.revenue,
          rank: Math.abs(dm / 100) * cur.revenue,
          act: { label: "Top suppliers this month", prompt: `Top vendors in ${monthName(cur)}` },
          ask: `Why did gross margin move from ${marginOf(prev).toFixed(1)}% to ${marginOf(cur).toFixed(1)}% in ${cur.label}?`,
          open: { label: "Open purchases", href: "/inbox?module=AP" },
        });
      // 2 Fastest-growing overhead
      const jump = (Object.keys(cur.opex) as (keyof OwnerMonth["opex"])[])
        .map((k) => ({ k, d: cur.opex[k] - prev.opex[k], pct: prev.opex[k] ? (cur.opex[k] - prev.opex[k]) / prev.opex[k] : 0 }))
        .sort((a, b) => b.pct - a.pct)[0];
      if (jump && jump.pct > 0.15)
        insights.push({
          id: "overhead",
          tone: "notice",
          title: `${OPEX_LABEL[jump.k]} up ${Math.round(jump.pct * 100)}% in ${cur.label}`,
          figure: `+${compact(jump.d)}`,
          evidence: `${compact(prev.opex[jump.k])} in ${prev.label} → ${compact(cur.opex[jump.k])} in ${cur.label}, ${salesMove(cur, prev)}.`,
          impact: jump.d,
          rank: jump.d,
          act:
            jump.k === "freight"
              ? { label: "Break down by carrier", prompt: `Why is freight up in ${monthName(cur)}?` }
              : { label: "Top suppliers this month", prompt: `Top vendors in ${monthName(cur)}` },
          ask: `Why is ${OPEX_LABEL[jump.k].toLowerCase()} up in ${cur.label}?`,
          open: { label: "Open purchases", href: "/inbox?module=AP" },
        });
    }
    // 3 ITC at risk before the return
    const g = deadlines.find((d) => d.id === "gstr3b");
    if (itc.total > 0)
      insights.push({
        id: "itc",
        tone: "negative",
        title: `${compact(itc.total)} of input tax credit at risk`,
        figure: compact(itc.total),
        evidence: `${itc.missingCount + itc.probableCount} purchase invoices are not cleanly in GSTR-2B${g ? `; GSTR-3B is due in ${g.days} days` : ""}.`,
        impact: itc.total,
        // A credit lost at the return is gone for good: inside a week it outranks bigger, slower moves.
        rank: itc.total * (g && g.days <= 7 ? 40 : 1),
        act: { label: "List the invoices at risk", prompt: "How much ITC is at risk in Q2?" },
        ask: "How much ITC is at risk in Q2?",
        open: { label: "Open GST reconciliation", href: "/inbox?module=GST" },
      });
    // 4 Collections
    if (overdueTotal > 0)
      insights.push({
        id: "overdue",
        tone: "notice",
        title: `${compact(overdueTotal)} overdue from ${new Set(overdue.map((x) => x.item.form.party)).size} customers`,
        figure: compact(overdueTotal),
        evidence: topDebtors[0]
          ? `${topDebtors[0].party} alone owes ${compact(topDebtors[0].amount)}, ${topDebtors[0].days} days late.`
          : "",
        impact: overdueTotal,
        rank: overdueTotal,
        act: { label: "Draft reminders", prompt: "Draft collection reminders" },
        ask: "Draft collection reminders",
        open: { label: "Open overdue invoices", href: "/inbox?module=AR&tab=overdue" },
      });
    // 5 Cash: money out ran ahead of money in. (Replaces "weeks of cover",
    // which compared a balance with a month of gross outgoings and flagged a
    // healthy ₹39 Cr as an emergency.)
    if (cur && prev && cur.cashOut > cur.cashIn) {
      const gap = cur.cashOut - cur.cashIn;
      const dso = (m: OwnerMonth) => m.debtors / (m.revenue / 30);
      const firstTime = series.slice(0, i).every((m) => m.cashIn >= m.cashOut);
      insights.push({
        id: "cash",
        tone: "notice",
        title: `${compact(gap)} more went out than came in${firstTime ? ", a first this year" : ""}`,
        figure: `−${compact(gap)}`,
        evidence: `Receivables rose ${compact(cur.debtors - prev.debtors)} ${salesMove(cur, prev)}: customers took ${Math.round(dso(cur))} days to pay, up from ${Math.round(dso(prev))}.`,
        impact: gap,
        rank: gap,
        act: { label: "See who owes you", prompt: "Who owes us money?" },
        ask: "Why did more cash go out than come in?",
      });
    }
    insights.sort((a, b) => b.rank - a.rank);

    // Profit bridge: Δ net = Δ sales − Δ cost of goods − Δ each overhead.
    // Moves under 1% of last month's net fold into one "Smaller moves" step.
    const bridge: BridgeStep[] = [];
    if (cur && prev) {
      const moves = [
        { label: "Sales", delta: cur.revenue - prev.revenue },
        { label: "Cost of goods", delta: -(cur.cogs - prev.cogs) },
        ...(Object.keys(cur.opex) as (keyof OwnerMonth["opex"])[]).map((k) => ({
          label: OPEX_LABEL[k],
          delta: -(cur.opex[k] - prev.opex[k]),
        })),
      ];
      const floor = Math.abs(netOf(prev)) * 0.01;
      const big = moves.filter((m) => Math.abs(m.delta) >= floor);
      const small = moves.filter((m) => Math.abs(m.delta) < floor).reduce((n, m) => n + m.delta, 0);
      bridge.push({ label: `${prev.label} profit`, delta: netOf(prev), kind: "start" });
      big.forEach((m) => bridge.push({ ...m, kind: "step" }));
      if (Math.abs(small) > 0) bridge.push({ label: "Smaller moves", delta: small, kind: "step" });
      bridge.push({ label: `${cur.label} profit`, delta: netOf(cur), kind: "end" });
    }
    const pastDue = ageing.filter((a) => a.bucket !== "Not due").reduce((n, a) => n + a.amount, 0);
    const over60 = ageing.filter((a) => a.bucket === "61–90" || a.bucket === "90+").reduce((n, a) => n + a.amount, 0);

    return {
      bridge,
      pastDue,
      over60,
      series,
      i,
      cur,
      prev,
      bank,
      forecast,
      overdue,
      overdueTotal,
      topDebtors,
      ageing,
      itc,
      review,
      deadlines,
      insights,
    };
  }, [company, monthIndex, state.items]);
};
