import React from "react";

/**
 * Skill previews (9 Nov 2026). Each skill card opens with a miniature of what
 * the skill produces, drawn from type and simple shapes with figures from the
 * demo books, in the card's family colour (--hue, set by the card). They are
 * pictures of the output, never decoration: a register for bill entry, the
 * three-way match for reconciliation, a balanced Dr/Cr for journals.
 *
 * Restrained (9 Nov 2026, user: "too colorful"): marks are neutral ink with
 * the brand blue as the one accent per preview (--hue is the brand for every
 * card); status colours only where they mean status. Families are words.
 */
export type SkillFamily = "enter" | "reconcile" | "chase" | "analyse";

export const FAMILY: Record<SkillFamily, { label: string; hue: string }> = {
  enter: { label: "Enter", hue: "var(--viz-1)" },
  reconcile: { label: "Reconcile", hue: "var(--viz-2)" },
  chase: { label: "Chase", hue: "var(--viz-4)" },
  analyse: { label: "Analyse", hue: "var(--viz-3)" },
};

export const SKILL_FAMILY: Record<string, SkillFamily> = {
  bills: "enter",
  journal: "enter",
  recon: "reconcile",
  "tax-credit": "reconcile",
  chase: "chase",
  collections: "chase",
  receivables: "analyse",
  reclassify: "analyse",
  expenses: "analyse",
};

const Row = ({ children }: { children: React.ReactNode }) => (
  <div className="flex items-center gap-2 text-caption">{children}</div>
);

const Bills = () => (
  <div className="grid gap-2" aria-hidden>
    {[
      ["Arcwire Electronics", "₹1,18,000"],
      ["Orbitlane Logistics", "₹41,300"],
      ["Movewell Logistics", "₹4,20,000"],
    ].map(([party, amt], i) => (
      <Row key={party}>
        <span className="sv-doc" />
        <span className="min-w-0 flex-1 truncate text-pi-ink">{party}</span>
        <span className="fig text-pi-body">{amt}</span>
        <span className="sv-chip" style={{ opacity: i === 2 ? 0.55 : 1 }}>
          Draft
        </span>
      </Row>
    ))}
  </div>
);

const Recon = () => (
  <div className="grid grid-cols-3 gap-2 text-caption" aria-hidden>
    {["Billing", "Payout", "Bank"].map((h) => (
      <span key={h} className="text-pi-faint">
        {h}
      </span>
    ))}
    {[
      ["₹2,41,560", "₹2,41,560", "₹2,41,560", false],
      ["₹96,420", "₹96,420", "₹96,410", true],
    ].map((r, i) => (
      <React.Fragment key={i}>
        {(r.slice(0, 3) as string[]).map((v, j) => (
          <span key={j} className="sv-cell fig">
            {v}
            {j < 2 ? <span className="sv-link" /> : null}
          </span>
        ))}
        <span className="col-span-3 -mt-1 text-pi-body">
          {r[3] ? (
            <span className="text-pi-warning">App Store · ₹10 short</span>
          ) : (
            <span className="text-pi-success">Cobaltpay · reconciled</span>
          )}
        </span>
      </React.Fragment>
    ))}
  </div>
);

const Chase = () => (
  <div className="grid gap-2" aria-hidden>
    <div className="sv-bubble">
      Hi Vellum, please share a clearer copy of <b>VPPL/26-27/311</b>. The
      GSTIN is cut off.
    </div>
    <Row>
      <span className="sv-doc" />
      <span className="text-pi-body">VPPL-2627-311.pdf</span>
      <span className="ml-auto text-pi-faint">Draft · WhatsApp</span>
    </Row>
  </div>
);

const Journal = () => (
  <div className="text-caption" aria-hidden>
    <div className="grid grid-cols-[1fr_auto_auto] gap-x-3 gap-y-1">
      <span className="text-pi-faint">Ledger</span>
      <span className="text-right text-pi-faint">Dr</span>
      <span className="text-right text-pi-faint">Cr</span>
      <span className="text-pi-ink">Depreciation A/c</span>
      <span className="fig text-right text-pi-ink">12,000</span>
      <span />
      <span className="pl-3 text-pi-ink">Office equipment</span>
      <span />
      <span className="fig text-right text-pi-ink">12,000</span>
    </div>
    <div className="sv-totals mt-1 grid grid-cols-[1fr_auto_auto] gap-x-3 pt-1">
      <span className="text-pi-success">Balanced</span>
      <span className="fig text-right font-semibold text-pi-ink">12,000</span>
      <span className="fig text-right font-semibold text-pi-ink">12,000</span>
    </div>
  </div>
);

