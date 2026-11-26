import type {
  SyncIssueCode,
  SyncIssueStage,
} from "@/types/pages/inbox/sync";

/**
 * The root causes a sync fails on (12 Nov 2026).
 *
 * `title` is the reason in ERP's own words, the line the gate and the result
 * card group by. `cause` is one plain sentence about this voucher. `fix` is
 * the single move that clears it:
 *   - `auto`: one click here settles it (a missing master is created with the
 *     run; a clashing number is replaced by the next in the series).
 *   - `open`: the voucher itself has to change, so the fix is to open it.
 *     Saving an edit clears the hold.
 *
 * DEV: production reads these from the error classification API; the codes
 * are its taxonomy. Only the copy lives here.
 */
type IssueContext = { ledger: string; party: string; voucherNo: string };

export type SyncIssueMeta = {
  title: string;
  stage: SyncIssueStage;
  cause: (ctx: IssueContext) => string;
  fix:
    | { kind: "auto"; label: string; many: (count: number) => string }
    | { kind: "open"; label: string };
};

export const SYNC_ISSUES: Record<SyncIssueCode, SyncIssueMeta> = {
  ledger: {
    title: "Ledger not found in ERP",
    stage: "gate",
    cause: ({ ledger }) =>
      `“${ledger}” isn’t in ERP’s chart of accounts yet.`,
    fix: {
      kind: "auto",
      label: "Create ledger",
      many: (count) =>
        count === 1 ? "Create the ledger" : `Create ${count} ledgers`,
    },
  },
  party: {
    title: "Party not found in ERP",
    stage: "gate",
    cause: ({ party }) => `${party} has no ledger in ERP yet.`,
    fix: {
      kind: "auto",
      label: "Create party",
      many: (count) =>
        count === 1 ? "Create the party" : `Create ${count} parties`,
    },
  },
  gstin: {
    title: "GSTIN missing, RCM ledger required",
    stage: "gate",
    cause: ({ party }) =>
      `${party} has no GSTIN, so ERP needs a reverse-charge ledger on the voucher.`,
    fix: { kind: "open", label: "Open voucher" },
  },
  period: {
    title: "Voucher date outside ERP’s open period",
    stage: "gate",
    cause: () => "The voucher date falls in a period that is closed in ERP.",
    fix: { kind: "open", label: "Open voucher" },
  },
  voucherNo: {
    title: "Voucher number already exists in ERP",
    stage: "erp",
    cause: ({ voucherNo }) =>
      `ERP already holds a voucher numbered ${voucherNo}.`,
    fix: {
      kind: "auto",
      label: "Use next number",
      many: (count) =>
        count === 1 ? "Use the next number" : `Renumber ${count}`,
    },
  },
  gstHead: {
    title: "GST ledger doesn’t match the place of supply",
    stage: "erp",
    cause: ({ party }) =>
      `The voucher carries CGST and SGST, but ${party} is out of state, so ERP expects IGST.`,
    fix: { kind: "open", label: "Open voucher" },
  },
};

/** The order groups are listed in: what blocks the most, first. */
export const SYNC_ISSUE_ORDER: SyncIssueCode[] = [
  "ledger",
  "party",
  "gstin",
  "voucherNo",
  "gstHead",
  "period",
];

/**
 * PROTOTYPE ONLY: when the books were last in step with ERP, before any run
 * in this session. The demo's clock is 13 Oct 2026.
 */
export const SYNC_LAST_SYNCED_SEED = "12 Oct, 9:32 PM";
