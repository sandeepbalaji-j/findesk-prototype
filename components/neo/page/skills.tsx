import React, { useMemo, useState } from "react";
import { useStartChat } from "@/hooks/pages/neo/use-start-chat";
import { useStore, companyOf } from "@/components/inbox/v2/store";
import { SKILLS, type NeoSkill } from "@/config/pages/neo/skills";
import { skillNow } from "@/utils/pages/neo/now";
import { FileText, ShieldCheck, X } from "@/components/icons";
import { Sheet, SheetClose, SheetContent, SheetTitle } from "@/components/ui/sheet";
import { FAMILY, SKILL_FAMILY, SkillVignette, type SkillFamily } from "./skill-vignettes";
import { cn } from "@/lib/utils";
import SkillCard from "./skill-card";
import { SKILL_COPY } from "@/config/pages/neo/desk-copy";

/**
 * Skills as cards (9 Nov 2026; the workbench layout was rejected). A plain
 * card grid: name and family, what the skill does, a live line from this
 * company's books when there is work for it, and two actions. The full
 * procedure opens in a side sheet. Styles: "Library cards" in
 * styles/neo-workspace.css.
 */
export default function NeoSkills({ company }: { company: string }) {
  const startChat = useStartChat();
  const state = useStore();
  const now = useMemo(() => skillNow(company), [company, state.items]); // eslint-disable-line react-hooks/exhaustive-deps
  const companyName = companyOf(company)?.name ?? "this company";
  const [family, setFamily] = useState<SkillFamily | "all">("all");
  const [open, setOpen] = useState<NeoSkill | null>(null);
  const order = Object.keys(FAMILY);
  const shown = SKILLS.filter((s) => family === "all" || SKILL_FAMILY[s.id] === family).sort(
    (a, b) => order.indexOf(SKILL_FAMILY[a.id] ?? "enter") - order.indexOf(SKILL_FAMILY[b.id] ?? "enter")
  );
  const waiting = SKILLS.filter((s) => !s.availability?.(company) && now[s.id]).length;
  const run = (s: NeoSkill) => void startChat(s.requestExample, { skillId: s.id });
  const rank = (s: NeoSkill) => (s.availability?.(company) ? 2 : now[s.id] ? 0 : 1);

  return (
    <div className="neo-skills-scroll min-h-0 flex-1 overflow-y-auto">
      <div className="lib-page sk-page">
        {/* Skills page, skill cards (26 Nov 2026): procedures, not workers.
            Each card leads with its command and shows the procedure as a
            step track ending in "You approve" (skill-card.tsx). Agents keep
            the hanging credential. Copy in config/pages/neo/desk-copy.ts. */}
        <header className="sk-head">
          <div className="min-w-0">
            <h1 className="sk-title">Skills</h1>
            <p className="sk-lede">
              Procedures Dex follows step by step. Run one here, or type its command in chat.
            </p>
          </div>
          <p className="sk-sum">
            <b className="fig">{waiting}</b> of {SKILLS.length} have work waiting at {companyName}
          </p>
        </header>
        <div className="sk-tabs" role="tablist" aria-label="Skill families">
          {(["all", "enter", "reconcile", "chase", "analyse"] as const).map((f) => (
            <button
              key={f}
              type="button"
              role="tab"
              aria-selected={family === f}
              onClick={() => setFamily(f)}
            >
              {f === "all" ? "All skills" : FAMILY[f].label}
              <span className="fig">
                {f === "all" ? SKILLS.length : SKILLS.filter((s) => SKILL_FAMILY[s.id] === f).length}
              </span>
            </button>
          ))}
        </div>
        <ul className="sc-grid">
          {shown
            .slice()
            // Work first: skills with something waiting lead, the ones that
            // can't run here go last; family order within.
            .sort((a, b) => rank(a) - rank(b))
            .map((s, i) => {
              const blocked = s.availability?.(company);
              const live = blocked ? null : now[s.id];
              const copy = SKILL_COPY[s.id];
              return (
                <SkillCard
                  key={s.id}
                  index={i}
                  slash={s.slash}
                  family={FAMILY[SKILL_FAMILY[s.id] ?? "enter"].label}
                  title={s.name}
                  onOpen={() => setOpen(s)}
                  line={copy?.line ?? s.does}
                  steps={copy?.steps ?? s.procedure.slice(0, 3)}
                  tone={blocked ? "quiet" : live ? live.tone : "quiet"}
                  status={
                    blocked ? (
                      blocked.split(" · ")[0]
                    ) : live ? (
                      <>
                        {live.figure ? (
                          <b className={cn("fig", live.tone === "negative" && "is-negative")}>{live.figure}</b>
                        ) : null}{" "}
                        {live.text}
                      </>
                    ) : (
                      "Nothing waiting"
                    )
                  }
                  action={live ? "Run on these" : "Run"}
                  onRun={() => run(s)}
                  blocked={blocked}
                />
              );
            })}
        </ul>
      </div>

      <Sheet open={!!open} onOpenChange={(o) => !o && setOpen(null)}>
        <SheetContent side="right" className="flex h-[100dvh] w-full flex-col gap-0 overflow-hidden bg-background p-0 sm:max-w-dialog-md">
          {open && (
            <>
              {/* Drawer (reworked 9 Nov 2026): a header band, the figure from
                  the books as a stat card, a stepper that says who does each
                  step, the output framed like a document, and the two things
                  you supply and sign off side by side. */}
              <div className="dr-head">
                <div className="flex items-start justify-between gap-4">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="dr-tag">{FAMILY[SKILL_FAMILY[open.id] ?? "enter"].label}</span>
                    <span className="dr-meta">Works in {open.workspace.label}</span>
                  </div>
                  <SheetClose aria-label="Close" className="lib-icon-btn -mr-2 -mt-1">
                    <X className="size-icon-sm" />
                  </SheetClose>
                </div>
                <SheetTitle className="dr-title">{open.name}</SheetTitle>
                <p className="dr-lede">{open.does}</p>
                <p className="dr-slash">
                  Type <code>/{open.slash}</code> in Dex, or send the example below.
                </p>
              </div>
              <div className="dr-body">
                {(() => {
                  const blocked = open.availability?.(company);
                  const live = blocked ? null : now[open.id];
                  return (
                    <div className={cn("dr-stat", !live && "is-quiet")}>
                      <span className="dr-stat-label">At {companyName} now</span>
                      {live ? (
                        <span className="dr-stat-row">
                          {live.figure ? (
                            <span className={cn("dr-stat-figure fig", live.tone === "negative" && "text-pi-danger")}>
                              {live.figure}
                            </span>
                          ) : null}
                          <span className="dr-stat-text">{live.text}</span>
                        </span>
                      ) : (
                        <span className="dr-stat-text">{blocked ?? "Nothing waiting for this skill right now."}</span>
                      )}
                    </div>
                  );
                })()}

                <section>
                  <h3 className="dr-h">How it works</h3>
                  <ol className="dr-steps">
                    {open.procedure.map((step, i) => {
                      const you = /\byou\b|your/i.test(step) && /^(ask|confirm|review|you)/i.test(step);
                      return (
                        <li key={step} className="dr-step">
                          <span className="dr-node fig" aria-hidden>
                            {i + 1}
                          </span>
                          <span className="min-w-0 flex-1">{step}</span>
                          <span className={cn("dr-who", you && "is-you")}>{you ? "You" : "Dex"}</span>
                        </li>
                      );
                    })}
                  </ol>
                </section>

                <section>
                  <h3 className="dr-h">What you get</h3>
                  <div className="dr-sheet">
                    <div className="dr-paper">
                      <SkillVignette id={open.id} />
                    </div>
                  </div>
                  <p className="dr-caption">{open.output}</p>
                </section>

                <div className="dr-pair">
                  <section className="dr-card">
                    <h3 className="dr-h">
                      <FileText className="size-icon-sm text-pi-body" />
                      Dex needs
                    </h3>
                    <ul>
                      {open.inputs.map((x) => (
                        <li key={x}>{x}</li>
                      ))}
                    </ul>
                  </section>
                  <section className="dr-card">
                    <h3 className="dr-h">
                      <ShieldCheck className="size-icon-sm text-pi-body" />
                      You sign off
                    </h3>
                    <p>{open.approval}</p>
                  </section>
                </div>

                <section>
                  <h3 className="dr-h">Try asking</h3>
                  <button
                    type="button"
                    className="dr-ask"
                    disabled={!!open.availability?.(company)}
                    onClick={() => run(open)}
                  >
                    <span>{open.requestExample}</span>
                    <span className="dr-ask-send">Send</span>
                  </button>
                </section>
              </div>
              <div className="dr-foot">
                <SheetClose className="lib-btn">Close</SheetClose>
                <button
                  type="button"
                  className="lib-btn lib-btn--primary"
                  disabled={!!open.availability?.(company)}
                  onClick={() => run(open)}
                >
                  Run in Dex
                </button>
              </div>
            </>
          )}
        </SheetContent>
      </Sheet>
    </div>
  );
}
