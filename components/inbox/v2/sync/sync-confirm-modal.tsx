import React from "react";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/checkbox";
import {
  ArrowRight,
  Building2,
  Calendar,
  Check,
  ChevronDown,
  FileWarning,
  Inbox,
  Ledger,
  Percent,
  Receipt,
  Search,
  X,
  type IconComponent,
} from "@/components/icons";
import { SYNC_ISSUES } from "@/config/pages/inbox/sync-issues";
import { cn } from "@/lib/utils";
import type {
  SyncHold,
  SyncHoldGroup,
  SyncIssueCode,
  SyncModule,
  SyncModuleKey,
  TallyConnection,
} from "@/types/pages/inbox/sync";

export type SyncGate = {
  total: number;
  ready: number;
  readyAmount: number;
  held: number;
  heldAmount: number;
  failedEarlier: number;
  groups: SyncHoldGroup[];
};

type SyncConfirmModalProps = {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  company: string;
  lastSynced: string;
  /** Vouchers already in ERP, for the all-clear. */
  syncedCount: number;
  /** Null on the Inbox, which carries no module scope. */
  currentModule: SyncModule | null;
  includedModules: SyncModule[];
  selectedKeys: Set<SyncModuleKey>;
  onToggleModule: (key: SyncModuleKey) => void;
  connection: TallyConnection;
  gate: SyncGate;
  /** Documents not approved yet: the review queue, upstream of the gate. */
  inReviewCount: number;
  onOpenReview: () => void;
  /** One-click fixes: the holds named are cleared. */
  onFix: (ids: string[]) => void;
  /** A hold whose fix is on the voucher itself. */
  onOpenVoucher: (id: string) => void;
  /** Too many to work here: narrow the Inbox to these vouchers instead. */
  onShowInList: (ids: string[], label: string) => void;
  onConfirm: (options?: { includeHeld?: boolean }) => void;
};

/**
 * "Sync to ERP": the gate (12 Nov 2026).
 *
 * Three defined zones: the tally (a ruled band totalled like a ledger), the
 * reasons vouchers are held back (one framed list), and the review queue
 * upstream. The gate is advice, not a wall: "Sync all anyway" sends the held
 * ones too. With nothing waiting it is the all-clear: books match ERP.
 *
 * Built for a bad day, not four tidy rows (user: "What if there are more
 * items? The dialog box should not grow vertically"):
 *
 *   - The dialog is one fixed height. Header, tally, review row and footer
 *     never move; only the list of reasons scrolls, inside its own frame.
 *     Fixing a reason removes its row without the dialog jumping.
 *   - One reason is open at a time, and its header sticks to the top of the
 *     frame while its vouchers scroll, so the reason and its bulk fix are
 *     always in reach.
 *   - A reason shows its five largest vouchers first, then "Show N more".
 *     Past that, "Open in list" narrows the Inbox to that reason's vouchers:
 *     forty vouchers are worked in a table, not in a dialog.
 *   - With more than eight holds a search field appears: find a voucher by
 *     number or party across every reason.
 *   - Counts and rupees are written short where space is fixed (1,240;
 *     ₹1.2 Cr). Every segment of the bar keeps a visible minimum. Long
 *     numbers, parties and reasons truncate with the full text on hover.
 *   - Edges have their own words: nothing ticked, nothing ready, search
 *     with no match, ERP not connected, every hold cleared.
 */

/** Vouchers a reason shows before "Show N more". */
const PAGE = 5;
/** Holds on the board before the search field earns its place. */
const SEARCH_FROM = 9;

const plural = (count: number, one: string, many = `${one}s`) =>
  `${count.toLocaleString("en-IN")} ${count === 1 ? one : many}`;

const rupees = (amount: number) =>
  `₹${Math.round(amount).toLocaleString("en-IN")}`;

/** ₹68,60,000 while it fits; ₹1.24 Cr once it would not. */
const rupeesShort = (amount: number) =>
  amount >= 1e7
    ? `₹${(amount / 1e7).toFixed(2).replace(/\.?0+$/, "")} Cr`
    : rupees(amount);

const ISSUE_ICON: Record<SyncIssueCode, IconComponent> = {
  ledger: Ledger,
  party: Building2,
  gstin: Receipt,
  period: Calendar,
  voucherNo: FileWarning,
  gstHead: Percent,
};

