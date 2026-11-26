import React, { useEffect, useMemo, useRef, useState } from "react";
import { useRouter } from "next/router";
import {
  Check,
  Copy,
  FolderTree,
  Inbox,
  Mail,
  MessageCircle,
  ShieldCheck,
  X,
} from "@/components/icons";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogTitle,
} from "@/components/ui/dialog";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import {
  collectionAgent,
  collectionDraft,
  collectSources,
  commitCollectionSetup,
  discardCollectionDraft,
  dryRunCollection,
  patchCollectionDraft,
  setDraftChannel,
  sinceFor,
  useInboxSources,
  BACKFILL_LABEL,
} from "@/hooks/pages/inbox/use-inbox-sources";
import { SOURCE_SCOPES, forwardingAddress } from "@/config/pages/inbox/mock-sources";
import { companyOf } from "@/components/inbox/v2/store";
import type {
  CollectionDryRunRow,
  CollectionSetup as Setup,
  SourceProvider,
  SourceReceipt,
} from "@/types/pages/inbox/sources";
import { cn } from "@/lib/utils";

/**
 * Document collection setup as a real flow (9 Nov 2026). User: the one-screen
 * setup "looks like a very mocked up experience; it doesn't show how it works
 * or how the setup is being made in real time".
 *
 *   1 Connect   forwarding works at once; Gmail / Drive / WhatsApp go through
 *               a consent step, connect, then list their labels or folders
 *               with what each holds.
 *   2 Scan      Dex reads the connected sources since the start date and the
 *               documents land one by one in To Inbox · Held · In books ·
 *               Skipped, each with its reason (the real dry run, paced).
 *   3 Rules     the rule sentence, sender lists and a note, with suggestions
 *               taken from what the scan found; the tally follows each change.
 *   4 Turn on   saves the setup and runs the first collection for real
 *               (collectSources), streaming each document into Inbox.
 * Nothing here approves, posts or replies.
 */

type Step = "connect" | "scan" | "rules" | "live";
const STEPS: { id: Step; label: string }[] = [
  { id: "connect", label: "Connect sources" },
  { id: "scan", label: "Scan" },
  { id: "rules", label: "Rules" },
  { id: "live", label: "Turn on" },
];

const CHANNELS: {
  provider: SourceProvider;
  title: string;
  hint: string;
  account: string;
  Icon: React.ComponentType<{ className?: string }>;
  asks: string[];
  scopeNoun?: string;
}[] = [
  {
    provider: "Gmail",
    title: "Gmail",
    hint: "Bills that land in a mail label",
    account: "accounts@tillwave.com",
    Icon: Mail,
    asks: ["See your labels", "Read mail that has attachments, in the label you pick"],
    scopeNoun: "label",
  },
  {
    provider: "Google Drive",
    title: "Google Drive",
    hint: "A folder your client shares with you",
    account: "finance@tillwave.com",
    Icon: FolderTree,
    asks: ["See your folders", "Read files in the folder you pick"],
    scopeNoun: "folder",
  },
  {
    provider: "WhatsApp Business",
    title: "WhatsApp",
    hint: "Bills sent to your business number",
    account: "+91 98450 12342",
    Icon: MessageCircle,
    asks: ["Receive messages sent to this number", "Read attached photos and PDFs"],
  },
];

const BUCKETS = [
  { id: "ready", label: "To Inbox", outcomes: ["prepared"] },
  { id: "held", label: "Held for you", outcomes: ["needs-decision", "failed"] },
  { id: "linked", label: "In books", outcomes: ["linked"] },
  { id: "skipped", label: "Skipped", outcomes: ["skipped"] },
] as const;
const bucketOf = (outcome: string) =>
  BUCKETS.find((b) => (b.outcomes as readonly string[]).includes(outcome))?.id ?? "held";

const reduced = () =>
  typeof window !== "undefined" &&
  window.matchMedia?.("(prefers-reduced-motion: reduce)").matches;
const wait = (ms: number) =>
  new Promise<void>((r) => setTimeout(r, reduced() ? 0 : ms));
const day = (iso: string) =>
  new Date(`${iso}T00:00:00`).toLocaleDateString("en-IN", { day: "numeric", month: "short", year: "numeric" });

/* ------------------------------------------------------------- pieces */

