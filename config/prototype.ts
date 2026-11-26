/**
 * Single-module prototype (11 Nov 2026).
 *
 * Each folder under ~/Desktop/FinDesk/ is a copy of AIA 2.0 Final that
 * demonstrates one module plus Dex. Every other module stays in the
 * navigation so the product still reads as a whole, but opening one shows a
 * notice instead of the screen. App-wide functions (notifications, profile,
 * organisation switcher, theme, command palette) keep working.
 *
 * To make a copy show a different module, change PROTOTYPE_MODULE only.
 */
import { toast } from "sonner";

type ModuleDef = {
  /** Sidebar / palette id. */
  nav: string;
  label: string;
  /** `?module=` value; "" is the Inbox list. */
  module: string;
};

export const MODULES = {
  inbox: { nav: "inbox", label: "Inbox", module: "" },
  dashboard: { nav: "dashboard", label: "Dashboard", module: "DASH" },
  banking: { nav: "banking", label: "Banking", module: "BANK" },
  purchases: { nav: "purchases", label: "Purchases", module: "AP" },
  sales: { nav: "sales", label: "Sales", module: "AR" },
  journals: { nav: "journal-vouchers", label: "Journal vouchers", module: "JV" },
  coa: { nav: "chart-of-accounts", label: "Chart of accounts", module: "COA" },
  inventory: { nav: "inventory", label: "Stock items", module: "INV" },
  gst: { nav: "gst", label: "GST reconciliation", module: "GST" },
  checks: { nav: "checks", label: "Compliance checks", module: "CHECKS" },
} satisfies Record<string, ModuleDef>;

/** The one module this copy demonstrates. */
export const PROTOTYPE_MODULE: ModuleDef = MODULES.inbox;

/** Where this prototype opens. */
export const PROTOTYPE_HOME = PROTOTYPE_MODULE.module
  ? `/inbox?module=${PROTOTYPE_MODULE.module}`
  : "/inbox";

/** Sidebar / palette ids that open in this prototype. */
const OPEN_NAV = new Set([PROTOTYPE_MODULE.nav, "neo", "notifications"]);

/**
 * Params that name a single record (a document, a sales upload, a split
 * packet, a moved bank line). Those deep links keep working so flows inside
 * the demonstrated module are not cut off halfway.
 */
const RECORD_PARAMS = ["upload", "split", "id", "transaction"];

export const isNavInPrototype = (id: string) => OPEN_NAV.has(id);

/**
 * What to do with the current URL. NEO, AGENTS and AUTO are Dex's own pages
 * (chat, agents, activity, routines) and always open.
 *   "ok"       — render it
 *   "home"     — the bare Inbox in a non-Inbox copy: go home quietly
 *   "blocked"  — another module: go home with the notice
 */
export const routeStatus = (
  query: Record<string, unknown>
): "ok" | "home" | "blocked" => {
  const mod = typeof query.module === "string" ? query.module : "";
  if (["NEO", "AGENTS", "AUTO"].includes(mod)) return "ok";
  if (mod === PROTOTYPE_MODULE.module) return "ok";
  if (RECORD_PARAMS.some((p) => typeof query[p] === "string")) return "ok";
  if (!mod) return "home";
  return Object.values(MODULES).some((m) => m.module === mod)
    ? "blocked"
    : "ok";
};

export const notifyNotInPrototype = (label?: string) => {
  toast.info(
    label
      ? `${label} isn't part of this prototype`
      : "This module isn't part of this prototype",
    {
      id: "not-in-prototype",
      duration: 5500,
      description: `Only ${PROTOTYPE_MODULE.label} and Dex are available here.`,
    }
  );
};
