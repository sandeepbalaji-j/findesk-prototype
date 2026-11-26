import React from "react";
import {
  ChevronRight,
  ListFilter,
  type IconComponent,
} from "@/components/icons";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";

/**
 * The one empty state (8 Oct 2026, user: "make the empty states more graphical
 * and impressive with useful information").
 *
 * The graphic is the information. An empty register or tab is rarely empty
 * because nothing exists — the documents are one stage back, waiting. So the
 * state draws the stages a document moves through (Received → Needs review →
 * Posted), with live counts, the stage on screen raised and its count zero,
 * and the action on the stage that actually holds documents. Nodes are plain
 * boxes joined by the ledger rule; the icons are the product's own set.
 *
 * Three uses:
 * - `flow`: the stages, for a list that fills from an earlier one.
 * - `icon`: one glyph tile, for a list with nothing before it (a master, a
 *   statement log).
 * - `filters` + `onClear`: something exists, the search or filters hide it.
 *   The active filters are listed, with one way out.
 */

export type FlowStep = {
  label: string;
  count: number;
  icon: IconComponent;
  /** The stage this screen lists. */
  current?: boolean;
};

export type ActiveFilter = { label: string };

type Props = {
  title: string;
  body?: React.ReactNode;
  flow?: FlowStep[];
  icon?: IconComponent;
  /** An illustration drawn in place of the stages or the glyph tile. */
  art?: React.ReactNode;
  /** Present: the filtered-to-nothing variant. */
  filters?: ActiveFilter[];
  onClear?: () => void;
  actions?: React.ReactNode;
  /** Pin to the left of a wide, sideways-scrolling table. Default true. */
  sticky?: boolean;
  className?: string;
};

const fmt = (n: number) => n.toLocaleString("en-IN");

const Flow = ({ steps }: { steps: FlowStep[] }) => (
  <ol
    aria-label="Where your documents are"
    className="flex flex-wrap items-baseline justify-center gap-x-3 gap-y-2"
  >
    {/* De-slopped 9 Nov 2026: the stages keep their live counts, without
        boxes, icon tiles or arrows. A short hairline joins them. */}
    {steps.map((step, i) => {
      const empty = step.count === 0;
      return (
        <li
          key={step.label}
          aria-current={step.current ? "step" : undefined}
          className="flex items-baseline gap-3"
        >
          {i > 0 ? (
            <span aria-hidden className="h-px w-6 self-center bg-pi-line-2" />
          ) : null}
          <span
            className={cn(
              "fig text-h3",
              empty && !step.current ? "text-pi-faint" : "text-pi-ink"
            )}
          >
            {fmt(step.count)}
          </span>
          <span
            className={cn(
              "whitespace-nowrap text-small",
              step.current
                ? "font-medium text-pi-ink underline decoration-pi-brand decoration-2 underline-offset-[6px]"
                : "text-pi-body"
            )}
          >
            {step.label}
          </span>
        </li>
      );
    })}
  </ol>
);

export const EmptyState = ({
  title,
  body,
  flow,
  icon: Icon,
  art,
  filters,
  onClear,
  actions,
  sticky = true,
  className,
}: Props) => {
  const filtered = !!filters;
  const Glyph = Icon ?? (filtered ? ListFilter : undefined);
  return (
    <div
      role="status"
      className={cn(
        "flex w-full max-w-[100vw] flex-col items-center px-6 text-center",
        sticky && "sticky left-0",
        flow ? "py-12" : "py-14",
        className
      )}
    >
      {art ? (
        <div aria-hidden className="w-[240px] max-w-full">
          {art}
        </div>
      ) : flow?.length ? (
        <Flow steps={flow} />
      ) : Glyph ? (
        <span
          aria-hidden
          className="grid size-12 place-items-center rounded-md border border-pi-line bg-pi-head-bg text-pi-body shadow-contact animate-in fade-in-0 zoom-in-95 duration-300 motion-reduce:animate-none"
        >
          <Glyph className="size-5" />
        </span>
      ) : null}

      <h2
        className={cn(
          "text-title leading-6 text-pi-ink",
          art ? "mt-4" : flow?.length || Glyph ? "mt-6" : null
        )}
      >
        {title}
      </h2>
      {body ? (
        <p className="mt-2 max-w-[440px] text-small leading-5 text-pi-body">
          {body}
        </p>
      ) : null}

      {filters?.length ? (
        <ul
          aria-label="Active filters"
          className="mt-4 flex max-w-[560px] flex-wrap justify-center gap-2"
        >
          {filters.map((f) => (
            <li
              key={f.label}
              className="rounded-xs border border-pi-line-2 bg-background px-2 py-0.5 text-caption leading-4 text-pi-body"
            >
              {f.label}
            </li>
          ))}
        </ul>
      ) : null}

      {actions || onClear ? (
        <div className="mt-5 flex flex-wrap items-center justify-center gap-2">
          {onClear ? (
            <Button variant="outline" onClick={onClear}>
              Clear filters
            </Button>
          ) : null}
          {actions}
        </div>
      ) : null}
    </div>
  );
};

export default EmptyState;
