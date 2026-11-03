import { MessageSquare } from "lucide-react";
import { EmptyState } from "@/components/feedback";
import { type FeedItem } from "@/domain/activity";
import { ACTOR_ROLE_LABELS, type ActorRole } from "@/domain/participant";
import { formatDateTime } from "@/lib/datetime";
import { cn } from "@/lib/utils";
import { eventText } from "./event-text";

const ROLE_STYLES: Record<ActorRole, string> = {
  admin: "bg-secondary",
  customer: "bg-sky-50",
  worker: "bg-emerald-50",
};

export function Feed({ items, timeZone }: { items: FeedItem[]; timeZone: string }) {
  if (items.length === 0) {
    return (
      <EmptyState icon={MessageSquare} title="Még nincs üzenet">
        Az első komment és minden állapotváltozás itt jelenik meg.
      </EmptyState>
    );
  }

  return (
    <ol className="space-y-3" data-testid="feed">
      {items.map((item) => (
        <li key={item.id}>
          {item.kind === "comment" ? (
            <article className={cn("rounded-xl p-3", ROLE_STYLES[item.comment.authorRole])}>
              <header className="mb-1 flex flex-wrap items-baseline gap-x-2 text-xs">
                <span className="text-sm font-semibold">{item.comment.authorName}</span>
                <span className="text-muted-foreground">{ACTOR_ROLE_LABELS[item.comment.authorRole]}</span>
                <time className="ml-auto text-muted-foreground" dateTime={item.createdAt}>
                  {formatDateTime(item.createdAt, timeZone)}
                </time>
              </header>
              <p className="text-sm wrap-anywhere whitespace-pre-wrap">{item.comment.body}</p>
            </article>
          ) : (
            <p
              className={cn(
                "flex flex-wrap items-baseline gap-x-2 px-3 text-xs text-muted-foreground",
                item.event.data.type === "quick_status" && "font-medium text-foreground",
              )}
            >
              <span>
                {item.event.data.type === "quick_status" && `${item.event.actorName}: `}
                {eventText(item.event.data)}
              </span>
              <time className="ml-auto" dateTime={item.createdAt}>
                {formatDateTime(item.createdAt, timeZone)}
              </time>
            </p>
          )}
        </li>
      ))}
    </ol>
  );
}
