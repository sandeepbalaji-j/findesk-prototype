import React from "react";
import { Check } from "@/components/icons";
import { cn } from "@/lib/utils";
import type { NowLine } from "@/utils/pages/neo/now";

/**
 * The Skills and Agents workbench (9 Nov 2026). Both pages answer "pick one
 * and understand it", so they are a master–detail: a grouped index on the
 * left with a live line from this company's books per row, and the selected
 * item's detail on the right. Graphics carry information (the procedure
 * stepper, the pipeline, the output preview); ink plus one brand accent.
 * Styles: "Workbench" at the end of styles/neo-workspace.css.
 */
export const Workbench = ({
  index,
  detail,
  label,
}: {
  index: React.ReactNode;
  detail: React.ReactNode;
  label: string;
}) => (
  <div className="wb">
    <nav className="wb-index" aria-label={label}>
      {index}
    </nav>
    <article className="wb-detail" aria-live="polite">
      {detail}
    </article>
  </div>
);

export const IndexGroup = ({
  title,
  count,
  children,
}: {
  title: string;
  count?: number;
  children: React.ReactNode;
}) => (
  <section className="wb-group">
    <h2>
      {title}
      {count !== undefined ? <span className="fig">{count}</span> : null}
    </h2>
    <ul>{children}</ul>
  </section>
);

export const IndexItem = ({
  name,
  meta,
  now,
  status,
  selected,
  onSelect,
}: {
  name: string;
  meta: string;
  now: NowLine;
  status?: React.ReactNode;
  selected: boolean;
  onSelect: () => void;
}) => (
  <li>
    <button
      type="button"
      aria-current={selected ? "true" : undefined}
      onClick={onSelect}
      className={cn("wb-item", selected && "is-selected")}
    >
      <span className="wb-item-main">
        <span className="wb-item-name">{name}</span>
        <span className="wb-item-meta">
          {now ? (
            <>
              {now.figure ? <b className="fig">{now.figure}</b> : null} {now.text}
            </>
          ) : (
            meta
          )}
        </span>
      </span>
      {status ?? (now ? <span className={cn("wb-pip", `wb-pip--${now.tone}`)} aria-hidden /> : null)}
    </button>
  </li>
);

export const DetailHeader = ({
  eyebrow,
  title,
  lede,
  actions,
}: {
  eyebrow: string;
  title: string;
  lede: string;
  actions: React.ReactNode;
}) => (
  <header className="wb-head">
    <div className="min-w-0">
      <p className="wb-head-meta">{eyebrow}</p>
      <h1>{title}</h1>
      <p className="wb-head-lede">{lede}</p>
    </div>
    <div className="wb-head-actions">{actions}</div>
  </header>
);

/** What this item would handle at the company right now. */
export const NowStrip = ({
  company,
  now,
  empty,
}: {
  company: string;
  now: NowLine;
  empty: string;
}) => (
  <div className={cn("wb-now", !now && "is-empty")}>
    <span className="wb-now-label">At {company} now</span>
    {now ? (
      <span className="wb-now-value">
        {now.figure ? (
          <span className={cn("fig wb-now-figure", now.tone === "negative" && "text-pi-danger")}>
            {now.figure}
          </span>
        ) : null}
        <span className="wb-now-text">{now.text}</span>
      </span>
    ) : (
      <span className="wb-now-text text-pi-body">{empty}</span>
    )}
  </div>
);

/**
 * A vertical procedure: numbered nodes on a rule. `start` and `end` turn the
 * first and last node into the trigger and the person's approval.
 */
export const Stepper = ({
  steps,
  start,
  end,
}: {
  steps: string[];
  start?: { label: string; text: string };
  end?: { label: string; text: string };
}) => (
  <ol className="wb-steps">
    {start ? (
      <li className="wb-step wb-step--start">
        <span className="wb-node" aria-hidden />
        <span>
          <b>{start.label}</b>
          <span>{start.text}</span>
        </span>
      </li>
    ) : null}
    {steps.map((s, i) => (
      <li key={s} className="wb-step">
        <span className="wb-node fig" aria-hidden>
          {i + 1}
        </span>
        <span>{s}</span>
      </li>
    ))}
    {end ? (
      <li className="wb-step wb-step--end">
        <span className="wb-node" aria-hidden>
          <Check className="size-icon-xs" strokeWidth={2} />
        </span>
        <span>
          <b>{end.label}</b>
          <span>{end.text}</span>
        </span>
      </li>
    ) : null}
  </ol>
);

export const Section = ({
  title,
  children,
  className,
}: {
  title: string;
  children: React.ReactNode;
  className?: string;
}) => (
  <section className={cn("wb-section", className)}>
    <h2>{title}</h2>
    {children}
  </section>
);
