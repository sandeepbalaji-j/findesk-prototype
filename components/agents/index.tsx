import React, { useEffect, useState } from "react";
import { useRouter } from "next/router";
import CollectionSetup from "./collection-setup";
import CollectionCard from "@/components/neo/common/collection-card";
import {
  BACKFILL_LABEL,
  collectionDraft,
  patchCollectionDraft,
  setDraftChannel,
  setSourceStatus,
  sinceFor,
  startCollectionDraft,
} from "@/hooks/pages/inbox/use-inbox-sources";
import { useCollectionAgent } from "@/hooks/pages/agents/use-collection-agent";
import {
  ArrowLeft,
  Check,
  Copy,
  FolderTree,
  Inbox,
  Mail,
  MessageCircle,
  Play,
} from "@/components/icons";
import type {
  CollectionRun,
  InboxSource,
  SourceProvider,
  SourceReceipt,
} from "@/types/pages/inbox/sources";
import { cn } from "@/lib/utils";

/**
 * Document collection's own screen (11 Nov 2026 rebuild). User: the Setup
 * tab "looks pathetic … nothing is properly structured". What was wrong was
 * structure, not polish: three tabs that repeated each other (sources were
 * listed on Overview, twice on Setup, and the rules in two places), actions
 * scattered (Run now on two tabs, Overview's own button row, an "Edit
 * sources and rules" button floating under a card), status in a 12px pill,
 * raw timestamps, Disconnect as plain text beside a plain-text status, and
 * cards nested in a card.
 *
 * Now one page, read top to bottom, each fact said once:
 *   header   name, live status line (state · cadence · last check) and the
 *            three actions: Run now, Pause/Resume, Edit setup
 *   Last run the four outcomes as one strip, the same buckets the setup's
 *            scan and first collection use, with Open Inbox
 *   Sources  the same rows as setup step 1 (icon, name, one detail line,
 *            last check, state, action), so connecting and managing look
 *            the same
 *   Rules    the setup's choices as a four-up definition strip
 *   History  every run as a table row: when, how it started, outcome
 *            counts, documents (links), status
 * Not set up: what the agent does in three steps and one Set up button.
 * Editing opens the four-step setup flow in place.
 */

const PROVIDER: Record<SourceProvider, { label: string; Icon: typeof Inbox }> = {
  Forwarding: { label: "Forwarding address", Icon: Inbox },
  Gmail: { label: "Gmail", Icon: Mail },
  "Google Drive": { label: "Google Drive", Icon: FolderTree },
  "WhatsApp Business": { label: "WhatsApp", Icon: MessageCircle },
};

const BUCKETS = [
  { id: "ready", label: "To Inbox", outcomes: ["prepared"] },
  { id: "held", label: "Held for you", outcomes: ["needs-decision", "failed"] },
  { id: "linked", label: "In books", outcomes: ["linked"] },
  { id: "skipped", label: "Skipped", outcomes: ["skipped"] },
] as const;

const RUN_STATUS: Record<CollectionRun["status"], string> = {
  running: "Running",
  completed: "Finished",
  partial: "Finished · some held",
  stopped: "Stopped",
  failed: "Did not finish",
};

const when = (iso?: string) =>
  iso
    ? new Date(iso).toLocaleString("en-IN", {
        day: "numeric",
        month: "short",
        hour: "numeric",
        minute: "2-digit",
      })
    : "";

/** Receipts written during one run. */
const receiptsOf = (run: CollectionRun | undefined, all: SourceReceipt[]) => {
  if (!run) return [];
  const from = +new Date(run.startedAt) - 1000;
  const to = run.finishedAt ? +new Date(run.finishedAt) + 1000 : Infinity;
  return all.filter((r) => {
    const t = +new Date(r.collectedAt);
    return t >= from && t <= to;
  });
};

const count = (rows: SourceReceipt[], b: (typeof BUCKETS)[number]) =>
  rows.filter((r) => (b.outcomes as readonly string[]).includes(r.outcome)).length;

const Tally = ({ rows }: { rows: SourceReceipt[] }) => (
  <dl className="cs-tally ag-tally">
    {BUCKETS.map((b) => (
      <div key={b.id}>
        <dt>
          <span className={cn("cs-pip", `cs-pip--${b.id}`)} aria-hidden />
          {b.label}
        </dt>
        <dd className="fig">{count(rows, b)}</dd>
      </div>
    ))}
  </dl>
);

