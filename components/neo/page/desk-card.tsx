import React from "react";
import Link from "next/link";
import { cn } from "@/lib/utils";

/**
 * Desk cards (26 Nov 2026), Dex › Agents.
 *
 * A white role card on the card rung: group, name, one line, what it would
 * handle today, plain meta and one action. The right column carries the
 * agent's engraved seal (`Seal`, third pass): the hanging lanyard credential
 * of the earlier passes is gone. Styles: "Desk cards" (`dk-*`) and
 * "Agent seal" (`sl-*`) in styles/neo-workspace.css.
 */

type DeskCardProps = {
  index: number;
  overline: string;
  tone: "neutral" | "notice" | "negative" | "on" | "quiet";
  title: string;
  onOpen?: () => void;
  openHref?: string;
  openLabel: string;
  line: string;
  status?: React.ReactNode;
  meta: React.ReactNode[];
  action: React.ReactNode;
  badge: React.ReactNode;
  dim?: boolean;
};

export function DeskCard({
  index,
  overline,
  tone,
  title,
  onOpen,
  openHref,
  openLabel,
  line,
  status,
  meta,
  action,
  badge,
  dim,
}: DeskCardProps) {
  const i = Math.min(index, 6);

  return (
    <li
      className={cn("dk", dim && "is-dim")}
      style={{ "--dk-i": i } as React.CSSProperties}
    >
      <article className="dk-card">
        <div className="dk-text">
          <p className="dk-over">
            <span className={cn("dk-dot", `is-${tone}`)} aria-hidden />
            {overline}
          </p>
          <h3>
            {openHref ? (
              <Link href={openHref} className="dk-title" aria-label={openLabel}>
                {title}
              </Link>
            ) : (
              <button type="button" className="dk-title" onClick={onOpen} aria-label={openLabel}>
                {title}
              </button>
            )}
          </h3>
          <p className="dk-line">{line}</p>
          {status ? <p className="dk-status">{status}</p> : null}
          <div className="dk-foot">
            <p className="dk-meta">
              {meta.map((m, n) => (
                <span key={n}>{m}</span>
              ))}
            </p>
            {action}
          </div>
        </div>
        <div className="dk-object">
          {badge}
        </div>
      </article>
    </li>
  );
}

/* ------------------------------------------------------------------ seal */

/** Small deterministic hash so each agent keeps its own engraving. */
function hash(text: string) {
  let h = 2166136261;
  for (let i = 0; i < text.length; i++) h = Math.imul(h ^ text.charCodeAt(i), 16777619);
  return h >>> 0;
}

/**
 * One guilloché band: `copies` closed waves r = R + A·cos(n(θ − φ)), each
 * turned by a fraction of a lobe, so the strokes cross into the woven
 * lattice of a cheque's security border. Coordinates on a 128 grid.
 */
function band(R: number, A: number, n: number, copies: number) {
  const paths: string[] = [];
  const steps = 360;
  for (let j = 0; j < copies; j++) {
    const phi = (j * 2 * Math.PI) / (n * copies);
    let d = "";
    for (let k = 0; k <= steps; k++) {
      const t = (k / steps) * 2 * Math.PI;
      const r = R + A * Math.cos(n * (t - phi));
      const x = 64 + r * Math.cos(t);
      const y = 64 + r * Math.sin(t);
      d += `${k ? "L" : "M"}${x.toFixed(2)} ${y.toFixed(2)}`;
    }
    paths.push(d + "Z");
  }
  return paths;
}

/**
 * The agent's seal (26 Nov 2026, third pass; replaces the hanging lanyard
 * credential). Built like the rosette on a banknote or stamp paper, and read
 * the same way:
 * - the centre is the value: what this agent would hold for you today at
 *   this company (the same figure as the card's status line, "1 to chase",
 *   "20 Oct 3B due"), "0" when there is nothing;
 * - the engraved ring is its mandate in microprint: what wakes it, then the
 *   rule it never breaks ("Wakes when a bill is short · Asks you before it
 *   writes");
 * - the woven hairline bands are the security engraving; their lobes come
 *   from the agent id, so no two seals match.
 * Off: the group hue printed faint. On: full hue, the outer band turns
 * slowly (work in progress). Hover turns the bands half a lobe against each
 * other. Draws itself in once on load. Styles: "Agent seal" (`sl-*`).
 */
export function Seal({
  id,
  hue,
  on,
  figure,
  unit,
  ring,
}: {
  id: string;
  /** A data-viz token, e.g. "var(--viz-2)". */
  hue: string;
  on: boolean;
  /** Today's figure, already formatted; empty for nothing waiting. */
  figure: string;
  /** What the figure counts, two words at most. */
  unit: string;
  /** What wakes it, and the rule it keeps. */
  ring: [string, string];
}) {
  const bands = React.useMemo(() => {
    const h = hash(id);
    const n1 = 13 + (h % 6); // 13–18 lobes outside
    const n2 = 8 + ((h >> 4) % 5); // 8–12
    return [
      { key: "outer", turn: 180 / n1, paths: band(45, 3.5, n1, 6) },
      { key: "middle", turn: -180 / n2, paths: band(36.5, 2.5, n2, 5) },
    ];
  }, [id]);
  const path = `sl-path-${id}`;
  const value = figure || "0";
  let n = 0;
  return (
    <figure className={cn("sl", on && "is-on", !figure && "is-clear")} style={{ "--sl-hue": hue } as React.CSSProperties}>
      <svg className="sl-art" viewBox="0 0 128 128" aria-hidden>
        <defs>
          {/* Top arc, left to right over the top: glyphs stand outward. */}
          <path id={`${path}-t`} d="M9.5 64a54.5 54.5 0 0 1 109 0" />
          {/* Bottom arc, left to right under the bottom: glyphs stay upright. */}
          <path id={`${path}-b`} d="M3.5 64a60.5 60.5 0 0 0 121 0" />
        </defs>
        <circle className="sl-ring" cx="64" cy="64" r="63.5" />
        <circle className="sl-ring" cx="64" cy="64" r="51.5" />
        <text className="sl-micro" textAnchor="middle">
          <textPath href={`#${path}-t`} startOffset="50%">{ring[0].toUpperCase()}</textPath>
        </text>
        <text className="sl-micro" textAnchor="middle">
          <textPath href={`#${path}-b`} startOffset="50%">{ring[1].toUpperCase()}</textPath>
        </text>
        <circle className="sl-pip" cx="6.5" cy="64" r="1" />
        <circle className="sl-pip" cx="121.5" cy="64" r="1" />
        {bands.map((b) => (
          <g key={b.key} className={`sl-band sl-band--${b.key}`}>
            <g className="sl-turn" style={{ "--sl-turn": `${b.turn}deg` } as React.CSSProperties}>
              {b.paths.map((d) => (
                <path
                  key={n}
                  d={d}
                  pathLength={1}
                  className="sl-line"
                  style={{ "--sl-n": n++ } as React.CSSProperties}
                />
              ))}
            </g>
          </g>
        ))}
        <circle className="sl-core" cx="64" cy="64" r="31" />
      </svg>
      <span className="sl-value">
        <b className={cn("fig", value.length > 3 && "is-long")}>{value}</b>
        <span>{unit}</span>
      </span>
      <figcaption className="sr-only">
        {value} {unit}. {ring[0]}. {ring[1]}.
      </figcaption>
    </figure>
  );
}
