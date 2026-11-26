import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { toast } from "sonner";
import type { Item } from "@/components/inbox/v2/store";
import {
  SYNC_DURATION_SECONDS,
  SYNC_MIN_RUN_MS,
  SYNC_TICK_MS,
} from "@/config/pages/inbox/sync";
import { SYNC_LAST_SYNCED_SEED } from "@/config/pages/inbox/sync-issues";
import {
  erpRejection,
  gateIssue,
  groupHolds,
  holdFor,
} from "@/utils/pages/inbox/sync-checks";
import {
  buildSyncModules,
  buildSyncQueue,
  countSelected,
  defaultSelectedKeys,
  runModulesFor,
  syncableItems,
  syncModuleList,
} from "@/utils/pages/inbox/sync";
import { notificationActions } from "@/hooks/pages/notifications/use-notifications";
import type {
  SyncDoc,
  SyncHold,
  SyncIssueCode,
  SyncModule,
  SyncModuleKey,
  SyncModuleProgress,
  SyncPhase,
  SyncRun,
  SyncStatus,
  TallyConnection,
} from "@/types/pages/inbox/sync";
import type { Route } from "@/components/inbox/v2/store";

/** "12 Oct, 9:32 PM", the stamp the gate and the Sync button carry. */
const stamp = (at: Date) =>
  `${at.getDate()} ${at.toLocaleString("en-GB", { month: "short" })}, ${at
    .toLocaleTimeString("en-US", { hour: "numeric", minute: "2-digit" })
    .replace(/\u202f/g, " ")}`;

/**
 * The run as a notice. The result card or the background toast says it in
 * the moment; the notice is what is still there after you've moved on. A
 * failed one stays open until those documents go across; a clean run closes
 * earlier failures, because there are none left to chase.
 *
 * DEV: production raises these server-side when the sync job completes.
 */
const noticeRun = (
  items: Item[],
  pushedIds: string[],
  failedIds: string[],
  unit: string,
  unitPlural: string
) => {
  const company = items[0]?.company;
  if (!company) return;
  const one = unit.toLowerCase();
  const many = unitPlural.toLowerCase();
  pushedIds.forEach((id) =>
    notificationActions.resolve(company, ["sync_failed", "resync_needed"], id)
  );
  if (!failedIds.length) {
    notificationActions.push(
      {
        companyId: company,
        kind: "sync_completed",
        data: { count: pushedIds.length, one, many },
        target: { href: "/inbox", label: "Inbox" },
        actor: { kind: "system" },
        refs: pushedIds,
      },
      { toast: false }
    );
    return;
  }
  const route = items.find((x) => x.id === failedIds[0])?.route ?? "AP";
  notificationActions.push(
    {
      companyId: company,
      kind: "sync_failed",
      data: {
        failed: failedIds.length,
        total: pushedIds.length + failedIds.length,
        one,
        many,
      },
      target: {
        href: `/inbox?module=${route}&sync=failures`,
        label: "Sync failures",
      },
      actor: { kind: "system" },
      refs: failedIds,
    },
    { toast: false }
  );
};

type UseTallySyncArgs = {
  /** Every item for the current company, approved or not. */
  items: Item[];
  /** The route the workspace is scoped to; null on the Inbox proper. */
  route: Route | null;
};

/**
 * Unified Inbox — ERP sync orchestration.
 *
 * Owns the whole flow the "Sync Management - Phase 2" Figma page designs:
 * confirm → push → outcome, with Continue in Background and Stop Sync as the
 * two exits from the middle. Components only render what comes back from here.
 *
 * The one thing this hook fakes is the push itself. It walks the queue on a
 * timer instead of streaming job events, which is why the seams are marked DEV
 * rather than hidden — swapping the timer for a subscription is the whole
 * integration.
 *
 * DEV: production replaces the timer with
 *   POST /api/tally/sync { modules }  → { jobId }
 *   then an Ably subscription on the job channel for per-document progress.
 * Everything else here — phase, the doc list, the outcome, which ids are in
 * flight — is state derived from those events and survives the swap unchanged.
 */