/** One column of the tally: a dot that names the state, a figure, a value. */
const Tally = ({
  tone,
  count,
  label,
  note,
  lead,
}: {
  tone: "ready" | "held" | "rejected";
  count: number;
  label: string;
  note: string;
  /** The column the run is about: display size. */
  lead?: boolean;
}) => (
  <div className={cn("min-w-0", !lead && "border-l border-pi-line pl-5")}>
    <p className="flex items-center gap-2 text-caption font-medium text-pi-body">
      <span
        aria-hidden
        className={cn(
          "size-2 flex-none rounded-full",
          tone === "ready" && "bg-pi-success-dot",
          tone === "held" && "bg-pi-warning-dot",
          tone === "rejected" && "bg-pi-danger-dot"
        )}
      />
      {label}
    </p>
    <p
      className={cn(
        "mt-1 truncate tabular-nums text-pi-ink",
        lead
          ? "text-display [@media(max-height:720px)]:text-h1"
          : "text-h2 leading-[44px] [@media(max-height:720px)]:leading-[36px]",
        count === 0 && "text-pi-faint"
      )}
    >
      {count.toLocaleString("en-IN")}
    </p>
    <p className="truncate text-caption tabular-nums text-pi-body" title={note}>
      {note}
    </p>
  </div>
);

/** A module as a tick-chip. Scope is still a choice, but a quiet one. */
const ModuleChip = ({
  module,
  checked,
  onToggle,
}: {
  module: SyncModule;
  checked: boolean;
  onToggle: () => void;
}) => (
  <button
    type="button"
    onClick={onToggle}
    aria-pressed={checked}
    className={cn(
      "flex h-8 items-center gap-2 rounded-sm border px-2 text-small transition-colors",
      "focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-pi-brand focus-visible:ring-offset-2",
      checked
        ? "border-pi-brand-border bg-pi-brand-tint text-pi-ink"
        : "border-pi-line-2 bg-background text-pi-body hover:bg-pi-row-hover"
    )}
  >
    <Checkbox
      checked={checked}
      tabIndex={-1}
      aria-hidden
      className="pointer-events-none"
    />
    <span className="font-medium">{module.label}</span>
    <span className="tabular-nums text-pi-body">
      {module.count.toLocaleString("en-IN")}
    </span>
  </button>
);

const HoldRow = ({
  hold,
  onFix,
  onOpenVoucher,
}: {
  hold: SyncHold;
  onFix: (ids: string[]) => void;
  onOpenVoucher: (id: string) => void;
}) => {
  const fix = SYNC_ISSUES[hold.code].fix;
  return (
    <li className="grid grid-cols-[minmax(0,1fr)_auto_auto] items-center gap-x-4 border-t border-pi-line py-3 pl-[60px] pr-4">
      <div className="min-w-0">
        <p className="flex min-w-0 items-baseline gap-2">
          <span
            className="code min-w-0 max-w-[60%] flex-none truncate text-small font-medium text-pi-ink"
            title={hold.label}
          >
            {hold.label}
          </span>
          <span
            className="min-w-0 truncate text-small text-pi-body"
            title={hold.party}
          >
            {hold.party}
          </span>
        </p>
        <p className="mt-1 truncate text-caption text-pi-body" title={hold.cause}>
          {hold.rejected && (
            <span className="font-medium text-pi-danger">
              Rejected by ERP.{" "}
            </span>
          )}
          {hold.cause}
        </p>
      </div>
      <span className="text-small font-medium tabular-nums text-pi-ink">
        {rupees(hold.amount)}
      </span>
      <Button
        variant="outline"
        size="sm"
        className="w-[124px] flex-none"
        onClick={() =>
          fix.kind === "auto" ? onFix([hold.id]) : onOpenVoucher(hold.id)
        }
      >
        {fix.label}
      </Button>
    </li>
  );
};

