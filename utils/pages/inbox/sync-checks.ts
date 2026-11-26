import type { Item } from "@/components/inbox/v2/store";
import { SYNC_ISSUES, SYNC_ISSUE_ORDER } from "@/config/pages/inbox/sync-issues";
import type {
  SyncHold,
  SyncHoldGroup,
  SyncIssueCode,
} from "@/types/pages/inbox/sync";

/**
 * Unified Inbox: would ERP take this voucher?
 *
 * PROTOTYPE ONLY. There is no ERP behind the prototype to ask, so the verdict
 * is a fixed function of the voucher's id: the same voucher always carries the
 * same cause, across reloads and runs, which is what lets a hold be fixed and
 * stay fixed. Roughly one voucher in five is held at the gate and one in ten
 * is something only ERP can catch.
 *
 * DEV: replace `gateIssue` with the pre-sync validation endpoint and
 * `erpRejection` with the reasons the sync job reports per voucher.
 */
const bucket = (id: string) => {
  let sum = 0;
  for (let i = 0; i < id.length; i += 1) sum += id.charCodeAt(i) * (i + 1);
  // Tuned so the seeded companies show every layer: a few holds under two
  // or three reasons, and a couple of vouchers only ERP rejects.
  const b = (sum * 4 + 13) % 100;
  // PROTOTYPE ONLY: `?syncStress` puts every voucher under some reason, so
  // the gate can be seen with long lists (most land on "ledger").
  if (
    typeof window !== "undefined" &&
    window.location.search.includes("syncStress")
  )
    return (sum * 7) % 100 < 55 ? sum % 9 : b % 31;
  return b;
};

/** A cause the pre-sync check can read off the voucher itself. */
export const gateIssue = (item: Item): SyncIssueCode | null => {
  const b = bucket(item.id);
  if (b < 9) return "ledger";
  if (b < 14) return item.route === "JV" ? "ledger" : "party";
  if (b < 18) return item.route === "AP" ? "gstin" : "period";
  if (b < 20) return "period";
  return null;
};

/** A cause only ERP knows, so it comes back after the run. */
export const erpRejection = (item: Item): SyncIssueCode | null => {
  const b = bucket(item.id);
  if (b >= 20 && b < 27) return "voucherNo";
  if (b >= 27 && b < 31) return item.route === "JV" ? "voucherNo" : "gstHead";
  return null;
};

export const labelOf = (item: Item) => item.form.voucherNo || item.file.name;

export const holdFor = (
  item: Item,
  code: SyncIssueCode,
  rejected: boolean
): SyncHold => ({
  id: item.id,
  label: labelOf(item),
  party: item.form.party || "This party",
  amount: item.amount,
  route: item.route,
  code,
  rejected,
  cause: SYNC_ISSUES[code].cause({
    ledger:
      item.form.lines.find((line) => line.ledger)?.ledger || "The ledger",
    party: item.form.party || "This party",
    voucherNo: labelOf(item),
  }),
});

/** Holds grouped by root cause, in the order the gate lists them. */
export const groupHolds = (holds: SyncHold[]): SyncHoldGroup[] =>
  SYNC_ISSUE_ORDER.map((code) => ({
    code,
    title: SYNC_ISSUES[code].title,
    holds: holds.filter((hold) => hold.code === code),
  })).filter((group) => group.holds.length > 0);