const SourceRow = ({ s, locked }: { s: InboxSource; locked: boolean }) => {
  const meta = PROVIDER[s.provider];
  const on = s.status === "connected";
  const [copied, setCopied] = useState(false);
  const copy = async () => {
    try {
      await navigator.clipboard.writeText(s.account);
      setCopied(true);
      setTimeout(() => setCopied(false), 1600);
    } catch {
      /* the address stays on screen to copy by hand */
    }
  };
  return (
    <li className={cn("cs-src ag-src", on && "is-on")}>
      <span className="cs-src-icon" aria-hidden>
        <meta.Icon className="size-icon-sm" />
      </span>
      <div className="cs-src-main">
        <p className="cs-src-title">{meta.label}</p>
        <p className="cs-src-hint">
          {s.provider === "Forwarding" ? (
            <>
              <code className="cs-address">{s.account}</code>
              <button type="button" className="cs-icon-btn" onClick={copy} aria-label="Copy the forwarding address">
                {copied ? <Check className="size-icon-sm text-pi-success" /> : <Copy className="size-icon-sm" />}
              </button>
            </>
          ) : (
            <span className="truncate">
              {s.account} · {s.scope}
            </span>
          )}
        </p>
      </div>
      <div className="cs-src-side">
        <span className="ag-checked">
          {s.lastChecked ? `Checked ${when(s.lastChecked)}` : "Not checked yet"}
        </span>
        <span className={on ? "cs-live" : "cs-live is-off"}>{on ? "Connected" : "Disconnected"}</span>
        <button
          type="button"
          className={cn("lib-btn", on && "lib-btn--quiet")}
          disabled={locked}
          onClick={() => setSourceStatus(s.id, on ? "disconnected" : "connected")}
        >
          {on ? "Disconnect" : "Reconnect"}
        </button>
      </div>
    </li>
  );
};

