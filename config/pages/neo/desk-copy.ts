/**
 * Card copy for Dex › Skills and Agents (26 Nov 2026). Written for the
 * people who use FinDesk: CAs, accountants and finance teams at Indian
 * companies who post to Tally or another ERP. One sharp line per card in
 * their words (ledger, GST, TDS, 2B, Dr = Cr), what Dex does and where the
 * person stays in charge. The catalogue's own `does` / `description` stay
 * for the detail sheets.
 */

export type SkillCopy = {
  /** The card's one line. */
  line: string;
  /** Dex's steps, short, for the step track; "You approve" is added last. */
  steps: [string, string, string];
};

export const SKILL_COPY: Record<string, SkillCopy> = {
  bills: {
    line: "Reads supplier bills, codes ledger, GST and TDS, and hands you drafts to approve.",
    steps: ["Read the bills", "Code ledger, GST, TDS", "Flag gaps and dupes"],
  },
  journal: {
    line: "Drafts accruals, depreciation and provisions. Dr equals Cr before you see it.",
    steps: ["Pick the adjustment", "Work the amount", "Check Dr = Cr"],
  },
  recon: {
    line: "Ties sales to payout reports to bank credits, and names every rupee that doesn't match.",
    steps: ["Sales to payouts", "Payouts to bank", "Name every gap"],
  },
  "tax-credit": {
    line: "Finds the ITC you could lose: 2B gaps, 17(5) blocked credits, wrong rates.",
    steps: ["Books against 2B", "Check 17(5) blocks", "Check rate vs HSN"],
  },
  chase: {
    line: "Writes the exact ask (GSTIN, a clearer copy, a credit note) and tracks the reply on the bill.",
    steps: ["Find what's missing", "Write the ask", "Track the reply"],
  },
  collections: {
    line: "Drafts reminders for overdue invoices, firmer each round. Nothing goes out until you send it.",
    steps: ["Age the overdues", "Draft the reminder", "Stop on receipt"],
  },
  receivables: {
    line: "Who owes you, how late, and the invoices behind every number.",
    steps: ["Pull open invoices", "Age by bucket", "Tie to records"],
  },
  reclassify: {
    line: "Moves a group of bills to the right ledger in one sign-off, before and after for each.",
    steps: ["Pick the bills", "Set the new ledger", "Show before, after"],
  },
  expenses: {
    line: "Explains why a cost went up: by vendor, by ledger, down to the bills.",
    steps: ["Compare periods", "Split by vendor", "Trace to bills"],
  },
};

export type AgentCopy = {
  group: string;
  line: string;
  /** When it clocks in, as a short chip. */
  when: string;
  /** What it never does on its own, as a short chip. */
  limit: string;
  /** The seal's engraved ring: what wakes it, then the rule it keeps. */
  ring: [string, string];
  /** What the figure at the seal's centre counts. */
  unit: string;
};

export const AGENT_COPY: Record<string, AgentCopy> = {
  "document-collection": {
    group: "Intake",
    line: "Pulls bills from mail, Drive and WhatsApp, holds duplicates and blurry scans, files the rest in Inbox.",
    when: "On arrival",
    limit: "Never posts",
    ring: ["Wakes when a document arrives", "Never posts to your books"],
    unit: "arrived",
  },
  "missing-documents": {
    group: "Intake",
    line: "Keeps asking suppliers for the missing bill, the clearer copy or the credit note until it lands.",
    when: "Bill is short",
    limit: "Asks first",
    ring: ["Wakes when a bill is short", "Asks you before it writes"],
    unit: "to chase",
  },
  "receivables-follow-up": {
    group: "Money owed",
    line: "Chases overdue customers, logs promised dates, and stops the moment the money hits the bank.",
    when: "Overdue",
    limit: "Asks first",
    ring: ["Wakes when an invoice is overdue", "Asks you before it sends"],
    unit: "overdue",
  },
  "supplier-statements": {
    group: "Money owed",
    line: "Matches a supplier's statement to your books and lists what either side is missing.",
    when: "Statement in",
    limit: "Drafts only",
    ring: ["Wakes when a statement comes in", "Drafts only, you post"],
    unit: "to match",
  },
  "reconciliation-exceptions": {
    group: "Close",
    line: "Re-checks unmatched bank lines as new evidence arrives, so nothing sits in suspense for long.",
    when: "On new bank data",
    limit: "Drafts only",
    ring: ["Wakes on new bank data", "Drafts only, you post"],
    unit: "lines open",
  },
  "month-end-close": {
    group: "Close",
    line: "Runs the close checklist (who owes what, by when) and keeps the evidence for every step.",
    when: "During close",
    limit: "Never locks",
    ring: ["Works through every close", "Never locks a period"],
    unit: "3B due",
  },
};