const HoldGroup = ({
  group,
  matched,
  open,
  onToggle,
  onFix,
  onOpenVoucher,
  onShowInList,
}: {
  group: SyncHoldGroup;
  /** The holds a search left standing; the whole group without one. */
  matched: SyncHold[];
  open: boolean;
  onToggle: () => void;
  onFix: (ids: string[]) => void;
  onOpenVoucher: (id: string) => void;
  onShowInList: (ids: string[], label: string) => void;
}) => {
  const [showAll, setShowAll] = React.useState(false);
  const fix = SYNC_ISSUES[group.code].fix;
  const rejected = group.holds.some((hold) => hold.rejected);
  const Icon = ISSUE_ICON[group.code];
  const amount = group.holds.reduce((sum, hold) => sum + hold.amount, 0);
  const searching = matched.length !== group.holds.length;
  // Largest first: the vouchers worth the most are the ones to see.
  const sorted = [...matched].sort((a, b) => b.amount - a.amount);
  const visible = showAll || searching ? sorted : sorted.slice(0, PAGE);
  const hidden = sorted.length - visible.length;
  // Under a search, the bulk actions cover what the search found, no more.
  const ids = matched.map((hold) => hold.id);

  return (
    <li className="border-t border-pi-line first:border-t-0">
      {/* Sticks while this reason's vouchers scroll under it. */}
      <div
        className={cn(
          "flex items-center gap-3 bg-background py-3 pl-4 pr-4",
          open && "sticky top-0 z-10 shadow-[0_1px_0_var(--pi-line)]"
        )}
      >
        <button
          type="button"
          onClick={onToggle}
          aria-expanded={open}
          className="flex min-w-0 flex-1 items-center gap-3 rounded-sm text-left focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-pi-brand focus-visible:ring-offset-2"
        >
          <span
            aria-hidden
            className={cn(
              "grid size-8 flex-none place-items-center rounded-sm",
              rejected
                ? "bg-pi-danger-bg text-pi-danger"
                : "bg-pi-warning-bg text-pi-warning"
            )}
          >
            <Icon className="size-4" />
          </span>
          <span className="min-w-0 flex-1">
            <span
              className="block truncate text-body font-semibold text-pi-ink"
              title={group.title}
            >
              {group.title}
            </span>
            <span className="block truncate text-caption tabular-nums text-pi-body">
              {searching
                ? `${matched.length} of ${plural(group.holds.length, "voucher")}`
                : plural(group.holds.length, "voucher")}{" "}
              · {rupeesShort(amount)}
              {rejected && " · rejected by ERP"}
            </span>
          </span>
          <ChevronDown
            className={cn(
              "size-4 flex-none text-pi-body transition-transform duration-150 motion-reduce:transition-none",
              open && "rotate-180"
            )}
          />
        </button>
        {matched.length > 1 &&
          (fix.kind === "auto" ? (
            <Button
              variant="secondary"
              size="sm"
              className="flex-none"
              onClick={() => onFix(ids)}
            >
              {fix.many(matched.length)}
            </Button>
          ) : (
            <Button
              variant="secondary"
              size="sm"
              className="flex-none"
              onClick={() => onShowInList(ids, group.title)}
            >
              Open in list
            </Button>
          ))}
      </div>
      {open && (
        <ul className="bg-pi-head-bg">
          {visible.map((hold) => (
            <HoldRow
              key={hold.id}
              hold={hold}
              onFix={onFix}
              onOpenVoucher={onOpenVoucher}
            />
          ))}
          {(hidden > 0 || sorted.length > PAGE) && (
            <li className="flex items-center gap-4 border-t border-pi-line py-2 pl-[60px] pr-4">
              {hidden > 0 ? (
                <button
                  type="button"
                  onClick={() => setShowAll(true)}
                  className="rounded-sm text-small font-medium text-pi-brand focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-pi-brand focus-visible:ring-offset-2"
                >
                  Show {hidden.toLocaleString("en-IN")} more
                </button>
              ) : (
                <span className="text-caption text-pi-body">
                  All {sorted.length.toLocaleString("en-IN")} shown, largest
                  first
                </span>
              )}
              <span className="flex-1" />
              <button
                type="button"
                onClick={() => onShowInList(ids, group.title)}
                className="group/link flex items-center gap-1 rounded-sm text-small font-medium text-pi-body hover:text-pi-ink focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-pi-brand focus-visible:ring-offset-2"
              >
                Work these in the Inbox
                <ArrowRight className="size-4" />
              </button>
            </li>
          )}
        </ul>
      )}
    </li>
  );
};