const Agents = ({ company }: { company: string }) => {
  const router = useRouter();
  const c = useCollectionAgent(company);
  const [editing, setEditing] = useState(false);
  const editSetup = () => {
    if (!collectionDraft(company)) startCollectionDraft(company);
    patchCollectionDraft(company, { notify: "off" }, true);
    // A source disconnected on this page starts the setup as not connected,
    // so the two screens never disagree about a channel.
    const d = collectionDraft(company);
    for (const ch of d?.channels ?? []) {
      const src = c.sources.find((s) => s.provider === ch.provider);
      if (src && src.status !== "connected" && ch.status === "connected")
        setDraftChannel(company, { ...ch, status: "skipped" });
    }
    setEditing(true);
  };
  // ?setup=1 (from the agents list) opens straight on the setup.
  useEffect(() => {
    if (router.query.setup && !c.agent.configured) editSetup();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [router.query.setup]);

  const back = () => void router.push("/inbox?module=NEO&page=agents");
  const draft = !c.agent.configured && !!c.agent.setup;
  const setup = c.agent.setup;
  const latest = c.runs[0];
  const lastRows = receiptsOf(latest, c.receipts);
  const lastCheck = c.sources
    .map((s) => s.lastChecked)
    .filter(Boolean)
    .sort()
    .at(-1);
  const locked = c.busy || c.neoBusy;
  const tone =
    c.status === "Watching" || c.status === "Ready"
      ? "ok"
      : c.status === "Running"
        ? "run"
        : "warn";

  const Back = (
    <button type="button" className="ag-back" onClick={back}>
      <ArrowLeft className="size-icon-sm" />
      All agents
    </button>
  );

  /* ---- editing: the four-step setup flow, in its framed panel ---- */
  if (editing)
    return (
      <div className="neo-skills-scroll min-h-0 min-w-0 flex-1 overflow-auto">
        <div className="lib-page ag-page">
          {Back}
          <div className="agent-detail-panel">
            <header className="agent-detail-header">
              <h1 className="sk-title">Document collection</h1>
              <p className="sk-lede">
                {c.agent.configured ? "Change where bills come from and how they are handled." : "Set up where bills come from. Nothing is collected until the last step."}
              </p>
            </header>
            <div className="agent-detail-body">
              <CollectionSetup company={company} onDone={() => setEditing(false)} />
            </div>
          </div>
        </div>
      </div>
    );

  return (
    <div className="neo-skills-scroll min-h-0 min-w-0 flex-1 overflow-auto">
      <div className="lib-page ag-page">
        {Back}

        <header className="ag-head">
          <div className="min-w-0">
            <h1 className="sk-title">Document collection</h1>
            {c.agent.configured ? (
              <p className="ag-status">
                <span className={cn("ag-dot", `is-${tone}`)} aria-hidden />
                <b>{c.status}</b>
                <span>{c.agent.runMode === "continuous" ? "Checks every 15 minutes" : "Checks when you ask"}</span>
                {lastCheck ? <span>Last check {when(lastCheck)}</span> : null}
              </p>
            ) : (
              <p className="sk-lede">Collects supplier bills from where they arrive and prepares drafts for your review.</p>
            )}
          </div>
          <div className="ag-actions">
            {!c.agent.configured ? (
              <button type="button" className="lib-btn lib-btn--primary" onClick={editSetup}>
                {draft ? "Continue setup" : "Set up"}
              </button>
            ) : (
              <>
                <button type="button" className="lib-btn" disabled={locked} onClick={editSetup}>
                  Edit setup
                </button>
                {c.agent.runMode === "continuous" && (
                  <button type="button" className="lib-btn" onClick={c.pause}>
                    {c.agent.paused ? "Resume" : "Pause"}
                  </button>
                )}
                {c.busy ? (
                  <button type="button" className="lib-btn" onClick={c.stop}>
                    Stop
                  </button>
                ) : (
                  <button
                    type="button"
                    className="lib-btn lib-btn--primary"
                    disabled={!c.connected.length || c.neoBusy}
                    onClick={c.run}
                  >
                    <Play className="size-icon-sm" />
                    Run now
                  </button>
                )}
              </>
            )}
          </div>
        </header>

        {!c.agent.configured ? (
          <>
            <ol className="ag-steps">
              {[
                ["Connect", "Your forwarding address works at once. Add Gmail, Drive or WhatsApp if bills arrive there."],
                ["Scan", "A dry run over recent mail shows what would reach Inbox, what's held and what's skipped."],
                ["Turn on", "Pick the rules, then collect. Bills arrive as drafts; nothing is approved or posted."],
              ].map(([t, d], i) => (
                <li key={t}>
                  <span className="ag-step-n fig">{i + 1}</span>
                  <p className="ag-step-t">{t}</p>
                  <p className="ag-step-d">{d}</p>
                </li>
              ))}
            </ol>
            {draft && (
              <section className="ag-section">
                <h2 className="ag-label">Saved draft</h2>
                <CollectionCard hideNotices card={{ kind: "collection-setup", company }} />
              </section>
            )}
          </>
        ) : (
          <>
            <section className="ag-section">
              <div className="ag-section-head">
                <h2 className="ag-label">Last run</h2>
                {latest ? (
                  <span className="ag-meta">
                    {when(latest.startedAt)} · {latest.trigger === "continuous" ? "Background check" : "Run by you"}
                  </span>
                ) : null}
                <button type="button" className="ag-link" onClick={() => void router.push("/inbox")}>
                  Open Inbox
                </button>
              </div>
              {latest ? (
                <Tally rows={lastRows} />
              ) : (
                <p className="ag-empty">No run yet. Run now, or wait for the next check.</p>
              )}
            </section>

            <section className="ag-section">
              <div className="ag-section-head">
                <h2 className="ag-label">Sources</h2>
                <span className="ag-meta">
                  {c.connected.length} of {c.sources.length} connected
                </span>
              </div>
              <ul className="cs-sources">
                {c.sources.map((s) => (
                  <SourceRow key={s.id} s={s} locked={locked} />
                ))}
              </ul>
            </section>

            {setup ? (
              <section className="ag-section">
                <div className="ag-section-head">
                  <h2 className="ag-label">Rules</h2>
                </div>
                <dl className="ag-rules">
                  <div>
                    <dt>Collects</dt>
                    <dd>{setup.files === "all" ? "Bills; anything else held for you" : "Supplier bills only"}</dd>
                  </div>
                  <div>
                    <dt>From</dt>
                    <dd>{setup.senders === "anyone" ? "Anyone who sends one" : "Suppliers in your masters and staff"}</dd>
                  </div>
                  <div>
                    <dt>Looked back to</dt>
                    <dd>
                      {BACKFILL_LABEL[setup.backfill]}
                      <span className="ag-sub">{when(`${sinceFor(setup.backfill)}T00:00:00`).replace(/,.*$/, "")}</span>
                    </dd>
                  </div>
                  <div>
                    <dt>Tells you</dt>
                    <dd>
                      {setup.notify === "daily" ? "Once a day" : setup.notify === "each" ? "As each bill arrives" : "Only in Inbox"}
                    </dd>
                  </div>
                </dl>
                {setup.allowed.length || setup.blocked.length || setup.note ? (
                  <dl className="ag-rules ag-rules--extra">
                    {setup.allowed.length ? (
                      <div>
                        <dt>Always collect from</dt>
                        <dd>{setup.allowed.join(", ")}</dd>
                      </div>
                    ) : null}
                    {setup.blocked.length ? (
                      <div>
                        <dt>Never collect from</dt>
                        <dd>{setup.blocked.join(", ")}</dd>
                      </div>
                    ) : null}
                    {setup.note ? (
                      <div>
                        <dt>Note for Dex</dt>
                        <dd>{setup.note}</dd>
                      </div>
                    ) : null}
                  </dl>
                ) : null}
              </section>
            ) : null}

            <section className="ag-section">
              <div className="ag-section-head">
                <h2 className="ag-label">History</h2>
                <span className="ag-meta">{c.runs.length} run{c.runs.length === 1 ? "" : "s"}</span>
              </div>
              {c.runs.length ? (
                <div className="ag-table-wrap">
                  <table className="ag-table">
                    <thead>
                      <tr>
                        <th>When</th>
                        <th>Started by</th>
                        <th>Outcome</th>
                        <th>Documents</th>
                        <th>Status</th>
                      </tr>
                    </thead>
                    <tbody>
                      {c.runs.map((r) => {
                        const rows = receiptsOf(r, c.receipts);
                        const docs = r.itemIds;
                        return (
                          <tr key={r.id}>
                            <td className="fig">{when(r.startedAt)}</td>
                            <td>{r.trigger === "continuous" ? "Background check" : "You"}</td>
                            <td className="ag-outcome">
                              {BUCKETS.map((b) => {
                                const n = count(rows, b);
                                return n ? (
                                  <span key={b.id}>
                                    <span className={cn("cs-pip", `cs-pip--${b.id}`)} aria-hidden />
                                    <b className="fig">{n}</b> {b.label.charAt(0).toLowerCase() + b.label.slice(1)}
                                  </span>
                                ) : null;
                              })}
                              {!rows.length ? <span className="text-pi-faint">Nothing new</span> : null}
                            </td>
                            <td>
                              {docs.slice(0, 3).map((id, i) => (
                                <React.Fragment key={id}>
                                  {i ? ", " : ""}
                                  <a
                                    className="ag-doc"
                                    href={`/inbox?id=${encodeURIComponent(id)}`}
                                    onClick={(e) => {
                                      e.preventDefault();
                                      void router.push(`/inbox?id=${encodeURIComponent(id)}`);
                                    }}
                                  >
                                    {id.replace(`COLLECT-${company}-`, "")}
                                  </a>
                                </React.Fragment>
                              ))}
                              {docs.length > 3 ? <span className="text-pi-faint"> +{docs.length - 3}</span> : null}
                              {!docs.length ? <span className="text-pi-faint">None</span> : null}
                            </td>
                            <td>
                              <span className={cn("ag-run", `is-${r.status}`)}>{RUN_STATUS[r.status]}</span>
                              {["failed", "stopped"].includes(r.status) ? (
                                <button type="button" className="ag-link" disabled={locked || !c.connected.length} onClick={c.run}>
                                  Retry
                                </button>
                              ) : null}
                            </td>
                          </tr>
                        );
                      })}
                    </tbody>
                  </table>
                </div>
              ) : (
                <p className="ag-empty">Runs appear here once Document collection checks your sources.</p>
              )}
            </section>

            <p className="ag-foot">Creates drafts for review. It never approves, posts or sends anything.</p>
          </>
        )}
      </div>
    </div>
  );
};

export default Agents;
