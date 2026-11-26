import React, { useEffect, useRef } from "react";
import { companyOf } from "@/components/inbox/v2/store";
import { todayFor } from "@/config/pages/neo/suggestions";
import { BRIEF_DEADLINE, COMPLIANCE_CALENDAR } from "@/config/pages/neo/mock-firm";
import { DEMO_TODAY } from "@/utils/pages/inbox/ai-calculations";
import { ArrowRight } from "@/components/icons";
import { useNeo } from "@/hooks/pages/neo/use-neo";
import { useComposer } from "@/hooks/pages/neo/use-composer";
import Shortcuts from "@/components/neo/common/shortcuts";
import Canvas from "@/components/neo/common/canvas";
import Composer from "@/components/neo/common/composer";
import ContextChip from "@/components/neo/common/context-chip";
import DropZone from "@/components/neo/common/drop-zone";
import Thread, { useLiveMessage } from "@/components/neo/common/thread";
import { NeoMenuButton } from "./index";



/** Whole days from the demo's today to an ISO date. */
const daysTo = (iso: string) =>
  Math.max(
    0,
    Math.round(
      (+new Date(`${iso}T00:00:00+05:30`) - +DEMO_TODAY) / 86400000
    )
  );
/** "₹7.6L of Q2 ITC at risk" → ["₹7.6L", "of Q2 ITC at risk"]. */
const splitFigure = (text: string): [string, string] => {
  const hit = text.match(/^(₹[\d.,]+\s?(?:Cr|L|K)?|\d[\d,]*)\s+(.*)$/);
  return hit ? [hit[1], hit[2]] : ["", text];
};