const Choice = ({
  value,
  options,
  onChange,
  label,
}: {
  value: string;
  options: { value: string; label: string }[];
  onChange: (v: string) => void;
  label: string;
}) => (
  <DropdownMenu>
    <DropdownMenuTrigger className="cs-choice" aria-label={label}>
      {options.find((o) => o.value === value)?.label}
    </DropdownMenuTrigger>
    <DropdownMenuContent align="start">
      {options.map((o) => (
        <DropdownMenuItem key={o.value} onSelect={() => onChange(o.value)}>
          <span className="flex w-full items-center justify-between gap-6">
            {o.label}
            {o.value === value ? <Check className="size-icon-sm text-pi-brand" /> : null}
          </span>
        </DropdownMenuItem>
      ))}
    </DropdownMenuContent>
  </DropdownMenu>
);

const ListField = ({
  id,
  label,
  hint,
  values,
  onChange,
}: {
  id: string;
  label: string;
  hint: string;
  values: string[];
  onChange: (v: string[]) => void;
}) => {
  const [text, setText] = useState("");
  const add = () => {
    const v = text.trim().toLowerCase();
    if (v && !values.includes(v)) onChange([...values, v]);
    setText("");
  };
  return (
    <div className="cs-listfield">
      <label htmlFor={id}>{label}</label>
      <div className="cs-chips">
        {values.map((v) => (
          <span key={v} className="cs-chip">
            {v}
            <button type="button" aria-label={`Remove ${v}`} onClick={() => onChange(values.filter((x) => x !== v))}>
              <X className="size-icon-xs" />
            </button>
          </span>
        ))}
        <input
          id={id}
          value={text}
          placeholder={values.length ? "Add another" : hint}
          onChange={(e) => setText(e.target.value)}
          onKeyDown={(e) => {
            if (e.key === "Enter" || e.key === ",") {
              e.preventDefault();
              add();
            }
          }}
          onBlur={add}
        />
      </div>
    </div>
  );
};

const Tally = ({ rows }: { rows: { outcome: string }[] }) => (
  <dl className="cs-tally">
    {BUCKETS.map((b) => (
      <div key={b.id}>
        <dt>
          <span className={cn("cs-pip", `cs-pip--${b.id}`)} aria-hidden />
          {b.label}
        </dt>
        <dd className="fig">{rows.filter((r) => bucketOf(r.outcome) === b.id).length}</dd>
      </div>
    ))}
  </dl>
);

/**
 * One document in the scan or the first collection (11 Nov 2026). Both steps
 * draw the same three lines (file and amount, what happens and why, who sent
 * it from where), so the live list reads exactly like the dry run did.
 */
const DocRow = ({
  outcome,
  file,
  amount,
  reason,
  from,
}: {
  outcome: string;
  file: string;
  amount?: number;
  reason: string;
  from?: string;
}) => (
  <li className="cs-row csf-land">
    <span className={cn("cs-pip", `cs-pip--${bucketOf(outcome)}`)} aria-hidden />
    <div className="min-w-0 flex-1">
      <p className="cs-row-file">
        {file}
        {amount ? <span className="fig"> · ₹{amount.toLocaleString("en-IN")}</span> : null}
      </p>
      <p className="cs-row-why">{reason}</p>
      {from ? <p className="cs-row-from">{from}</p> : null}
    </div>
    <span className="cs-row-to">{BUCKETS.find((b) => b.id === bucketOf(outcome))?.label}</span>
  </li>
);
const fromLine = (r: CollectionDryRunRow) =>
  `${r.sender} · ${r.provider === "Forwarding" ? "forwarded" : r.provider}`;

/** The board's empty state, so it holds its height before the first row. */
const Waiting = ({ text }: { text: string }) => (
  <li className="csf-waiting">
    <span className="cs-spinner" aria-hidden />
    {text}
  </li>
);

