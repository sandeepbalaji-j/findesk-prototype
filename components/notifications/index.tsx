import { useState } from "react";
import { useRouter } from "next/router";
import { Inbox } from "@/components/icons";
import NotificationRow from "@/components/notifications/common/notification-row";
import EmptyState from "@/components/inbox/v2/empty-state";
import {
  notificationActions,
  useNotifications,
} from "@/hooks/pages/notifications/use-notifications";
import type { Notification } from "@/types/pages/notifications";
import { groupByDay } from "@/utils/pages/notifications";
import { cn } from "@/lib/utils";
import { UNDERLINE_TAB } from "@/components/inbox/v2/banking/table-parts";
import { CountPill } from "@/components/inbox/v2/ui";

type Props = { companyId: string; companyIds: string[] };

/**
 * Arrivals fold into one row per day (9 Nov 2026): seven "N documents
 * arrived" rows in a row said the same thing seven times.
 */
const foldArrivals = (items: Notification[]): Notification[] => {
  const arrivals = items.filter((n) => n.kind === "documents_arrived");
  if (arrivals.length < 2) return items;
  const count = arrivals.reduce((t, n) => t + Number(n.data?.count ?? 1), 0);
  const senders = arrivals.map((n) => String(n.data?.sender ?? "")).filter(Boolean);
  const shown = senders.slice(0, 2).join(", ");
  const more = senders.length - 2;
  const folded: Notification = {
    ...arrivals[0],
    id: `fold:${arrivals[0].id}`,
    title: `${count} documents arrived from ${senders.length} senders`,
    body: more > 0 ? `${shown} and ${more} more` : shown,
    refs: arrivals.map((n) => n.id),
    readAt: arrivals.every((n) => n.readAt) ? arrivals[0].readAt : null,
  };
  const at = items.indexOf(arrivals[0]);
  const rest = items.filter((n) => n.kind !== "documents_arrived");
  rest.splice(Math.min(at, rest.length), 0, folded);
  return rest;
};

const Notifications = ({ companyId, companyIds }: Props) => {
  const router = useRouter();
  const { all, counts } = useNotifications(companyId, companyIds);
  const [unreadOnly, setUnreadOnly] = useState(false);
  const [limit, setLimit] = useState(30);
  const rows = unreadOnly ? all.filter((n) => !n.readAt) : all;
  const days = groupByDay(rows.slice(0, limit)).map((day) => ({
    ...day,
    items: foldArrivals(day.items),
  }));
  const openOne = (n: Notification) => {
    (n.id.startsWith("fold:") ? n.refs : [n.id]).forEach((id) =>
      notificationActions.markRead(id)
    );
    void router.push(n.target.href);
  };
  // A folded row stands for several notices; reading it reads them all.
  const idsOf = (n: Notification) => (n.id.startsWith("fold:") ? n.refs : [n.id]);
  const toggleRead = (n: Notification) =>
    idsOf(n).forEach((id) =>
      n.readAt ? notificationActions.markUnread(id) : notificationActions.markRead(id)
    );

  return (
    <div className="min-h-0 min-w-0 flex-1 overflow-y-auto bg-background">
      {/* A reading column, on purpose: notices are sentences, and a line
          longer than 800px is hard to read. It starts on the page gutter,
          where every other page starts (UI audit M8). */}
      <div className="w-full max-w-[800px] px-page pb-8 pt-6">
        <h1 className="sr-only">Notifications</h1>
        <div className="flex flex-wrap items-end justify-between gap-3">
          <div
            className="flex gap-6 border-b border-pi-line"
            role="tablist"
            aria-label="Filter notifications"
          >
                      {[false, true].map((unread) => (
            <button
              key={String(unread)}
              type="button"
              role="tab"
              aria-selected={unreadOnly === unread}
              data-state={unreadOnly === unread ? "active" : "inactive"}
              onClick={() => {
                setUnreadOnly(unread);
                setLimit(30);
              }}
              className={cn("inline-flex items-center", UNDERLINE_TAB)}
            >
              {unread ? "Unread" : "All"}
              <CountPill>{unread ? counts.unread : all.length}</CountPill>
            </button>
          ))}
          </div>
          <button
            type="button"
            disabled={!counts.unread}
            onClick={() => notificationActions.markAllRead(companyId)}
            className="rounded-md px-2 py-2 text-small font-medium text-pi-brand hover:bg-pi-fill focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-pi-brand disabled:opacity-disabled"
          >
            Mark all as read
          </button>
        </div>
        {days.length ? (
          days.map((day) => (
            <section key={day.label} aria-label={day.label} className="mt-6 first-of-type:mt-4">
              <h2 className="mb-2 px-2 text-caption font-medium text-pi-faint">
                {day.label}
              </h2>
              <ul className="divide-y divide-pi-line">
                {day.items.map((n) => (
                  <li key={n.id}>
                    <NotificationRow
                      notification={n}
                      onOpen={openOne}
                      onToggleRead={toggleRead}
                      roomy
                    />
                  </li>
                ))}
              </ul>
            </section>
          ))
        ) : (
          <EmptyState
            sticky={false}
            icon={Inbox}
            title="You’re all caught up"
            body={
              unreadOnly
                ? "No unread notifications."
                : "New notifications will appear here."
            }
          />
        )}
        {rows.length > limit && (
          <button
            type="button"
            onClick={() => setLimit((value) => value + 30)}
            className="mt-4 w-full rounded-md border border-pi-line py-2 text-small font-medium text-pi-body hover:bg-pi-fill focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-pi-brand"
          >
            Show more
          </button>
        )}
      </div>
    </div>
  );
};
export default Notifications;
