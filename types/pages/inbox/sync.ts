import type { Route } from "@/components/inbox/v2/store";

/**
 * Unified Inbox — ERP sync contracts.
 *
 * Built from the "Sync Management - Phase 2" Figma page. That page designs the
 * flow on Accounts Payable ("47 Bills"); the Inbox is the same action over a
 * mixed set, so the single "Current Module" of the AP screen becomes the route
 * the workspace is scoped to, and the "Include with this sync" grid becomes the
 * remaining routes plus the two master types.
 *
 * Every field is camelCase — apiClient handles the snake_case conversion.
 */

/** ERP connection state, drawn as the dot on the Sync button. */
export type TallyConnection = "connected" | "offline";

/**
 * Where the sync flow is.
 *
 *   idle       nothing running
 *   confirm    "Sync to ERP" modal open, nothing pushed yet
 *   running    "Syncing to ERP" modal open, documents going across
 *   background user hit Continue in Background — same run, no modal
 *   result     run finished with the modal still open, showing the outcome
 */
export type SyncPhase =
  "idle" | "confirm" | "running" | "background" | "result";

/** The three terminal states the Figma designs result cards for. */
export type SyncOutcome = "success" | "partial" | "failure";

/** A syncable bucket: the three posting routes, plus the two master types. */
export type SyncModuleKey = Route | "ledgers" | "stock";

export type SyncModule = {
  key: SyncModuleKey;
  /** ERP's noun for the bucket — "Bills", "Invoices", "Journals". */
  label: string;
  /** Singular / plural of the unit, for "29 / 47 Bills". */
  unit: string;
  unitPlural: string;
  count: number;
};

/** Per-document state while a run is in flight. Drives the progress list. */
export type SyncDocState = "queued" | "pushing" | "pushed" | "failed";

export type SyncDoc = {
  /** The Item id, so the list row can be matched back. */
  id: string;
  /** What the progress list shows — the voucher no, falling back to the file. */
  label: string;
  route: Route;
  state: SyncDocState;
};

/**
 * One module's share of a run, for the multi-module progress rollup.
 *
 * A run sends its modules in order rather than interleaved, so at any moment
 * one module is active, the ones before it are done and the ones after are
 * waiting — which is what the three icon states say.
 */
export type SyncModuleProgress = {
  key: SyncModuleKey;
  label: string;
  settled: number;
  total: number;
  state: "done" | "active" | "pending";
};

/** What the run pushed, and how it ended. */
export type SyncRun = {
  outcome: SyncOutcome;
  pushed: number;
  failed: number;
  total: number;
  /** Seconds, as shown in "Done in 12 Seconds". */
  durationSeconds: number;
  /** The module whose unit names the result copy — "All 47 Bills Pushed". */
  unitPlural: string;
  /** What ERP sent back, grouped by root cause (layer 2). */
  rejections: SyncHoldGroup[];
};

/* ------------------------------------------------------------------------
 * Why a voucher won't go across (12 Nov 2026, from the "Turning 'Sync
 * Failed' into 'Sorted'" case study). Sync fails on data, and almost all of
 * it maps to a handful of root causes. Each one is named in ERP's own
 * words, explained in one plain sentence, and carries the one move that
 * fixes it.
 * ---------------------------------------------------------------------- */

/**
 *   ledger     the voucher's ledger isn't in ERP's chart of accounts
 *   party      the vendor or customer has no ledger in ERP
 *   gstin      unregistered party, so ERP wants a reverse-charge ledger
 *   period     the voucher date sits in a period ERP has closed
 *   voucherNo  ERP already holds a voucher with this number
 *   gstHead    CGST + SGST on an out-of-state party (ERP expects IGST)
 */
export type SyncIssueCode =
  "ledger" | "party" | "gstin" | "period" | "voucherNo" | "gstHead";

/**
 * Where the cause is found. `gate` causes can be read off the voucher before
 * anything leaves, so the pre-sync check holds them back. `erp` causes only
 * ERP knows (its own numbering, its own tax ledgers), so they come home as
 * rejections after the run.
 */
export type SyncIssueStage = "gate" | "erp";

/** One voucher that is held back or was rejected, and why. */
export type SyncHold = {
  id: string;
  /** Voucher no, falling back to the file name. */
  label: string;
  party: string;
  /** The voucher's total, so a hold shows what it is keeping out of ERP. */
  amount: number;
  route: Route;
  code: SyncIssueCode;
  /** One plain sentence, with this voucher's own ledger / party / number. */
  cause: string;
  /** True when ERP sent it back on an earlier run. */
  rejected: boolean;
};

/** Holds that share a root cause, as the gate and the result card list them. */
export type SyncHoldGroup = {
  code: SyncIssueCode;
  title: string;
  holds: SyncHold[];
};

/** What the Sync button says at rest: the connector's three states. */
export type SyncStatus = "clear" | "review" | "failed" | "running";
