import { MessageSquare } from "lucide-react";
import { EmptyState } from "@/components/feedback";
import { type Comment, type FeedItem, isWorkerSignal } from "@/domain/activity";
import { ACTOR_ROLE_LABELS } from "@/domain/participant";
import { formatDateTime } from "@/lib/datetime";
import { cn } from "@/lib/utils";
import { eventText } from "./event-text";

/** Kinek a szemszögéből látszik a folyam: a saját üzenetek jobbra kerülnek. */
export type FeedViewer = { kind: "admin" } | { kind: "participant"; participantId: string };

function isOwn(comment: Comment, viewer: FeedViewer): boolean {
  return viewer.kind === "admin"
    ? comment.authorRole === "admin"
    : comment.authorParticipantId === viewer.participantId;
}

export function Feed({ items, timeZone, viewer }: { items: FeedItem[]; timeZone: string; viewer: FeedViewer }) {
  if (items.length === 0) {
    return (
      <EmptyState icon={MessageSquare} title="Még nincs üzenet">
        Az első komment és minden állapotváltozás itt jelenik meg.
      </EmptyState>
    );
  }

  return (
    <ol className="space-y-2.5" data-testid="feed">
      {items.map((item) => {
        if (item.kind === "comment") {
          const own = isOwn(item.comment, viewer);
          return (
            <li key={item.id} className={cn("flex", own && "justify-end")}>
              <article
                className={cn(
                  "max-w-[85%] rounded-2xl px-3.5 py-2.5",
                  own ? "rounded-br-md bg-sidebar text-sidebar-foreground" : "rounded-bl-md bg-muted",
                )}
              >
                <header className="mb-0.5 flex flex-wrap items-baseline gap-x-2 text-xs">
                  <span className="font-bold">{item.comment.authorName}</span>
                  <span className="opacity-70">{ACTOR_ROLE_LABELS[item.comment.authorRole]}</span>
                </header>
                <p className="text-sm wrap-anywhere whitespace-pre-wrap">{item.comment.body}</p>
                <time className="mt-1 block text-[0.7rem] opacity-60" dateTime={item.createdAt}>
                  {formatDateTime(item.createdAt, timeZone)}
                </time>
              </article>
            </li>
          );
        }

        const { data, actorName } = item.event;
        const signal = isWorkerSignal(data);
        return (
          <li key={item.id} className="flex justify-center">
            <p
              className={cn(
                "rounded-full px-3 py-1 text-center text-xs",
                signal ? "bg-primary font-semibold text-primary-foreground" : "text-muted-foreground",
              )}
            >
              {eventText(data, actorName, timeZone)}
              <time className="ml-1.5 opacity-70" dateTime={item.createdAt}>
                {formatDateTime(item.createdAt, timeZone)}
              </time>
            </p>
          </li>
        );
      })}
    </ol>
  );
}
