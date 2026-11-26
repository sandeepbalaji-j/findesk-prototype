import React, { useEffect, useState } from "react";
import { Input } from "@/components/ui/input";
import { cn } from "@/lib/utils";

/**
 * PROTOTYPE STUB — production has components/common/rupee-input with a larger
 * API (currency prop, locale, controlled/uncontrolled modes). This is the
 * minimum the journal voucher needs, at the right import path, so the call
 * sites are already correct when the screen lands in the app.
 *
 * On handoff this file is DELETED and the real rupee-input takes over.
 *
 * The field shows the figure with paise when it is not being edited. While
 * it is, the digits group as you type (UI audit M3, 10 Nov 2026: never an
 * ungrouped amount) and the caret stays after the digit it was after, so the
 * separators do not fight the cursor.
 */

/** "4000000" → "40,00,000"; keeps a typed decimal point and two paise. */
const group = (text: string) => {
  let raw = text.replace(/[^0-9.]/g, "");
  const dot = raw.indexOf(".");
  if (dot >= 0)
    raw = raw.slice(0, dot + 1) + raw.slice(dot + 1).replace(/\./g, "").slice(0, 2);
  const [int, dec] = raw.split(".");
  const grouped = int ? Number(int).toLocaleString("en-IN") : "";
  return dec !== undefined ? `${grouped || "0"}.${dec}` : grouped;
};

type Props = {
  value: number;
  onChange: (value: number) => void;
  hasError?: boolean;
  disabled?: boolean;
  className?: string;
  "aria-label"?: string;
};

const format = (value: number) =>
  value.toLocaleString("en-IN", {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  });

const RupeeInput = ({
  value,
  onChange,
  hasError,
  disabled,
  className,
  "aria-label": ariaLabel,
}: Props) => {
  const [draft, setDraft] = useState<string | null>(null);

  // A figure changed elsewhere — cleared by the opposite column, or reset by
  // Discard — must not be masked by a stale draft.
  useEffect(() => {
    setDraft(null);
  }, [value]);

  const commit = (raw: string) => {
    const parsed = Number(raw.replace(/[^0-9.-]/g, ""));
    onChange(Number.isFinite(parsed) ? parsed : 0);
    setDraft(null);
  };

  return (
    <div className="relative">
      <span
        className={cn(
          "pointer-events-none absolute inset-y-0 left-3 flex items-center text-body",
          disabled ? "text-secondary-foreground" : "text-muted-foreground"
        )}
      >
        ₹
      </span>
      <Input
        inputMode="decimal"
        aria-label={ariaLabel}
        disabled={disabled}
        className={cn(
          "pl-6 text-right",
          hasError && "border-destructive-foreground focus-visible:ring-0",
          className
        )}
        value={draft ?? format(value)}
        onChange={(event) => {
          const el = event.target;
          const typed = el.value;
          const before = typed
            .slice(0, el.selectionStart ?? typed.length)
            .replace(/[^0-9.]/g, "").length;
          const next = group(typed);
          setDraft(next);
          // After React writes the grouped text, put the caret back.
          requestAnimationFrame(() => {
            let seen = 0;
            let at = 0;
            while (at < next.length && seen < before) {
              if (/[0-9.]/.test(next[at])) seen += 1;
              at += 1;
            }
            if (document.activeElement === el) el.setSelectionRange(at, at);
          });
        }}
        onFocus={() => setDraft(value ? group(String(value)) : "")}
        onBlur={(event) => commit(event.target.value)}
      />
    </div>
  );
};

export default RupeeInput;
