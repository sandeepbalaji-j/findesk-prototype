/**
 * Row ⇄ review continuity (26 Nov 2026).
 *
 * Opening a bill was a hard cut from the list to a full-screen review. Now the
 * invoice no. the reader clicked travels from its row to the review's source
 * header, and back to its row on the way out, while the rest of the page
 * fades in under it. Both ends carry `data-morph="<item id>"`; the name exists
 * only for the length of the transition, so nothing else can clash with it.
 * Plain navigation where the API is missing or motion is reduced.
 */
const NAME = "doc-morph";

const find = (id: string) =>
  [
    ...document.querySelectorAll<HTMLElement>(
      `[data-morph="${CSS.escape(id)}"]`
    ),
  ].find((el) => el.offsetParent !== null) ?? null;

/** Resolves once the element is on screen, or after `ms` without it. */
const waitFor = (id: string, ms: number) =>
  new Promise<HTMLElement | null>((resolve) => {
    const start = performance.now();
    const tick = () => {
      const el = find(id);
      if (el || performance.now() - start > ms) resolve(el);
      else requestAnimationFrame(tick);
    };
    tick();
  });

export const morphNavigate = (
  id: string,
  navigate: () => Promise<unknown> | void
) => {
  if (
    typeof document === "undefined" ||
    typeof document.startViewTransition !== "function" ||
    window.matchMedia("(prefers-reduced-motion: reduce)").matches
  ) {
    void navigate();
    return;
  }
  const from = find(id);
  if (!from) {
    void navigate();
    return;
  }
  const root = document.documentElement;
  from.style.setProperty("view-transition-name", NAME);
  root.classList.add("vt-morph");
  let to: HTMLElement | null = null;
  const transition = document.startViewTransition(async () => {
    from.style.removeProperty("view-transition-name");
    await navigate();
    to = await waitFor(id, 800);
    to?.style.setProperty("view-transition-name", NAME);
  });
  void transition.finished.finally(() => {
    to?.style.removeProperty("view-transition-name");
    root.classList.remove("vt-morph");
  });
};

export default morphNavigate;

/**
 * Approve & Next (26 Nov 2026): the approved bill leaves to the left and the
 * next one arrives from the right, so a press reads as "done, next" instead of
 * the form's values changing in place. Plain navigation under reduced motion.
 */
export const advanceNavigate = (navigate: () => Promise<unknown> | void) => {
  if (
    typeof document === "undefined" ||
    typeof document.startViewTransition !== "function" ||
    window.matchMedia("(prefers-reduced-motion: reduce)").matches
  ) {
    void navigate();
    return;
  }
  const root = document.documentElement;
  root.classList.add("vt-advance");
  const transition = document.startViewTransition(async () => {
    await navigate();
    await new Promise((r) => requestAnimationFrame(() => r(null)));
  });
  void transition.finished.finally(() => root.classList.remove("vt-advance"));
};
