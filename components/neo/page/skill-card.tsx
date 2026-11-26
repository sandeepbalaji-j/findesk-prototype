import React from "react";
import { ArrowRight, Check } from "@/components/icons";
import { cn } from "@/lib/utils";

/**
 * Skill cards (26 Nov 2026). User: Skills looked like "a replica of the
 * agents" and asked for a vastly different concept.
 *
 * Agents are standing workers, so they carry a hanging Dex credential.
 * Skills are procedures you run on demand, so a skill card is the procedure:
 * it leads with its command, and the body is a step track (Dex's three steps,
 * then a hollow "You approve" node, because nothing a skill makes posts
 * without you). Hovering previews a run: a progress line sweeps the track and
 * the steps tick on in turn. Compact, three to a row, no object column.
 * Styles: "Skill cards" (`sc-*`) in styles/neo-workspace.css.
 */
type Props = {
  index: number;
  slash: string;
  family: string;
  title: string;
  onOpen: () => void;
  line: string;
  steps: readonly string[];
  status: React.ReactNode;
  tone: "neutral" | "notice" | "negative" | "quiet";
  action: string;
  onRun: () => void;
  blocked?: string;
};

export default function SkillCard({
  index,
  slash,
  family,
  title,
  onOpen,
  line,
  steps,
  status,
  tone,
  action,
  onRun,
  blocked,
}: Props) {
  const track = [...steps, "You approve"];
  return (
    <li
      className={cn("sc", blocked && "is-blocked")}
      style={{ "--sc-i": Math.min(index, 6) } as React.CSSProperties}
    >
      <article className="sc-card">
        <div className="sc-head">
          <code className="sc-cmd">/{slash}</code>
          <span className="sc-fam">{family}</span>
        </div>
        <h3>
          <button type="button" className="sc-title" onClick={onOpen} aria-label={`${title}: how it works`}>
            {title}
          </button>
        </h3>
        <p className="sc-line">{line}</p>
        <ol className="sc-track" aria-label="Steps">
          {track.map((s, n) => {
            const you = n === track.length - 1;
            return (
              <li
                key={s}
                className={cn("sc-step", you && "is-you")}
                style={{ "--sc-s": n } as React.CSSProperties}
              >
                <span className="sc-node" aria-hidden>
                  {you ? <Check className="size-3" /> : n + 1}
                </span>
                <span className="sc-label">{s}</span>
              </li>
            );
          })}
        </ol>
        <div className="sc-foot">
          <p className="sc-status">
            <span className={cn("sc-dot", `is-${tone}`)} aria-hidden />
            <span className="sc-status-text">{status}</span>
          </p>
          <button type="button" className="sc-run" disabled={!!blocked} title={blocked} onClick={onRun}>
            {action}
            <ArrowRight aria-hidden className="size-icon-sm" />
          </button>
        </div>
      </article>
    </li>
  );
}
