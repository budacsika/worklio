import { type Notification } from "@/domain/notification";
import { formatDateTime } from "@/lib/datetime";
import { cn } from "@/lib/utils";

export function NotificationList({ items, timeZone }: { items: Notification[]; timeZone: string }) {
  return (
    <ul className="divide-y" data-testid="notifications">
      {items.map((item) => (
        <li key={item.id} className="py-2.5 first:pt-0 last:pb-0">
          <div className="flex items-baseline justify-between gap-2 text-xs">
            <span className="font-medium">{item.recipientName}</span>
            <time className="text-muted-foreground" dateTime={item.createdAt}>
              {formatDateTime(item.createdAt, timeZone)}
            </time>
          </div>
          <p className="text-sm wrap-anywhere">{item.preview}</p>
          <span
            className={cn(
              "text-xs",
              item.status === "no_contact" ? "text-amber-800" : "text-muted-foreground",
            )}
          >
            {item.status === "no_contact" ? "Nincs elérhetőség, a linket más csatornán kell átadni" : "Szimulált e-mail, nem lett elküldve"}
          </span>
        </li>
      ))}
    </ul>
  );
}