/** A consent step before a source connects, in the product's own voice. */
const Consent = ({
  channel,
  onAllow,
  onClose,
}: {
  channel: (typeof CHANNELS)[number] | null;
  onAllow: () => void;
  onClose: () => void;
}) => (
  <Dialog open={!!channel} onOpenChange={(o) => !o && onClose()}>
    <DialogContent className="max-w-dialog-sm gap-0 p-0">
      {channel ? (
        <>
          <div className="border-b border-pi-line p-6">
            <DialogTitle className="text-h2 text-pi-ink">Connect {channel.title}</DialogTitle>
            <DialogDescription className="mt-1 text-body text-pi-body">
              FinDesk will use{" "}
              <b className="font-medium text-pi-ink">{channel.account}</b> to
              collect this client's bills.
            </DialogDescription>
          </div>
          <div className="grid gap-4 p-6">
            <div>
              <p className="text-label text-pi-ink">It will be able to</p>
              <ul className="mt-2 grid gap-2">
                {channel.asks.map((a) => (
                  <li key={a} className="flex gap-2 text-small text-pi-body">
                    <Check className="mt-0.5 size-icon-sm flex-none text-pi-success" />
                    {a}
                  </li>
                ))}
              </ul>
            </div>
            <div className="flex gap-2 rounded-sm bg-pi-sunken p-3 text-small text-pi-body">
              <ShieldCheck className="mt-0.5 size-icon-sm flex-none text-pi-ink" />
              It never sends, deletes, moves or replies to anything. You can
              disconnect at any time.
            </div>
          </div>
          <div className="flex justify-end gap-2 border-t border-pi-line px-6 py-4">
            <button type="button" className="wb-btn" onClick={onClose}>
              Cancel
            </button>
            <button type="button" className="wb-btn wb-btn--primary" onClick={onAllow}>
              Allow and connect
            </button>
          </div>
        </>
      ) : null}
    </DialogContent>
  </Dialog>
);

/* ------------------------------------------------------------- flow */

