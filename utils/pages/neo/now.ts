import { getState } from "@/components/inbox/v2/store";
import { todayFor } from "@/config/pages/neo/suggestions";
import { BRIEF_DEADLINE } from "@/config/pages/neo/mock-firm";

/**
 * What a skill or agent could work on right now at one company (9 Nov 2026).
 * Read from the same stores as Dex's home, so a figure on the Skills or
 * Agents page is the figure the rest of the app shows. `null` when there is
 * nothing waiting for it.
 */
export type NowLine = {
  /** The number that leads the line, already formatted ("23", "₹7.6L"). */
  figure: string;
  /** What the number counts, in the accountant's words. */
  text: string;
  tone: "neutral" | "notice" | "negative";
} | null;

const split = (s: string): { figure: string; text: string } => {
  const m = s.match(/^(₹[\d.,]+\s?(?:L|Cr|K)?|\d[\d,]*)\s+(.*)$/);
  return m ? { figure: m[1], text: m[2] } : { figure: "", text: s };
};

const fromToday = (company: string) => {
  const map: Record<string, NowLine> = {};
  for (const t of todayFor(company)) {
    const { figure, text } = split(t.text);
    map[t.id] = { figure, text, tone: t.tone };
  }
  return map;
};

const reviewBills = (company: string) =>
  getState().items.filter(
    (x) =>
      x.company === company &&
      x.route === "AP" &&
      (x.status === "Needs Review" || x.status === "Duplicate") &&
      !x.priorVoucher
  ).length;

const due = () =>
  new Date(`${BRIEF_DEADLINE.due}T00:00:00+05:30`).toLocaleDateString("en-IN", {
    day: "numeric",
    month: "short",
  });

export const skillNow = (company: string): Record<string, NowLine> => {
  const t = fromToday(company);
  const bills = reviewBills(company);
  return {
    bills: bills
      ? { figure: String(bills), text: `bill${bills === 1 ? "" : "s"} in Needs review`, tone: "neutral" }
      : null,
    recon: t.recon ?? null,
    "tax-credit": t.itc ?? null,
    reclassify: t.ledger ?? null,
    chase: t.masters ?? null,
    collections: t.overdue ?? null,
    receivables: t.overdue ?? null,
    journal: null,
    expenses: null,
  };
};

export const agentNow = (
  company: string,
  collection: { configured: boolean; status: string }
): Record<string, NowLine> => {
  const t = fromToday(company);
  return {
    "document-collection": collection.configured
      ? { figure: "", text: collection.status, tone: "neutral" }
      : null,
    "missing-documents": t.masters ?? null,
    "receivables-follow-up": t.overdue ?? null,
    "reconciliation-exceptions": t.recon ?? null,
    "month-end-close": { figure: due(), text: "GSTR-3B due date", tone: "notice" },
    "supplier-statements": null,
  };
};
