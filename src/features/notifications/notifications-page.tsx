"use client";

import { Bell } from "lucide-react";
import { EmptyState, ErrorState, LoadingState } from "@/components/feedback";
import { useAdmin } from "@/features/auth/admin-context";
import { errorMessage } from "@/features/shared/run-action";
import { useApiQuery } from "@/features/shared/use-api-query";
import { NotificationList } from "./notification-list";

export function NotificationsPage() {
  const { company } = useAdmin();
  const items = useApiQuery("notifications", (api) => api.admin.listNotifications(), { refreshMs: 3_000 });

  return (
    <>
      <h1 className="font-display text-3xl font-extrabold tracking-tight md:text-5xl">Értesítések</h1>
      <p className="mt-1 mb-5 text-sm text-muted-foreground">
        Szimulált napló: ezek az üzenetek mennének ki élesben. A demó nem küld valódi e-mailt, SMS-t vagy pushüzenetet.
      </p>
      {items.status === "loading" && <LoadingState />}
      {items.status === "error" && <ErrorState message={errorMessage(items.error)} />}
      {items.status === "ready" &&
        (items.data.length === 0 ? (
          <EmptyState icon={Bell} title="Még nincs értesítés">
            Linkkiadáskor, kommentnél vagy késésnél jelenik meg az első bejegyzés.
          </EmptyState>
        ) : (
          <div className="rounded-2xl bg-card p-5 ring-1 ring-foreground/6">
            <NotificationList items={items.data} timeZone={company.timezone} />
          </div>
        ))}
    </>
  );
}