const Reminders = () => (
  <div className="grid gap-2" aria-hidden>
    {[
      ["Boltline Systems", 74, "₹82,00,000"],
      ["Torqline Motors", 31, "₹41,00,000"],
      ["Meridian Mobility", 12, "₹25,00,000"],
    ].map(([who, days, amt]) => (
      <div key={who as string} className="grid grid-cols-[96px_1fr_auto] items-center gap-2 text-caption">
        <span className="truncate text-pi-ink">{who}</span>
        <span className="sv-track">
          <span
            className="sv-bar"
            style={{ width: `${Math.min(100, ((days as number) / 80) * 100)}%` }}
          />
        </span>
        <span className="fig text-pi-body">{days}d</span>
      </div>
    ))}
    <span className="text-caption text-pi-faint">3 reminders ready to review</span>
  </div>
);

const Receivables = () => {
  const parts = [
    ["0–30", 38],
    ["31–60", 27],
    ["61–90", 20],
    ["90+", 15],
  ] as const;
  return (
    <div aria-hidden>
      <div className="flex items-baseline justify-between text-caption">
        <span className="text-pi-faint">Outstanding</span>
        <span className="fig text-title text-pi-ink">₹1.48 Cr</span>
      </div>
      <div className="mt-2 flex h-3 gap-0.5 overflow-hidden rounded-xs">
        {parts.map(([label, pct], i) => (
          <span
            key={label}
            style={{
              width: `${pct}%`,
              background: i === 3 ? "var(--hue)" : "var(--mark)",
              opacity: i === 3 ? 1 : 1 - i * 0.2,
            }}
          />
        ))}
      </div>
      <div className="mt-1 flex text-caption text-pi-faint">
        {parts.map(([label, pct]) => (
          <span key={label} style={{ width: `${pct}%` }}>
            {label}
          </span>
        ))}
      </div>
    </div>
  );
};

const Reclassify = () => (
  <div className="grid gap-2" aria-hidden>
    <div className="flex items-center gap-2 text-caption">
      <span className="sv-ledger sv-ledger--from">Transportation</span>
      <span className="sv-arrow" />
      <span className="sv-ledger">Freight Inward</span>
    </div>
    <span className="text-caption text-pi-body">
      <b className="fig font-semibold text-pi-ink">3</b> Movewell bills ·{" "}
      <span className="fig">₹21,00,000</span>
    </span>
    <span className="text-caption text-pi-faint">15 approved ones already use Freight Inward</span>
  </div>
);

const Expenses = () => {
  const pts = [34, 36, 33, 40, 42, 68];
  const max = 72;
  const W = 220;
  const H = 52;
  const xy = pts.map((v, i) => [(i / (pts.length - 1)) * (W - 8) + 4, H - (v / max) * (H - 8) - 4]);
  return (
    <div aria-hidden>
      <div className="flex items-baseline justify-between text-caption">
        <span className="text-pi-faint">Freight · Apr–Sep</span>
        <span className="fig font-semibold text-pi-ink">+₹26L in Sep</span>
      </div>
      <svg viewBox={`0 0 ${W} ${H}`} className="mt-1 h-[52px] w-full" preserveAspectRatio="none">
        <polyline
          points={xy.map((p) => p.join(",")).join(" ")}
          fill="none"
          stroke="var(--hue)"
          strokeWidth="2"
          strokeLinejoin="round"
          vectorEffect="non-scaling-stroke"
        />
        <circle cx={xy[5][0]} cy={xy[5][1]} r="4" fill="var(--hue)" stroke="var(--pi-surface-panel)" strokeWidth="2" />
      </svg>
    </div>
  );
};

const TaxCredit = () => {
  // 24 GSTR-2B invoices: matched, probable, missing.
  const dots = Array.from({ length: 24 }, (_, i) => (i < 17 ? "ok" : i < 20 ? "maybe" : "miss"));
  return (
    <div aria-hidden>
      <div className="grid grid-cols-12 gap-1">
        {dots.map((d, i) => (
          <span key={i} className={`sv-dot sv-dot--${d}`} />
        ))}
      </div>
      <div className="mt-2 flex items-baseline justify-between text-caption">
        <span className="text-pi-body">17 matched · 3 probable · 4 missing</span>
        <span className="fig font-semibold text-pi-danger">₹7.6L at risk</span>
      </div>
    </div>
  );
};

const VIGNETTES: Record<string, React.FC> = {
  bills: Bills,
  recon: Recon,
  chase: Chase,
  journal: Journal,
  collections: Reminders,
  receivables: Receivables,
  reclassify: Reclassify,
  expenses: Expenses,
  "tax-credit": TaxCredit,
};

export const SkillVignette = ({ id }: { id: string }) => {
  const V = VIGNETTES[id];
  return <div className="sv-stage">{V ? <V /> : null}</div>;
};
