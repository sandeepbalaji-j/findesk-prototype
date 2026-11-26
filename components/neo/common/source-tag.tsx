import React from "react";
import { AiMark } from "@/components/inbox/v2/ai-mark";
import type { BatchSource } from "@/types/pages/neo/batch";
import { cn } from "@/lib/utils";

const WORDS: Record<BatchSource, string> = {
  doc: "Document",
  instruction: "Your instruction",
  master: "Master",
  rule: "Rule",
  neo: "Dex",
};

const SHORT: Record<BatchSource, string> = {
  doc: "Doc",
  instruction: "Yours",
  master: "Master",
  rule: "Rule",
  neo: "Dex",
};

type Props = {
  source: BatchSource;
  reason?: string;
  className?: string;
  /** One word, for table cells. */
  short?: boolean;
};

/**
 * Where a value came from. Four sources are plain words; Dex's own choice
 * gets the AI mark instead, because it is the one the accountant should
 * check — the same rule the review form follows.
 */
const SourceTag = ({ source, reason, className, short }: Props) =>
  source === "neo" ? (
    <AiMark
      reason={reason || "Dex chose this; check it"}
      className={className}
    />
  ) : (
    <span
      className={cn(
        // A quiet word, not a chip (10 Nov 2026): a brand-tinted "Yours" on
        // six of seven rows was a column of badges that said nothing new.
        "flex-none text-caption text-pi-faint",
        className
      )}
      title={short ? WORDS[source] : undefined}
    >
      {short ? SHORT[source] : WORDS[source]}
    </span>
  );

export default SourceTag;
