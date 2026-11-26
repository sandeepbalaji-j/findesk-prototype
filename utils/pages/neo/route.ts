import type { ParsedUrlQuery } from "querystring";

/**
 * Dex's own pages: Chat and Skills (including Document collection). The docked panel is never drawn on them.
 */
export const onNeoPage = (query: ParsedUrlQuery) =>
  query.module === "NEO" || query.module === "AGENTS";

/** Dex › Chat is on screen: ?module=NEO with no page, or page=chat. */
export const onNeoChatPage = (query: ParsedUrlQuery) =>
  query.module === "NEO" && (!query.page || query.page === "chat");

/** A link that lands on one of Dex's own pages. */
export const isNeoHref = (href: string) =>
  /[?&]module=(NEO|AGENTS)\b/.test(href);