const SyncConfirmModal = ({
  open,
  onOpenChange,
  company,
  lastSynced,
  syncedCount,
  currentModule,
  includedModules,
  selectedKeys,
  onToggleModule,
  connection,
  gate,
  inReviewCount,
  onOpenReview,
  onFix,
  onOpenVoucher,
  onShowInList,
  onConfirm,
}: SyncConfirmModalProps) => {
  const isOffline = connection === "offline";
  const modules = (
    currentModule ? [currentModule, ...includedModules] : includedModules
  ).filter((module) => module.count > 0);
  const waiting = modules.reduce((sum, module) => sum + module.count, 0);
  const allClear = waiting === 0;
  const noneTicked = !allClear && gate.total === 0;
  const heldOnly = gate.held - gate.failedEarlier;

  /** One reason open at a time; the first one to begin with. */
  const [openCode, setOpenCode] = React.useState<SyncIssueCode | null>(null);
  const [touched, setTouched] = React.useState(false);
  const [query, setQuery] = React.useState("");
  React.useEffect(() => {
    if (!open) {
      setTouched(false);
      setOpenCode(null);
      setQuery("");
    }
  }, [open]);
  const firstCode = gate.groups[0]?.code ?? null;
  const activeCode =
    touched && (openCode === null || gate.groups.some((g) => g.code === openCode))
      ? openCode
      : firstCode;

  const needle = query.trim().toLowerCase();
  const groups = gate.groups
    .map((group) => ({
      group,
      matched: needle
        ? group.holds.filter(
            (hold) =>
              hold.label.toLowerCase().includes(needle) ||
              hold.party.toLowerCase().includes(needle)
          )
        : group.holds,
    }))
    .filter((entry) => entry.matched.length > 0);
  const showSearch = gate.held >= SEARCH_FROM || needle.length > 0;

  /** Bar segments: true shares, but never thinner than a visible sliver. */
  const segments = [
    { key: "ready", count: gate.ready, tone: "bg-pi-success-dot" },
    { key: "held", count: heldOnly, tone: "bg-pi-warning-dot" },
    { key: "rejected", count: gate.failedEarlier, tone: "bg-pi-danger-dot" },
  ].filter((segment) => segment.count > 0);

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent
        className={cn(
          "refined-dialog max-h-[calc(100dvh-48px)] w-[calc(100vw-32px)] !max-w-dialog-md grid-rows-[auto_minmax(0,1fr)_auto] gap-0 overflow-hidden rounded-lg p-0 sm:rounded-lg",
          // One height whatever the day brings; the list scrolls, not the
          // dialog. The all-clear has nothing to hold room for.
          !allClear && "h-[720px]"
        )}
      >
        <DialogHeader className="refined-dialog-header space-y-1 px-6 pb-5 pt-6 [@media(max-height:720px)]:pb-3 [@media(max-height:720px)]:pt-4">
          <DialogTitle className="text-h2 text-pi-ink">Sync to ERP</DialogTitle>
          <DialogDescription className="flex flex-wrap items-center gap-x-2 pr-8 text-small text-pi-body">
            <span className="inline-flex min-w-0 items-center gap-2 font-medium text-pi-ink">
              <span
                aria-hidden
                className={cn(
                  "size-2 flex-none rounded-full",
                  isOffline ? "bg-pi-danger-dot" : "bg-pi-success-dot"
                )}
              />
              <span className="max-w-[220px] truncate" title={company}>
                {company}
              </span>
            </span>
            <span aria-hidden>·</span>
            <span>{isOffline ? "ERP not connected" : "ERP connected"}</span>
            <span aria-hidden>·</span>
            <span>Last synced {lastSynced}</span>
          </DialogDescription>
        </DialogHeader>

        {allClear ? (
          <div aria-live="polite">
            <div className="flex items-center gap-4 border-y border-pi-line bg-pi-head-bg px-6 py-6">
              <span className="grid size-12 flex-none place-items-center rounded-full bg-pi-success-bg text-pi-success">
                <Check className="size-6" />
              </span>
              <div>
                <p className="text-h3 text-pi-ink">Books match ERP</p>
                <p className="text-small text-pi-body">
                  {syncedCount > 0
                    ? `${plural(syncedCount, "voucher")} went across this session. Nothing is waiting.`
                    : "Every approved voucher is in ERP. Nothing is waiting."}
                </p>
              </div>
            </div>
          </div>
        ) : (
          <div className="flex min-h-0 flex-col overflow-y-auto overscroll-contain">
            {/* 1. The tally: a ruled band, totalled like a ledger. Pinned. */}
            <div className="flex-none border-y border-pi-line bg-pi-head-bg px-6 py-5 [@media(max-height:720px)]:py-3">
              <div className="grid grid-cols-[1.5fr_1fr_1fr] gap-5">
                <Tally
                  lead
                  tone="ready"
                  count={gate.ready}
                  label="Ready to sync"
                  note={
                    noneTicked
                      ? "Nothing ticked below"
                      : `of ${plural(gate.total, "voucher")} · ${rupeesShort(gate.readyAmount)}`
                  }
                />
                <Tally
                  tone="held"
                  count={heldOnly}
                  label="Held back"
                  note={heldOnly > 0 ? "ERP would reject" : "None"}
                />
                <Tally
                  tone="rejected"
                  count={gate.failedEarlier}
                  label="Rejected"
                  note={gate.failedEarlier > 0 ? "Sent back by ERP" : "None"}
                />
              </div>
              <div
                role="img"
                aria-label={`${gate.ready} ready, ${heldOnly} held back, ${gate.failedEarlier} rejected`}
                className="mt-4 flex h-2 gap-[2px] overflow-hidden rounded-full bg-pi-line"
              >
                {segments.map((segment) => (
                  <span
                    key={segment.key}
                    className={cn("min-w-2", segment.tone)}
                    style={{ flexGrow: segment.count, flexBasis: 0 }}
                  />
                ))}
              </div>
              {modules.length > 1 && (
                <div className="mt-4 flex flex-wrap items-center gap-2">
                  <span className="text-caption font-medium text-pi-body">
                    Send
                  </span>
                  {modules.map((module) => (
                    <ModuleChip
                      key={module.key}
                      module={module}
                      checked={selectedKeys.has(module.key)}
                      onToggle={() => onToggleModule(module.key)}
                    />
                  ))}
                </div>
              )}
              {isOffline && (
                <p className="mt-4 text-small text-pi-body">
                  <span className="font-medium text-pi-danger">
                    ERP isn’t connected.
                  </span>{" "}
                  Vouchers you send now wait in a queue and go across when it
                  reconnects.
                </p>
              )}
            </div>

            {/* 2. Needs a fix: takes the height that is left, and scrolls
                inside its own frame. */}
            <section
              className="flex min-h-[220px] flex-1 flex-col px-6 pb-2 pt-5 [@media(max-height:720px)]:pt-3"
              aria-live="polite"
            >
              <div className="flex h-8 flex-none items-center justify-between gap-4">
                <h3 className="flex-none text-lead font-semibold text-pi-ink">
                  Needs a fix
                  {gate.held > 0 && (
                    <span className="ml-2 font-normal tabular-nums text-pi-body">
                      {gate.held.toLocaleString("en-IN")} ·{" "}
                      {rupeesShort(gate.heldAmount)}
                    </span>
                  )}
                </h3>
                {showSearch ? (
                  <label className="relative block w-[220px]">
                    <span className="sr-only">Find a held voucher</span>
                    <Search
                      aria-hidden
                      className="pointer-events-none absolute left-2 top-1/2 size-4 -translate-y-1/2 text-pi-faint"
                    />
                    <input
                      value={query}
                      onChange={(event) => setQuery(event.target.value)}
                      placeholder="Voucher no. or party"
                      className="h-8 w-full rounded-sm border border-pi-line-2 bg-background pl-8 pr-8 text-small text-pi-ink placeholder:text-pi-faint focus:border-pi-brand focus:outline-none"
                    />
                    {query && (
                      <button
                        type="button"
                        aria-label="Clear search"
                        onClick={() => setQuery("")}
                        className="absolute right-1 top-1/2 grid size-6 -translate-y-1/2 place-items-center rounded-xs text-pi-body hover:bg-pi-fill focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-pi-brand"
                      >
                        <X className="size-4" />
                      </button>
                    )}
                  </label>
                ) : (
                  gate.held > 0 && (
                    <p className="truncate text-caption text-pi-body">
                      Fix a reason and its vouchers join this run
                    </p>
                  )
                )}
              </div>

              {groups.length > 0 ? (
                <ul className="mt-3 min-h-0 flex-1 overflow-y-auto overscroll-contain rounded-md border border-pi-line-2">
                  {groups.map(({ group, matched }) => (
                    <HoldGroup
                      key={group.code}
                      group={group}
                      matched={matched}
                      // A search opens every reason it found something in.
                      open={needle ? true : activeCode === group.code}
                      onToggle={() => {
                        setTouched(true);
                        setOpenCode(
                          activeCode === group.code ? null : group.code
                        );
                      }}
                      onFix={onFix}
                      onOpenVoucher={onOpenVoucher}
                      onShowInList={onShowInList}
                    />
                  ))}
                </ul>
              ) : (
                <div className="mt-3 grid min-h-0 flex-1 place-items-center rounded-md border border-dashed border-pi-line-2 px-6 text-center">
                  {needle ? (
                    <div>
                      <p className="text-small font-medium text-pi-ink">
                        No held voucher matches “{query.trim()}”
                      </p>
                      <button
                        type="button"
                        onClick={() => setQuery("")}
                        className="mt-1 rounded-sm text-small font-medium text-pi-brand focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-pi-brand focus-visible:ring-offset-2"
                      >
                        Clear search
                      </button>
                    </div>
                  ) : noneTicked ? (
                    <div>
                      <p className="text-small font-medium text-pi-ink">
                        Nothing is ticked to send
                      </p>
                      <p className="mt-1 text-caption text-pi-body">
                        Tick a book above to check its vouchers against ERP.
                      </p>
                    </div>
                  ) : (
                    <div>
                      <span className="mx-auto grid size-8 place-items-center rounded-full bg-pi-success-bg text-pi-success">
                        <Check className="size-4" />
                      </span>
                      <p className="mt-2 text-small font-medium text-pi-ink">
                        Nothing held back
                      </p>
                      <p className="mt-1 text-caption text-pi-body">
                        Every voucher passed the check against ERP.
                      </p>
                    </div>
                  )}
                </div>
              )}
            </section>

            {/* 3. Upstream: one line, so it never takes the list's room. */}
            {inReviewCount > 0 && (
              <button
                type="button"
                onClick={onOpenReview}
                className="group/link mx-6 mb-4 mt-2 flex flex-none items-center gap-3 rounded-md border border-dashed border-pi-line-2 px-4 py-2 text-left transition-colors hover:bg-pi-row-hover focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-pi-brand focus-visible:ring-offset-2"
              >
                <Inbox className="size-4 flex-none text-pi-body" />
                <span className="min-w-0 flex-1 truncate text-small text-pi-body">
                  <span className="font-medium text-pi-ink">
                    {plural(inReviewCount, "document")} still in review.
                  </span>{" "}
                  Not part of this run.
                </span>
                <span className="flex flex-none items-center gap-1 text-small font-medium text-pi-brand">
                  Open queue
                  <ArrowRight className="size-4 transition-transform duration-150 group-hover/link:translate-x-0.5 motion-reduce:transition-none" />
                </span>
              </button>
            )}
          </div>
        )}

        <div className="flex items-center gap-2 border-t border-pi-line px-6 py-4">
          {!allClear && gate.held > 0 && (
            <Button
              variant="ghost"
              className="-ml-3"
              onClick={() => onConfirm({ includeHeld: true })}
            >
              Sync all {gate.total.toLocaleString("en-IN")} anyway
            </Button>
          )}
          <span className="flex-1" />
          <Button variant="outline" onClick={() => onOpenChange(false)}>
            {allClear ? "Close" : "Cancel"}
          </Button>
          {!allClear && (
            <Button disabled={gate.ready === 0} onClick={() => onConfirm()}>
              {noneTicked
                ? "Nothing ticked"
                : gate.ready === 0
                  ? "Nothing ready to sync"
                  : isOffline
                    ? `Queue ${plural(gate.ready, "voucher")}`
                    : `Sync ${plural(gate.ready, "voucher")}`}
            </Button>
          )}
        </div>
      </DialogContent>
    </Dialog>
  );
};

export default SyncConfirmModal;