/** Dex's home is the morning brief; a conversation takes the page over. */
const NeoChat = ({ company }: { company: string }) => {
  const neo = useNeo();
  const box = useComposer(neo);
  const live = useLiveMessage(neo);
  const input = useRef<HTMLTextAreaElement>(null);
  const empty = !neo.messages.length;
  // The brief's own summary row would repeat the header count.
  const today = todayFor(company).filter((t) => t.id !== "brief");
  const name = companyOf(company)?.name ?? "this company";
  const dueOn = new Date(`${BRIEF_DEADLINE.due}T00:00:00+05:30`).toLocaleDateString("en-IN", {
    day: "numeric",
    month: "short",
  });
  const dateLine = DEMO_TODAY.toLocaleDateString("en-IN", {
    weekday: "long",
    day: "numeric",
    month: "long",
    year: "numeric",
  });

  useEffect(() => {
    input.current?.focus();
  }, [neo.chatId]);

  // Digits answer the open question, Esc stops a run — as in the panel.
  const onKeyDown = (e: React.KeyboardEvent) => {
    if (e.nativeEvent.isComposing || e.defaultPrevented) return;
    const typing = (e.target as HTMLElement).closest(
      "input, textarea, select, [contenteditable=true]"
    );
    if (e.key === "Escape" && neo.busy) {
      e.preventDefault();
      neo.stop();
      return;
    }
    if (
      live?.ask &&
      !live.ask.input &&
      !typing &&
      !box.draft &&
      /^[1-9]$/.test(e.key)
    ) {
      const option = live.ask.options[Number(e.key) - 1];
      if (option) {
        e.preventDefault();
        neo.answer(live.id, option.id);
      }
    }
  };

  // Expanded from the panel: what the panel was looking at comes along.
  const ctx = neo.runContext || neo.context;
  const carried = !!(ctx.itemId || ctx.selectedIds.length);

  const composer = (
    <Composer
      ref={input}
      variant="page"
      value={box.draft}
      busy={!!neo.busy}
      attachments={box.attachments}
      onChange={box.setDraft}
      onSend={() => box.send()}
      onStop={neo.stop}
      onAttachFiles={box.attachFiles}
      onAttachSample={box.attachSample}
      onRemoveAttachment={box.removeAttachment}
      context={
        carried ? (
          <ContextChip
            variant="pill"
            context={ctx}
            onClear={neo.detach}
            locked={!!neo.runContext}
          />
        ) : undefined
      }
    />
  );

  return (
    <section
      aria-label="Dex chat"
      onKeyDown={onKeyDown}
      className="relative flex min-h-0 flex-1"
    >
      <DropZone
        onFiles={box.attachFiles}
        disabled={!!neo.busy}
        className="flex min-h-0 min-w-0 flex-1 flex-col"
      >
        {/* The title lives in the top bar's trail; below 1024px this row
            only carries the button that opens Dex's column. */}
        <header className="relative flex h-12 flex-none items-center gap-1 px-2 lg:hidden">
          <NeoMenuButton />
        </header>

        {empty ? (
          <div className="nh-scroll relative min-h-0 flex-1 overflow-y-auto">
            <div className="nh">
              {/* Dex home, simplified (11 Nov 2026, user: "very bloated").
                  One narrow column, the width of the chat: a date and a
                  headline with one sentence, the prompt box, what needs you
                  as one three-up strip of figures, and the next deadlines
                  on one quiet line. Dropped: the overnight line, tone
                  kickers, per-card detail and links (the whole cell asks
                  Dex). Company knowledge was removed from the prototype (12 Nov 2026). */}
              <p className="nh-over">{dateLine}</p>
              <h1 className="nh-head">Today at {name}</h1>
              <p className="nh-sub">
                {today.length ? (
                  <>
                    <b>
                      {today.length} thing{today.length === 1 ? "" : "s"} need
                      {today.length === 1 ? "s" : ""} you
                    </b>{" "}
                    before {BRIEF_DEADLINE.label} on {dueOn}.
                  </>
                ) : (
                  "Nothing needs you today. Ask for anything in the books, or hand Dex a batch of bills."
                )}
              </p>

              <div className="nh-composer">{composer}</div>
              <div className="nh-starters" aria-label="Start a task">
                {[
                  "Show my pending approvals",
                  "Who owes us money?",
                  "Enter a batch of bills",
                ].map((prompt) => (
                  <button
                    type="button"
                    key={prompt}
                    onClick={() => {
                      box.setDraft(prompt);
                      input.current?.focus();
                    }}
                  >
                    {prompt}
                  </button>
                ))}
              </div>

              {today.length ? (
                <section aria-labelledby="nh-needs" className="nh-block">
                  <h2 id="nh-needs" className="nh-label">Needs you</h2>
                  <ul className="nh-strip">
                    {today.slice(0, 3).map((t) => {
                      const [figure, rest] = splitFigure(t.text);
                      const tone =
                        t.tone === "negative" ? "Act now" : t.tone === "notice" ? "Worth a look" : "When you can";
                      return (
                        <li key={t.id}>
                          <button
                            type="button"
                            className="nh-cell"
                            onClick={() => box.send(t.prompt)}
                            title={t.detail}
                          >
                            <span className="nh-cell-figure">
                              {figure || "·"}
                              <span
                                aria-hidden
                                className={
                                  t.tone === "negative"
                                    ? "neo-dot neo-dot--danger"
                                    : t.tone === "notice"
                                      ? "neo-dot neo-dot--warning"
                                      : "neo-dot"
                                }
                              />
                              <span className="sr-only">{tone}</span>
                            </span>
                            <span className="nh-cell-text">{rest}</span>
                            <ArrowRight aria-hidden className="nh-cell-ask size-4" />
                            <span className="sr-only">Ask Dex</span>
                          </button>
                        </li>
                      );
                    })}
                  </ul>
                </section>
              ) : null}

              <section aria-labelledby="nh-due" className="nh-block">
                <h2 id="nh-due" className="nh-label">Due next</h2>
                <ol className="nh-due">
                  {COMPLIANCE_CALENDAR.slice(0, 4).map((d) => {
                    const days = daysTo(d.due);
                    const date = new Date(`${d.due}T00:00:00+05:30`);
                    return (
                      <li key={d.id} className={days <= 7 ? "is-soon" : undefined}>
                        <span className="nh-due-date fig">
                          {date.getDate()}{" "}
                          {date.toLocaleDateString("en-IN", { month: "short" })}
                        </span>
                        <span className="nh-due-name">{d.label}</span>
                        <span className="nh-due-meta fig">in {days} days</span>
                      </li>
                    );
                  })}
                </ol>
              </section>
            </div>
          </div>
        ) : (
          <>
            <Thread
              variant="page"
              onPrompt={(t) => box.send(t)}
              onOpenScope={(id) =>
                neo.goTo({ label: "", itemId: id, target: "open" })
              }
            />
            <div className="flex-none px-4 pb-3 pt-1 sm:px-6 sm:pb-4">
              <div className="mx-auto max-w-[760px]">
                {composer}
              </div>
            </div>
          </>
        )}
      </DropZone>
      <Canvas variant="page" />
      <Shortcuts />
    </section>
  );
};

export default NeoChat;