export default function CollectionSetup({
  company,
  onDone,
}: {
  company: string;
  onDone: () => void;
}) {
  useInboxSources();
  const router = useRouter();
  // Turning on saves the draft as the setup, which clears the draft; the
  // live step keeps reading the last one.
  const draft = collectionDraft(company);
  const last = useRef(draft);
  if (draft) last.current = draft;
  const setup = draft ?? last.current;
  const slug = companyOf(company)?.slug ?? company;
  const address = forwardingAddress(slug);
  const existing = collectionAgent(company).configured;

  const [step, setStep] = useState<Step>("connect");
  const [asking, setAsking] = useState<(typeof CHANNELS)[number] | null>(null);
  const [connecting, setConnecting] = useState<Record<string, "connecting" | "listing" | undefined>>({});
  const [copied, setCopied] = useState(false);
  const [error, setError] = useState("");

  // Scan state: the dry run paced so each document lands where it goes.
  const [scanLog, setScanLog] = useState<string[]>([]);
  const [scanned, setScanned] = useState<CollectionDryRunRow[]>([]);
  const [scanDone, setScanDone] = useState(false);
  const scanToken = useRef(0);

  // Live state: the first real collection.
  const [liveLog, setLiveLog] = useState<string[]>([]);
  const [receipts, setReceipts] = useState<SourceReceipt[]>([]);
  const [liveDone, setLiveDone] = useState(false);
  // What the dry run expected, kept when turning on clears the draft: the
  // meter's total and each file's amount and sender for the live rows.
  const expected = useRef<CollectionDryRunRow[]>([]);

  // The forwarding address is on from the start: nothing to connect.
  useEffect(() => {
    const d = collectionDraft(company);
    if (d && !d.channels.some((c) => c.provider === "Forwarding"))
      setDraftChannel(company, {
        provider: "Forwarding",
        status: "connected",
        account: address,
        scope: SOURCE_SCOPES.Forwarding[0],
      });
  }, [company, address]);

  const preview = useMemo(
    () => (draft ? dryRunCollection(company, draft) : []),
    [company, draft]
  );

  if (!setup || (!draft && step !== "live"))
    return (
      <p className="text-small text-pi-body">
        Setup is no longer open. Return to the agent to start again.
      </p>
    );

  const channel = (p: SourceProvider) => setup.channels.find((c) => c.provider === p);
  const connected = setup.channels.filter((c) => c.status === "connected");
  const since = sinceFor(setup.backfill);
  const change = (patch: Partial<Setup>) => {
    if (!draft) return;
    patchCollectionDraft(company, patch, true);
    setError("");
  };

  /** What a label or folder holds: the dry run of that one source. */
  const holds = (p: SourceProvider, scope: string) =>
    dryRunCollection(company, {
      ...setup,
      channels: [{ provider: p, status: "connected", account: "", scope }],
    }).length;

  const connect = async (meta: (typeof CHANNELS)[number]) => {
    setAsking(null);
    setConnecting((c) => ({ ...c, [meta.provider]: "connecting" }));
    await wait(900);
    setConnecting((c) => ({ ...c, [meta.provider]: "listing" }));
    await wait(700);
    setDraftChannel(company, {
      provider: meta.provider,
      status: "connected",
      account: meta.account,
      scope: SOURCE_SCOPES[meta.provider][0],
    });
    setConnecting((c) => ({ ...c, [meta.provider]: undefined }));
  };
  const disconnect = (p: SourceProvider) => {
    const c = channel(p);
    if (c) setDraftChannel(company, { ...c, status: "skipped" });
  };

  const scan = async () => {
    const token = ++scanToken.current;
    setStep("scan");
    setScanDone(false);
    setScanned([]);
    const names = connected.map((c) =>
      c.provider === "Forwarding" ? "your forwarding address" : `${c.provider} (${c.scope})`
    );
    const lines: string[] = [];
    const push = async (line: string, ms = 450) => {
      if (token !== scanToken.current) return;
      lines.push(line);
      setScanLog([...lines]);
      await wait(ms);
    };
    setScanLog([]);
    await push(`Reading ${names.join(", ")}`);
    await push(`Looking at everything received since ${day(since)}`);
    const rows = dryRunCollection(company, setup);
    await push(`${rows.length} document${rows.length === 1 ? "" : "s"} found. Checking each one`, 300);
    const out: CollectionDryRunRow[] = [];
    for (const r of rows) {
      if (token !== scanToken.current) return;
      out.push(r);
      setScanned([...out]);
      await wait(420);
    }
    await push("Done. Nothing has been added yet; this is what collecting would do.", 0);
    setScanDone(true);
  };

  const turnOn = async () => {
    setStep("live");
    setError("");
    setLiveDone(false);
    setReceipts([]);
    expected.current = dryRunCollection(company, setup);
    const lines: string[] = [];
    const say = (line: string) => {
      lines.push(line);
      setLiveLog([...lines]);
    };
    try {
      say("Saving the setup");
      commitCollectionSetup(company, "on");
      await wait(400);
      say("Connected sources are on. Collecting now");
      await collectSources(
        company,
        `setup-${Date.now()}`,
        () => wait(380),
        // Per-document lines are left out: each document already lands on
        // the board, and repeating it here made the log grow without end.
        () => undefined,
        undefined,
        (receipt) => setReceipts((r) => [...r, receipt])
      );
      say(
        setup.schedule === "manual"
          ? "First collection finished. Dex collects again when you ask."
          : "First collection finished. New bills will come in every 15 minutes."
      );
      setLiveDone(true);
    } catch (e) {
      setError(e instanceof Error ? e.message : "Could not turn it on.");
    }
  };

  const copy = async () => {
    try {
      await navigator.clipboard.writeText(address);
      setCopied(true);
      setTimeout(() => setCopied(false), 1600);
    } catch {
      /* the address stays selectable */
    }
  };

  const stepIndex = STEPS.findIndex((s) => s.id === step);
  const unknownSenders = [
    ...new Set(scanned.filter((r) => r.senderRule === "unknown").map((r) => r.sender)),
  ].filter((s) => !setup.allowed.includes(s));

  return (
    <div className="csf">
      {/* Progress */}
      <ol className="csf-steps" aria-label="Setup steps">
        {STEPS.map((s, i) => {
          const state = i < stepIndex ? "done" : i === stepIndex ? "current" : "next";
          const canGo = state === "done" && step !== "live";
          return (
            <li key={s.id} className={cn("csf-step", `is-${state}`)}>
              <button
                type="button"
                disabled={!canGo}
                aria-current={state === "current" ? "step" : undefined}
                onClick={() => canGo && setStep(s.id)}
              >
                <span className="csf-step-node fig" aria-hidden>
                  {state === "done" ? <Check className="size-icon-xs" strokeWidth={2} /> : i + 1}
                </span>
                {s.label}
              </button>
            </li>
          );
        })}
      </ol>

      {/* 1 · Connect */}
      {step === "connect" && (
        <section className="csf-panel">
          <header className="csf-head">
            <h2>Where do this client's bills reach you?</h2>
            <p>Forward or CC bills to the address below; it already works. Connect anything else bills arrive in.</p>
          </header>
          {/* Sources as one list (11 Nov 2026, user: the tiles had "no
              symmetry"; a connected Gmail grew three times taller than the
              empty Drive and WhatsApp tiles beside it). Every source is now
              the same row: icon, name, one line of detail, state and action
              on the right. A connected mailbox or folder opens one extra
              line under its row for where to read from, so the extra
              content adds depth to that row without unbalancing others. */}
          <ul className="cs-sources">
            <li className="cs-src is-on">
              <span className="cs-src-icon" aria-hidden>
                <Inbox className="size-icon-sm" />
              </span>
              <div className="cs-src-main">
                <p className="cs-src-title">Forwarding address</p>
                <p className="cs-src-hint">
                  <code className="cs-address">{address}</code>
                  <button type="button" className="cs-icon-btn" onClick={copy} aria-label="Copy the forwarding address">
                    {copied ? <Check className="size-icon-sm text-pi-success" /> : <Copy className="size-icon-sm" />}
                  </button>
                </p>
              </div>
              <div className="cs-src-side">
                <span className="cs-live">Working now</span>
              </div>
            </li>
            {CHANNELS.map((meta) => {
              const c = channel(meta.provider);
              const on = c?.status === "connected";
              const busy = connecting[meta.provider];
              return (
                <li key={meta.provider} className={cn("cs-src", on && "is-on", busy && "is-busy")}>
                  <span className="cs-src-icon" aria-hidden>
                    <meta.Icon className="size-icon-sm" />
                  </span>
                  <div className="cs-src-main">
                    <p className="cs-src-title">{meta.title}</p>
                    {busy ? (
                      <p className="cs-src-hint cs-working">
                        <span className="cs-spinner" aria-hidden />
                        {busy === "connecting"
                          ? `Connecting to ${meta.account}`
                          : `Finding your ${meta.scopeNoun ?? "messages"}s`}
                      </p>
                    ) : (
                      <p className="cs-src-hint">{on ? c?.account : meta.hint}</p>
                    )}
                  </div>
                  <div className="cs-src-side">
                    {busy ? null : on ? (
                      <>
                        <span className="cs-live">Connected</span>
                        <button type="button" className="lib-btn lib-btn--quiet" onClick={() => disconnect(meta.provider)}>
                          Disconnect
                        </button>
                      </>
                    ) : (
                      <button type="button" className="lib-btn" onClick={() => setAsking(meta)}>
                        Connect
                      </button>
                    )}
                  </div>
                  {on && meta.scopeNoun ? (
                    <div className="cs-src-scope">
                      <span className="cs-src-scope-label">Read from {meta.scopeNoun}</span>
                      <div className="cs-scopes" role="radiogroup" aria-label={`${meta.title} ${meta.scopeNoun}`}>
                        {SOURCE_SCOPES[meta.provider].map((s) => (
                          <button
                            key={s}
                            type="button"
                            role="radio"
                            aria-checked={c?.scope === s}
                            className="cs-scope"
                            onClick={() => c && setDraftChannel(company, { ...c, scope: s })}
                          >
                            {s}
                            <span className="fig">{holds(meta.provider, s)}</span>
                          </button>
                        ))}
                      </div>
                    </div>
                  ) : null}
                </li>
              );
            })}
          </ul>
          <div className="csf-starting">
            Look at bills received since{" "}
            <Choice
              label="Starting from"
              value={setup.backfill}
              onChange={(v) => change({ backfill: v as Setup["backfill"] })}
              options={Object.entries(BACKFILL_LABEL).map(([value, l]) => ({ value, label: l.toLowerCase() }))}
            />{" "}
            <span className="text-pi-faint">({day(since)})</span>
          </div>
        </section>
      )}

      {/* 2 · Scan */}
      {step === "scan" && (
        <section className="csf-panel">
          <header className="csf-head">
            <h2>{scanDone ? "Here's what Dex found" : "Dex is reading your sources"}</h2>
            <p>
              A dry run over the documents since {day(since)}. Nothing is added to Inbox yet.
            </p>
          </header>
          <div className="csf-scan">
            <div className="csf-log" aria-live="polite">
              {scanLog.map((l, i) => (
                <p key={i}>
                  <Check className="size-icon-xs text-pi-success" />
                  {l}
                </p>
              ))}
              {!scanDone && (
                <p className="text-pi-faint">
                  <span className="cs-spinner" aria-hidden />
                  Working
                </p>
              )}
              <div className="csf-meter-wrap">
                <div className="csf-meter" aria-hidden>
                  <span style={{ width: `${preview.length ? (scanned.length / preview.length) * 100 : 0}%` }} />
                </div>
                <p className="csf-meter-label fig">
                  {scanned.length} of {preview.length} checked
                </p>
              </div>
            </div>
            <div className="csf-board">
              <Tally rows={scanned} />
              <ul className="cs-rows">
                {scanned.length ? (
                  scanned
                    .slice()
                    .reverse()
                    .map((r, i) => (
                      <DocRow
                        key={`${r.key}-${i}`}
                        outcome={r.outcome}
                        file={r.file}
                        amount={r.amount}
                        reason={r.reason}
                        from={fromLine(r)}
                      />
                    ))
                ) : (
                  <Waiting text="Documents appear here as Dex checks them" />
                )}
              </ul>
            </div>
          </div>
        </section>
      )}

      {/* 3 · Rules */}
      {step === "rules" && (
        <section className="csf-panel">
          <header className="csf-head">
            <h2>How should Dex handle what comes in?</h2>
            <p>Change anything; the count below follows. These rules apply to every new document.</p>
          </header>
          <p className="cs-sentence">
            Collect{" "}
            <Choice
              label="Documents"
              value={setup.files}
              onChange={(v) => change({ files: v as Setup["files"] })}
              options={[
                { value: "bills", label: "supplier bills only" },
                { value: "all", label: "bills, and hold anything else for me" },
              ]}
            />{" "}
            from{" "}
            <Choice
              label="Senders"
              value={setup.senders}
              onChange={(v) => change({ senders: v as Setup["senders"] })}
              options={[
                { value: "known", label: "suppliers in my masters and staff" },
                { value: "anyone", label: "anyone who sends one" },
              ]}
            />
            , check{" "}
            <Choice
              label="Check"
              value={setup.schedule}
              onChange={(v) => change({ schedule: v as Setup["schedule"] })}
              options={[
                { value: "15m", label: "every 15 minutes" },
                { value: "manual", label: "only when I ask" },
              ]}
            />{" "}
            and tell me{" "}
            <Choice
              label="Notify"
              value={setup.notify}
              onChange={(v) => change({ notify: v as Setup["notify"] })}
              options={[
                { value: "daily", label: "once a day" },
                { value: "each", label: "as each bill arrives" },
                { value: "off", label: "only in Inbox" },
              ]}
            />
            .
          </p>
          {unknownSenders.length ? (
            <div className="csf-suggest">
              <p className="text-label text-pi-ink">From the scan</p>
              {unknownSenders.map((s) => (
                <div key={s} className="csf-suggest-row">
                  <span className="min-w-0 flex-1 text-small text-pi-body">
                    <b className="font-medium text-pi-ink">{s}</b> isn't in your masters, so its bills were held.
                  </span>
                  <button
                    type="button"
                    className="cs-link"
                    onClick={() => change({ allowed: [...setup.allowed, s] })}
                  >
                    Always collect from them
                  </button>
                </div>
              ))}
            </div>
          ) : null}
          <div className="cs-lists">
            <ListField id="cs-allow" label="Always collect from" hint="An email or domain, e.g. movewell.in" values={setup.allowed} onChange={(allowed) => change({ allowed })} />
            <ListField id="cs-block" label="Never collect from" hint="e.g. newsletters@shopwise.in" values={setup.blocked} onChange={(blocked) => change({ blocked })} />
          </div>
          <div className="cs-note">
            <label htmlFor="cs-note">Anything else Dex should know?</label>
            <textarea
              id="cs-note"
              rows={3}
              value={setup.note ?? ""}
              placeholder="e.g. Sharma Transport sends bills as photos on WhatsApp; they are freight. Ignore payment advices."
              onChange={(e) => change({ note: e.target.value })}
            />
          </div>
          <div className="csf-rules-tally">
            <p className="text-label text-pi-ink">With these rules</p>
            <Tally rows={preview} />
          </div>
        </section>
      )}

      {/* 4 · Turn on (live) */}
      {step === "live" && (
        <section className="csf-panel">
          <header className="csf-head">
            <h2>{liveDone ? "Document collection is on" : "Turning on and collecting"}</h2>
            <p>
              {liveDone
                ? `${receipts.filter((r) => r.outcome === "prepared").length} bills are in Inbox as drafts, waiting for your review.`
                : "Saving the setup and running the first collection."}
            </p>
          </header>
          <div className="csf-scan">
            <div className="csf-log" aria-live="polite">
              {liveLog.map((l, i) => (
                <p key={i}>
                  <Check className="size-icon-xs text-pi-success" />
                  {l}
                </p>
              ))}
              {!liveDone && !error && (
                <p className="text-pi-faint">
                  <span className="cs-spinner" aria-hidden />
                  Working
                </p>
              )}
              {error ? <p className="text-pi-danger">{error}</p> : null}
              <div className="csf-meter-wrap">
                <div className="csf-meter" aria-hidden>
                  <span
                    style={{
                      width: `${expected.current.length ? Math.min(1, receipts.length / expected.current.length) * 100 : 0}%`,
                    }}
                  />
                </div>
                <p className="csf-meter-label fig">
                  {liveDone
                    ? `${receipts.length} documents collected`
                    : `${Math.min(receipts.length, expected.current.length)} of ${expected.current.length} collected`}
                </p>
              </div>
            </div>
            <div className="csf-board">
              <Tally rows={receipts} />
              <ul className="cs-rows">
                {receipts.length ? (
                  receipts
                    .slice()
                    .reverse()
                    .map((r, i) => {
                      const row = expected.current.find((x) => r.location.includes(x.file));
                      const file =
                        row?.file ?? r.location.split(/[/·]/).pop()?.replace(/^attachment\s+/i, "").trim() ?? r.location;
                      return (
                        <DocRow
                          key={`${r.candidateKey}-${i}`}
                          outcome={r.outcome}
                          file={file}
                          amount={row?.amount}
                          reason={r.reason}
                          from={row ? fromLine(row) : undefined}
                        />
                      );
                    })
                ) : (
                  <Waiting text="Collected documents appear here" />
                )}
              </ul>
            </div>
          </div>
        </section>
      )}

      <Consent channel={asking} onClose={() => setAsking(null)} onAllow={() => asking && void connect(asking)} />

      <footer className="cs-foot">
        <p className="mr-auto text-caption text-pi-body">
          {step === "live"
            ? "Nothing is approved, posted or replied to without you."
            : "Nothing is collected until you turn it on in the last step."}
        </p>
        {step !== "live" ? (
          <button
            type="button"
            className="wb-btn"
            onClick={() => {
              scanToken.current++;
              discardCollectionDraft(company);
              onDone();
            }}
          >
            Cancel
          </button>
        ) : null}
        {step === "connect" && (
          <button type="button" className="wb-btn wb-btn--primary" disabled={!connected.length || Object.values(connecting).some(Boolean)} onClick={() => void scan()}>
            Scan for bills
          </button>
        )}
        {step === "scan" && (
          <>
            <button
              type="button"
              className="wb-btn"
              onClick={() => {
                scanToken.current++; // stop the paced scan; it restarts on the next Scan
                setStep("connect");
              }}
            >
              Back
            </button>
            <button type="button" className="wb-btn wb-btn--primary" disabled={!scanDone} onClick={() => setStep("rules")}>
              Review rules
            </button>
          </>
        )}
        {step === "rules" && (
          <>
            <button type="button" className="wb-btn" onClick={() => setStep("scan")}>
              Back
            </button>
            <button type="button" className="wb-btn wb-btn--primary" onClick={() => void turnOn()}>
              {existing ? "Save and collect now" : "Turn on and collect now"}
            </button>
          </>
        )}
        {step === "live" && (
          <>
            <button type="button" className="wb-btn" disabled={!liveDone} onClick={() => void router.push("/inbox")}>
              Open Inbox
            </button>
            <button type="button" className="wb-btn wb-btn--primary" disabled={!liveDone && !error} onClick={onDone}>
              Done
            </button>
          </>
        )}
      </footer>
    </div>
  );
}
