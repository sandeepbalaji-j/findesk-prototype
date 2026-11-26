import React, { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { ArrowRight } from "@/components/icons";
import {
  ACCOUNTING_AGENTS,
  type AccountingAgent,
} from "@/config/pages/neo/agent-catalogue";
import { useCollectionAgent } from "@/hooks/pages/agents/use-collection-agent";
import { useStore, companyOf } from "@/components/inbox/v2/store";
import { agentNow } from "@/utils/pages/neo/now";
import { DeskCard, Seal } from "@/components/neo/page/desk-card";
import { AGENT_COPY } from "@/config/pages/neo/desk-copy";

/** Document collection, described in the catalogue's own shape. */
const COLLECTION: AccountingAgent = {
  id: "document-collection",
  name: "Document collection",
  description:
    "Collects supplier documents from email, Drive and WhatsApp, holds duplicates and unreadable files, and brings the rest into Inbox.",
  trigger: "A document arrives on a connected channel.",
  outcome: "Bills in Inbox, read and waiting for your review.",
  sources: ["Your forwarding address", "A Gmail label", "A Drive folder", "Your WhatsApp Business number"],
  steps: [
    "Skip non-bills and senders you excluded.",
    "Hold duplicates and unreadable files for you.",
    "Read the rest and file them in Inbox.",
  ],
  stops: "Pauses when a channel disconnects or you turn it off.",
  permissions: "Reads the channels you connect. Never approves, posts or replies.",
  readiness:
    "Collection runs on demand in this prototype; the sample channels hold demo documents.",
};

/** Engraving hue of each agent's seal, by group. */
const GROUP_HUE: Record<string, string> = {
  Intake: "var(--viz-1)",
  "Money owed": "var(--viz-2)",
  Close: "var(--viz-3)",
};

const GROUPS: { title: string; ids: string[] }[] = [
  { title: "Intake", ids: ["document-collection", "missing-documents"] },
  { title: "Money owed", ids: ["receivables-follow-up", "supplier-statements"] },
  { title: "Close", ids: ["reconciliation-exceptions", "month-end-close"] },
];

/**
 * Agents (rebuilt 9 Nov 2026). Purpose: decide which ongoing jobs to switch
 * on, see what each would handle today, and what it may and may not do. The
 * same workbench as Skills: grouped index with status and a live line, and a
 * detail that draws the agent's pipeline from trigger to your approval.
 */
export default function AgentCatalogue({ company }: { company: string }) {
  const c = useCollectionAgent(company);
  const state = useStore();
  const [planned, setPlanned] = useState<string[]>([]);
  useEffect(() => {
    try {
      setPlanned(
        ACCOUNTING_AGENTS.filter((a) =>
          localStorage.getItem(`aia.agent-plan.v1.${company}.${a.id}`)
        ).map((a) => a.id)
      );
    } catch {
      /* storage blocked: every plan reads as not set up */
    }
  }, [company]);

  const all = [COLLECTION, ...ACCOUNTING_AGENTS];
  const isOn = (id: string) =>
    id === "document-collection" ? c.agent.configured : planned.includes(id);
  const now = useMemo(
    () => agentNow(company, { configured: c.agent.configured, status: c.status }),
    [company, c.agent.configured, c.status, state.items] // eslint-disable-line react-hooks/exhaustive-deps
  );
  const companyName = companyOf(company)?.name ?? "this company";
  const onCount = all.filter((a) => isOn(a.id)).length;


  return (
    <div className="neo-skills-scroll min-h-0 flex-1 overflow-y-auto">
      <div className="lib-page sk-page">
        {/* Desk cards (26 Nov 2026): each agent carries its engraved seal. */}
        <header className="sk-head sk-head--ruled">
          <div className="min-w-0">
            <h1 className="sk-title">Agents</h1>
            <p className="sk-lede">
              Dex keeps working on these between chats. Each one asks before it sends, posts or approves anything.
            </p>
          </div>
          <p className="sk-sum">
            <b className="fig">{onCount}</b> of {all.length} on at {companyName}
          </p>
        </header>
        <ul className="dk-grid">
          {all
            .map((a, order) => ({ a, order }))
            // Work first: agents with something to handle lead.
            .sort((x, y) => Number(!now[x.a.id]) - Number(!now[y.a.id]) || x.order - y.order)
            .map(({ a }, i) => {
              const on = isOn(a.id);
              const live = now[a.id];
              const copy = AGENT_COPY[a.id];
              const href = `/inbox?module=NEO&page=agents&agent=${a.id}${on ? "" : "&setup=1"}`;
              return (
                <DeskCard
                  key={a.id}
                  index={i}
                  overline={copy?.group ?? "Agent"}
                  tone={on ? "on" : live ? live.tone : "quiet"}
                  title={a.name}
                  openHref={`/inbox?module=NEO&page=agents&agent=${a.id}`}
                  openLabel={`${a.name}: details`}
                  line={copy?.line ?? a.description}
                  status={
                    live ? (
                      <>
                        <span className="dk-status-label">{on ? "Today" : "Would handle today"}</span>
                        {live.figure ? <b className="fig">{live.figure}</b> : null} {live.text}
                      </>
                    ) : (
                      <span className="dk-status-quiet">Nothing for it at {companyName} today</span>
                    )
                  }
                  meta={[on ? "On shift" : "Off"]}
                  action={
                    <Link href={href} className="dk-act">
                      {on ? "Manage" : "Put on shift"}
                      <ArrowRight aria-hidden className="size-icon-sm" />
                    </Link>
                  }
                  badge={
                    <Seal
                      id={a.id}
                      hue={GROUP_HUE[copy?.group ?? "Intake"] ?? "var(--viz-1)"}
                      on={on}
                      figure={live?.figure ?? ""}
                      unit={copy?.unit ?? "today"}
                      ring={copy?.ring ?? ["Works between chats", "Asks before it acts"]}
                    />
                  }
                />
              );
            })}
        </ul>
      </div>
    </div>
  );
}
