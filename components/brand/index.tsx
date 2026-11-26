import React from "react";
import { DexGlyph, FinDeskGlyph } from "@/components/icons";
import { cn } from "@/lib/utils";

/**
 * FinDesk brand: the FD monogram, tight grotesk (12 Nov 2026, fourth pass).
 * Plain letters, no drawn idea: F and D in Schibsted Grotesk ExtraBold,
 * tightly set, outlined to paths. Monochrome only (currentColor). The
 * product logo is the bare monogram beside the "FinDesk" wordmark (same
 * face, Bold, -0.03em, also outlined). Dex does not use the logo: where Dex
 * appears as a presence (top-bar button, panel, floating button) its own
 * glyph, the three ledger lines, sits on an ink tile in the page colour.
 * Guide: docs/brand/findesk-brand.html.
 */

export const BRAND = { product: "FinDesk", assistant: "Dex" } as const;

/** "FinDesk" in Schibsted Grotesk Bold, -0.03em. Caps run from y=10 to 98.4. */
const WORDMARK_PATH =
  "M0 98.4V10H61.7V26H19V45.1H56.4V61.1H19V98.4ZM69.7 98.4V32.1H88V98.4ZM78.8 24.2Q73.3 24.2 70 20.9Q66.7 17.6 66.7 12.1Q66.7 6.6 70 3.3Q73.3 0 78.8 0Q84.3 0 87.6 3.3Q90.9 6.6 90.9 12.1Q90.9 17.6 87.6 20.9Q84.3 24.2 78.8 24.2ZM100.9 98.4V32.1H118.6V47.4L118.1 44.7Q121.1 38.1 126.6 34.3Q132.2 30.5 140 30.5Q147.7 30.5 152.7 34Q157.6 37.5 160 43.7Q162.4 49.9 162.4 58V98.4H144.1V59.2Q144.1 52.1 141.8 48.2Q139.4 44.3 133.7 44.3Q126.9 44.3 123 50.2Q119.2 56 119.2 68V98.4ZM174.8 98.4V10H208.5Q224.4 10 234.5 15.2Q244.6 20.4 249.4 30.2Q254.2 40 254.2 53.9Q254.2 68.6 249 78.5Q243.8 88.4 233.6 93.4Q223.3 98.4 208.1 98.4ZM193.7 82.4H206.1Q234.3 82.4 234.3 54.2Q234.3 45.3 231.3 39Q228.3 32.7 222.2 29.4Q216.1 26 206.5 26H193.7ZM294.7 100Q285 100 277.2 95.7Q269.5 91.5 264.9 83.7Q260.4 75.9 260.4 65.2Q260.4 54.6 264.8 46.8Q269.3 39 277 34.7Q284.7 30.5 294.6 30.5Q300.1 30.5 305.7 32.2Q311.3 33.8 316 38Q320.7 42.3 323.6 49.8Q326.5 57.3 326.5 68.9H272.1V58.5H310.2L308.3 61.7Q307.8 55.1 305.8 51.1Q303.9 47 300.9 45.2Q297.8 43.3 294.1 43.3Q289.2 43.3 286 46.1Q282.8 48.8 281.1 53.8Q279.5 58.7 279.5 65.3Q279.5 75.1 283.2 80.8Q286.9 86.5 294.6 86.5Q299.6 86.5 303.2 83.9Q306.8 81.4 308.7 76.1L325.2 80.3Q322.9 87.1 318.2 91.5Q313.4 95.8 307.3 97.9Q301.2 100 294.7 100ZM361.7 100Q354.2 100 347.6 97.8Q340.9 95.7 336.4 91Q331.9 86.4 330.6 79L347.3 75.7Q347.9 81.3 351.3 84.2Q354.7 87 361 87Q367.1 87 370 84.6Q373 82.2 373 78.9Q373 76.1 370.7 74Q368.4 71.9 362.8 71L356.7 70Q353.2 69.5 349.2 68.5Q345.1 67.6 341.6 65.6Q338 63.7 335.8 60.3Q333.5 56.9 333.5 51.4Q333.5 44.9 337 40.2Q340.5 35.5 346.8 33Q353 30.5 361.1 30.5Q368.5 30.5 374.7 32.7Q380.8 34.8 384.9 39.1Q389.1 43.3 390.3 49.5L373.6 52.9Q373.2 50.4 372 48.2Q370.8 46 368.3 44.6Q365.9 43.2 361.7 43.2Q357 43.2 354.2 45.1Q351.4 46.9 351.4 50.1Q351.4 52.4 353 53.9Q354.5 55.4 357.3 56.3Q360 57.2 363.4 57.8L370.3 59Q375.6 59.8 380.3 61.9Q385.1 64 388.1 67.9Q391.1 71.9 391.1 78.3Q391.1 85.3 387.2 90.2Q383.4 95 376.8 97.5Q370.1 100 361.7 100ZM400.4 98.4V6.3H418.6V57.6L444.2 32.1H465.1L440.1 56.9L466 98.4H445.7L427.9 69.5L418.6 78.7V98.4Z";

/** The outlined wordmark; size it by height, the width follows. */
export const FinDeskWordmark = ({ className }: { className?: string }) => (
  <svg
    aria-hidden
    focusable="false"
    viewBox="0 0 466.04 100"
    fill="currentColor"
    className={cn("brand-wordmark", className)}
  >
    <path d={WORDMARK_PATH} />
  </svg>
);

/** The product lockup: bare mark + wordmark; `collapsed` drops the word. */
export const FinDeskLogo = ({
  collapsed,
  className,
}: {
  collapsed?: boolean;
  className?: string;
}) => (
  <span className={cn("inline-flex items-center gap-2", className)} aria-label={BRAND.product}>
    <FinDeskGlyph aria-hidden className="size-8 flex-none" />
    {!collapsed && <FinDeskWordmark />}
  </span>
);

/** Dex's presence: its ledger-lines glyph on an ink tile. `live` turns a ring. */
export const DexMark = ({ className, live }: { className?: string; live?: boolean }) => (
  <span
    aria-hidden
    className={cn(
      "relative grid h-7 w-7 flex-none place-items-center rounded-sm bg-pi-ink text-background",
      className
    )}
  >
    <DexGlyph className="h-[72%] w-[72%]" strokeWidth={2.4} />
    {live && (
      <span className="absolute -inset-1 animate-spin rounded-md border-2 border-transparent border-t-border [animation-duration:1.6s] motion-reduce:animate-none" />
    )}
  </span>
);
