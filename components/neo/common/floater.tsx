import React, { useCallback, useEffect, useRef, useState } from "react";
import { cn } from "@/lib/utils";
import NeoMark from "./neo-mark";

type Props = { busy?: boolean; onOpen: () => void };

// Offsets from the viewport's left and bottom edges, so the pill keeps its
// corner when the window resizes. Per viewer. (v2: anchored left since 26 Nov
// 2026; the old right-anchored spot sat on the items total.)
type Pos = { left: number; bottom: number };

const POS_KEY = "aia.neo.floaterPos.v2";
const EDGE = 8;
// Below this a press is a click, not a drag.
const DRAG_SLOP = 4;

const clamp = (p: Pos, el: HTMLElement | null): Pos => {
  const w = el?.offsetWidth ?? 112;
  const h = el?.offsetHeight ?? 40;
  return {
    left: Math.min(Math.max(EDGE, p.left), window.innerWidth - w - EDGE),
    bottom: Math.min(Math.max(EDGE, p.bottom), window.innerHeight - h - EDGE),
  };
};

/**
 * "Ask Dex" where there is no top-bar launcher (the full-screen review).
 * It floats over the page instead of claiming a gutter, and can be dragged
 * anywhere on screen when it sits on something you need (4 Nov 2026).
 */
const NeoFloater = ({ busy, onOpen }: Props) => {
  const ref = useRef<HTMLButtonElement>(null);
  const drag = useRef<{ x: number; y: number; from: Pos; moved: boolean }>();
  const [pos, setPos] = useState<Pos | null>(null);

  // Starts bottom-left, over the foot of the source document. Bottom-right
  // sat on the form's items total; the mid-edge spot before that sat on GSTIN.
  useEffect(() => {
    let saved: Pos | null = null;
    try {
      saved = JSON.parse(window.localStorage.getItem(POS_KEY) || "null");
    } catch {
      /* storage blocked: the default spot stands */
    }
    setPos(clamp(saved ?? { left: 36, bottom: 36 }, ref.current));
  }, []);

  useEffect(() => {
    const onResize = () => setPos((p) => (p ? clamp(p, ref.current) : p));
    window.addEventListener("resize", onResize);
    return () => window.removeEventListener("resize", onResize);
  }, []);

  const save = useCallback((p: Pos) => {
    try {
      window.localStorage.setItem(POS_KEY, JSON.stringify(p));
    } catch {
      /* storage blocked: the spot holds for this visit */
    }
  }, []);

  const onPointerDown = (e: React.PointerEvent<HTMLButtonElement>) => {
    if (e.button !== 0 || !pos) return;
    e.currentTarget.setPointerCapture(e.pointerId);
    drag.current = { x: e.clientX, y: e.clientY, from: pos, moved: false };
  };

  const onPointerMove = (e: React.PointerEvent<HTMLButtonElement>) => {
    const d = drag.current;
    if (!d) return;
    const dx = e.clientX - d.x;
    const dy = e.clientY - d.y;
    if (!d.moved && Math.hypot(dx, dy) < DRAG_SLOP) return;
    d.moved = true;
    setPos(
      clamp({ left: d.from.left + dx, bottom: d.from.bottom - dy }, ref.current)
    );
  };

  const onPointerUp = () => {
    const d = drag.current;
    if (d?.moved && pos) save(pos);
  };

  return (
    <button
      ref={ref}
      type="button"
      title="Ask Dex (Ctrl J) · drag to move"
      onPointerDown={onPointerDown}
      onPointerMove={onPointerMove}
      onPointerUp={onPointerUp}
      onPointerCancel={() => (drag.current = undefined)}
      onClick={() => {
        // A drag ends in a click; only a press that stayed put opens Dex.
        const moved = drag.current?.moved;
        drag.current = undefined;
        if (!moved) onOpen();
      }}
      style={pos ? { left: pos.left, bottom: pos.bottom } : undefined}
      data-slot="neo-floater"
      className={cn(
        "fixed z-40 flex h-10 touch-none select-none items-center gap-2 rounded-full border border-pi-line bg-background pl-2 pr-4 text-small font-semibold text-pi-ink shadow-popover-shadow hover:bg-pi-fill focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-pi-brand-border active:cursor-grabbing",
        // Hidden until placed, so it never flashes at the default corner.
        !pos && "invisible bottom-9 left-9"
      )}
    >
      <NeoMark className="h-7 w-7 rounded-full" live={!!busy} />
      Ask Dex
    </button>
  );
};

export default NeoFloater;
