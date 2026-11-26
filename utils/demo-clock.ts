/**
 * The prototype's one clock (26 Nov 2026).
 *
 * Every mock (returns, deadlines, Dex's "Today at Tillwave", bank balances) is
 * written for Tuesday 13 Oct 2026. The Inbox used to stamp arrivals and work
 * out "3h ago" from the real clock, so one screen said 13 Oct and the next
 * said 26 Nov and "44d ago". Anything that stamps or ages a document reads
 * `demoNow()` instead: the demo day, at the real time of day, never earlier
 * than noon so the morning's seeded mail (9–10 am) has always arrived.
 */
export const DEMO_TODAY = new Date("2026-10-13T00:00:00+05:30");

const NOON = 12 * 60 * 60_000;

export const demoNow = (): number => {
  const real = new Date();
  const sinceMidnight =
    ((real.getHours() * 60 + real.getMinutes()) * 60 + real.getSeconds()) *
      1000 +
    real.getMilliseconds();
  return +DEMO_TODAY + Math.max(NOON, sinceMidnight);
};

export const demoNowIso = () => new Date(demoNow()).toISOString();