export const useTallySync = ({ items, route }: UseTallySyncArgs) => {
  const [phase, setPhase] = useState<SyncPhase>("idle");

  // DEV: read from the accounting-tool connection status production already
  // polls — the same source that disables Sync app-wide.
  const [connection] = useState<TallyConnection>("connected");

  /** Ids already in ERP, so the list can draw the synced cloud on them. */
  const [syncedIds, setSyncedIds] = useState<Set<string>>(new Set());

  const { current, included } = useMemo(
    () => buildSyncModules(items, syncedIds, route),
    [items, syncedIds, route]
  );

  /**
   * Which modules go across. What starts checked is `defaultSelectedKeys` —
   * the pressed module on a module page, everything with work in it on the
   * Inbox. Either way every box comes off again: scope is the question this
   * modal asks, and a question with one un-answerable part is worse than no
   * question.
   */
  const [selectedKeys, setSelectedKeys] = useState<Set<SyncModuleKey>>(() =>
    defaultSelectedKeys(current, included)
  );

  /**
   * Re-seed while the modal is shut — when the route scope moves the current
   * module out from under us, or when approving a document puts work into a
   * bucket the Inbox's "everything with something in it" default should now
   * be ticking. Gated on `idle` so it can never reach in and re-tick a box
   * the user has just cleared with the modal open.
   */
  const defaultKeysSignature = [
    // The scope itself leads, and an empty string is the Inbox. Without it the
    // signature misses the one transition that matters most: `router.query` is
    // empty on a module page's first render, so the hook seeds Inbox-style —
    // everything with work in it — and the scope only arrives a render later.
    // The buckets holding work are usually the same on both sides of that, so
    // a signature made of counts alone reads as "nothing changed" and leaves
    // the Inbox default sitting on a page that asked for one module.
    current?.key ?? "",
    ...syncModuleList(current, included)
      .filter((module) => module.count > 0)
      .map((module) => module.key),
  ].join(",");
  useEffect(() => {
    if (phase !== "idle") return;
    setSelectedKeys(defaultSelectedKeys(current, included));
    // `defaultKeysSignature` stands in for the modules themselves: it changes
    // exactly when the default would, and not on every recount.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [defaultKeysSignature, phase]);

  const toggleModule = useCallback((key: SyncModuleKey) => {
    setSelectedKeys((prev) => {
      const next = new Set(prev);
      if (next.has(key)) next.delete(key);
      else next.add(key);
      return next;
    });
  }, []);

  const selectedCount = useMemo(
    () => countSelected(syncModuleList(current, included), selectedKeys),
    [current, included, selectedKeys]
  );

  /* ------------------------------------------------------------ the run */

  const [docs, setDocs] = useState<SyncDoc[]>([]);
  const [run, setRun] = useState<SyncRun | null>(null);

  /**
   * The modules the run was launched with, frozen at launch and in send order.
   *
   * Frozen because `current` and the counts behind it are derived from what is
   * still unsynced, so they move the instant the first documents land — a run
   * started on Bills would relabel itself "Invoices" underneath the counter as
   * it drained. What the progress modal names has to be what was pressed Sync
   * on.
   */
  const [runModules, setRunModules] = useState<SyncModule[]>([]);

  /**
   * What ERP rejected on the last run. The result card's "See what failed"
   * is only worth pressing if it lands somewhere — it narrows the list to
   * exactly these, which is the nearest thing this prototype has to the Sync
   * Management history screen the Figma links to.
   */
  const [reviewingFailures, setReviewingFailures] = useState(false);
  /**
   * A chosen set to narrow the list to, with what to call it: one reason's
   * held vouchers, opened from the gate when there are too many to work in
   * the dialog. Null means the narrowing is the last run's rejections.
   */
  const [reviewSet, setReviewSet] = useState<{
    ids: Set<string>;
    label: string;
  } | null>(null);

  /**
   * The three layers' shared memory (12 Nov 2026).
   *
   * `rejected` is what ERP sent back, with the cause it gave: a voucher stays
   * in it until a later run carries it across. `fixedIds` is every hold the
   * accountant has cleared, by a one-click fix here or by editing the
   * voucher, so the same cause is never raised on it again.
   */
  const [rejected, setRejected] = useState<Map<string, SyncIssueCode>>(
    new Map()
  );
  const [fixedIds, setFixedIds] = useState<Set<string>>(new Set());
  const failedSyncIds = useMemo(() => new Set(rejected.keys()), [rejected]);
  const [lastSynced, setLastSynced] = useState(SYNC_LAST_SYNCED_SEED);

  /** Why this voucher would not go across right now, if anything. */
  const issueOf = useCallback(
    (item: Item): SyncIssueCode | null =>
      fixedIds.has(item.id)
        ? null
        : (rejected.get(item.id) ?? gateIssue(item)),
    [fixedIds, rejected]
  );

  /**
   * Layer 1, the gate: every voucher the checked modules would send, split
   * into the ones ERP will take and the ones it would reject, each held back
   * under its root cause.
   */
  const gate = useMemo(() => {
    const pool = syncModuleList(current, included)
      .filter((module) => selectedKeys.has(module.key))
      .flatMap((module) =>
        syncableItems(items, syncedIds, module.key as Route)
      );
    const holds: SyncHold[] = [];
    let ready = 0;
    let readyAmount = 0;
    pool.forEach((item) => {
      const code = issueOf(item);
      if (code) holds.push(holdFor(item, code, rejected.has(item.id)));
      else {
        ready += 1;
        readyAmount += item.amount;
      }
    });
    return {
      total: pool.length,
      ready,
      readyAmount,
      heldAmount: holds.reduce((sum, hold) => sum + hold.amount, 0),
      held: holds.length,
      failedEarlier: holds.filter((hold) => hold.rejected).length,
      groups: groupHolds(holds),
    };
  }, [current, included, selectedKeys, items, syncedIds, issueOf, rejected]);

  /** Every hold on the board, whatever is ticked: the Sync button's state. */
  const board = useMemo(() => {
    const pool = syncableItems(items, syncedIds, null);
    return {
      waiting: pool.length,
      held: pool.filter((item) => issueOf(item)).length,
    };
  }, [items, syncedIds, issueOf]);

  /** Clear holds: a one-click fix, or an edit saved on the voucher. */
  const fixIssues = useCallback((ids: string[]) => {
    setFixedIds((prev) => {
      const next = new Set(prev);
      ids.forEach((id) => next.add(id));
      return next;
    });
    setRejected((prev) => {
      if (!ids.some((id) => prev.has(id))) return prev;
      const next = new Map(prev);
      ids.forEach((id) => next.delete(id));
      return next;
    });
  }, []);

  const timerRef = useRef<number | null>(null);

  const clearTimer = () => {
    if (timerRef.current !== null) {
      window.clearInterval(timerRef.current);
      timerRef.current = null;
    }
  };
  useEffect(() => clearTimer, []);

  /**
   * Nothing approved and unsynced is a one-click-away state, not an edge case:
   * sync everything once and the next press has no work to offer. Opening a
   * modal of zeroes with a dead button says less than saying so.
   */
  /*
    Measured on what the modal would open checked, not on the whole board.
    Scoped to a module that has nothing approved, that is still nothing to send
    — the Bills sitting in another bucket are not what Sync was pressed on, and
    opening on a dead button to say so is worse than saying so. On the Inbox
    the default is every bucket holding work, so this is the whole board there,
    which is the point.
  */
  const hasSyncable =
    countSelected(
      syncModuleList(current, included),
      defaultSelectedKeys(current, included)
    ) > 0;

  /*
    Always opens (12 Nov 2026). With nothing waiting the modal is the calm
    all-clear, "Books match ERP", which says more than a toast did.
  */
  const openConfirm = useCallback(() => setPhase("confirm"), []);
  const closeConfirm = useCallback(() => setPhase("idle"), []);

  /**
   * Start a run. By default only the vouchers that passed the gate leave;
   * `includeHeld` sends the held ones too, because the gate is advice, not a
   * wall. Whatever ERP rejects comes home with its cause (layer 2).
   */
  const start = useCallback(
    (options?: { includeHeld?: boolean }) => {
      const modules = runModulesFor(current, included, selectedKeys);
      const byId = new Map(items.map((item) => [item.id, item]));
      const queue = buildSyncQueue(items, syncedIds, modules).filter((doc) => {
        const item = byId.get(doc.id);
        return options?.includeHeld || !item || !issueOf(item);
      });
      if (queue.length === 0) return;

      /**
       * What the counter says it is sending. One module speaks its own noun
       * ("29 / 47 Bills"); more than one has no shared noun, so the design
       * falls back to "items" and moves the per-module detail into the rollup.
       */
      const unitPlural = modules.length === 1 ? modules[0].unitPlural : "items";

      // Offline: the run is parked rather than attempted.
      if (connection === "offline") {
        setPhase("idle");
        toast.info(
          `${queue.length} ${
            queue.length === 1 && modules.length === 1
              ? modules[0].unit
              : unitPlural
          } queued — they'll sync when ERP reconnects.`
        );
        return;
      }

      // Which vouchers ERP will send back, and why, is settled up front so
      // the progress list and the result card can never disagree.
      const verdicts = new Map<string, SyncIssueCode>();
      queue.forEach((doc) => {
        const item = byId.get(doc.id);
        if (!item || fixedIds.has(item.id)) return;
        const code = issueOf(item) ?? erpRejection(item);
        if (code) verdicts.set(doc.id, code);
      });
      const failedCount = verdicts.size;
      const outcome =
        failedCount === 0
          ? "success"
          : failedCount === queue.length
            ? "failure"
            : "partial";

      setDocs(
        queue.map((doc, i) => (i === 0 ? { ...doc, state: "pushing" } : doc))
      );
      setRunModules(modules);
      setRun(null);
      setReviewingFailures(false);
      setPhase("running");

      // A long queue ticks at the normal rate; a short one is stretched so
      // the modal is readable. See SYNC_MIN_RUN_MS.
      const tick = Math.max(SYNC_TICK_MS, SYNC_MIN_RUN_MS / queue.length);

      let cursor = 0;
      timerRef.current = window.setInterval(() => {
        setDocs((prev) =>
          prev.map((doc, index) => {
            if (index < cursor) return doc;
            if (index === cursor)
              return {
                ...doc,
                state: verdicts.has(doc.id) ? "failed" : "pushed",
              };
            if (index === cursor + 1) return { ...doc, state: "pushing" };
            return doc;
          })
        );

        cursor += 1;
        if (cursor < queue.length) return;

        clearTimer();
        const pushedIds = queue
          .filter((doc) => !verdicts.has(doc.id))
          .map((doc) => doc.id);
        const failedIds = queue
          .filter((doc) => verdicts.has(doc.id))
          .map((doc) => doc.id);
        setSyncedIds((prev) => {
          const next = new Set(prev);
          pushedIds.forEach((id) => next.add(id));
          return next;
        });
        setRejected((prev) => {
          const next = new Map(prev);
          pushedIds.forEach((id) => next.delete(id));
          verdicts.forEach((code, id) => next.set(id, code));
          return next;
        });
        if (pushedIds.length > 0) setLastSynced(stamp(new Date()));
        setRun({
          outcome,
          pushed: pushedIds.length,
          failed: failedCount,
          total: queue.length,
          durationSeconds: SYNC_DURATION_SECONDS,
          unitPlural,
          rejections: groupHolds(
            failedIds.flatMap((id) => {
              const item = byId.get(id);
              const code = verdicts.get(id);
              return item && code ? [holdFor(item, code, true)] : [];
            })
          ),
        });
        noticeRun(
          items,
          pushedIds,
          failedIds,
          modules.length === 1 ? modules[0].unit : "item",
          unitPlural
        );
        // A backgrounded run reports in a toast; a watched one shows the card.
        setPhase((currentPhase) =>
          currentPhase === "background" ? "background" : "result"
        );
      }, tick);
    },
    [
      connection,
      current,
      included,
      items,
      selectedKeys,
      syncedIds,
      issueOf,
      fixedIds,
    ]
  );

  /** Continue in Background — the run keeps going, the modal gets out of it. */
  const continueInBackground = useCallback(() => setPhase("background"), []);

  /** Stop Sync — what has landed stays landed; the rest is abandoned. */
  const stop = useCallback(() => {
    clearTimer();
    const pushed = docs.filter((doc) => doc.state === "pushed");
    setSyncedIds((prev) => {
      const next = new Set(prev);
      pushed.forEach((doc) => next.add(doc.id));
      return next;
    });
    setPhase("idle");
    setDocs([]);
    setRun(null);
    // The run's own modules, not `current`: the counts behind `current` have
    // already shifted under the documents this run pushed.
    const noun =
      runModules.length === 1
        ? pushed.length === 1
          ? runModules[0].unit
          : runModules[0].unitPlural
        : "items";
    toast.info(
      pushed.length > 0
        ? `Sync stopped. ${pushed.length} ${noun} already went through.`
        : "Sync stopped. Nothing went through."
    );
  }, [runModules, docs]);

  /** Done — dismisses the result card and leaves the list as it was. */
  const dismissResult = useCallback(() => {
    setPhase("idle");
    setDocs([]);
    setRun(null);
  }, []);

  /** See what failed / See what went wrong — dismisses, then narrows the list. */
  const reviewFailures = useCallback(() => {
    setReviewSet(null);
    setReviewingFailures(true);
    dismissResult();
  }, [dismissResult]);

  const clearFailureReview = useCallback(() => {
    setReviewingFailures(false);
    setReviewSet(null);
  }, []);

  /** Work one reason's vouchers in the list instead of in the dialog. */
  const reviewHolds = useCallback((ids: string[], label: string) => {
    setReviewSet({ ids: new Set(ids), label });
    setReviewingFailures(true);
    setPhase("idle");
  }, []);

  /** Fix now: from the result card straight back to the gate. */
  const fixNow = useCallback(() => {
    setDocs([]);
    setRun(null);
    setPhase("confirm");
  }, []);

  /**
   * A posted voucher that has been edited since.
   *
   * There is no re-sync flow, and deliberately so: the copy in ERP is simply
   * out of date, which is the same condition as a voucher that never went
   * across. Dropping the id puts it back in `syncableItems`, so the next
   * ordinary run picks it up with everything else.
   */
  const markForResync = useCallback((id: string) => {
    setSyncedIds((prev) => {
      if (!prev.has(id)) return prev;
      const next = new Set(prev);
      next.delete(id);
      return next;
    });
  }, []);

  /* ------------------------ how a backgrounded run reports what it did */

  const reportedRef = useRef<SyncRun | null>(null);
  useEffect(() => {
    if (phase !== "background" || !run || reportedRef.current === run) return;
    reportedRef.current = run;

    // Same singular guard as the result card — see sync-result-modal.
    const unit =
      run.total === 1 ? run.unitPlural.replace(/s$/, "") : run.unitPlural;

    if (run.outcome === "success") {
      toast.success(
        run.total === 1
          ? `${unit} is in ERP`
          : `All ${run.total} ${unit.toLowerCase()} are in ERP`,
        {
          description: `Done in ${run.durationSeconds} seconds`,
        }
      );
    } else if (run.outcome === "partial") {
      toast.warning(
        `${run.failed} ${
          run.failed === 1 ? run.unitPlural.replace(/s$/, "") : run.unitPlural
        } didn’t reach ERP`,
        {
          description: `${run.pushed} of ${run.total} went through. Open Sync to see why ERP rejected the rest.`,
        }
      );
    } else {
      toast.error("Sync failed", {
        description: `None of the ${run.total} ${unit.toLowerCase()} went through. Open Sync to see why.`,
      });
    }

    setPhase("idle");
    setDocs([]);
    setRun(null);
  }, [phase, run]);

  /* ---------------------------------------------------------- derived */

  const isRunning = phase === "running" || phase === "background";
  const settledCount = docs.filter(
    (doc) => doc.state === "pushed" || doc.state === "failed"
  ).length;

  /**
   * The rollup the multi-module progress screen draws.
   *
   * Derived from the doc list rather than tracked separately, so it cannot
   * drift from the counter above it. Because the queue is grouped by module,
   * at most one module is ever active.
   */
  const moduleProgress = useMemo<SyncModuleProgress[]>(
    () =>
      runModules.map((module) => {
        const mine = docs.filter((doc) => doc.route === module.key);
        const settled = mine.filter(
          (doc) => doc.state === "pushed" || doc.state === "failed"
        ).length;
        const active = mine.some((doc) => doc.state === "pushing");
        return {
          key: module.key,
          label: module.label,
          settled,
          total: mine.length,
          state:
            mine.length > 0 && settled === mine.length
              ? "done"
              : active
                ? "active"
                : "pending",
        };
      }),
    [docs, runModules]
  );

  /** Ids currently going across, for the amber cloud on the list row. */
  const inFlightIds = useMemo(
    () =>
      isRunning
        ? new Set(
            docs
              .filter(
                (doc) => doc.state === "queued" || doc.state === "pushing"
              )
              .map((doc) => doc.id)
          )
        : new Set<string>(),
    [docs, isRunning]
  );

  /** The connector's three states, plus the run itself. */
  const status: SyncStatus = isRunning
    ? "running"
    : failedSyncIds.size > 0
      ? "failed"
      : board.held > 0
        ? "review"
        : "clear";

  return {
    phase,
    connection,
    isRunning,
    hasSyncable,

    // the three layers
    status,
    waitingCount: board.waiting,
    gate,
    issueOf,
    fixIssues,
    fixNow,
    lastSynced,

    // confirm
    currentModule: current,
    includedModules: included,
    selectedKeys,
    selectedCount,
    toggleModule,
    openConfirm,
    closeConfirm,
    start,

    // progress — runModules, not currentModule: see the note on runModules.
    runModules,
    moduleProgress,
    docs,
    settledCount,
    continueInBackground,
    stop,

    // result
    run,
    dismissResult,
    reviewFailures,

    // list decoration + the post-failure filter
    inFlightIds,
    syncedIds,
    markForResync,
    failedSyncIds,
    reviewingFailures,
    reviewIds: reviewSet?.ids ?? failedSyncIds,
    reviewLabel: reviewSet?.label ?? "Didn’t reach ERP",
    reviewHolds,
    clearFailureReview,
  };
};
