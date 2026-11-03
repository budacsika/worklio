"use client";

import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { type ReactNode, useEffect } from "react";
import { Archive, Bell, CalendarDays, ClipboardList, LogOut, RotateCcw } from "lucide-react";
import { ConfirmButton } from "@/components/confirm-button";
import { Brand, DemoBadge } from "@/components/layout/brand";
import { Button } from "@/components/ui/button";
import { LoadingState } from "@/components/feedback";
import { runAction } from "@/features/shared/run-action";
import { useApiQuery } from "@/features/shared/use-api-query";
import { getApi } from "@/lib/api";
import { cn } from "@/lib/utils";
import { AdminContext } from "./admin-context";

const NAVIGATION = [
  { href: "/admin", label: "Munkalapok", icon: ClipboardList },
  { href: "/admin/naptar", label: "Naptár", icon: CalendarDays },
  { href: "/admin/archivum", label: "Archívum", icon: Archive },
  { href: "/admin/ertesitesek", label: "Értesítések", icon: Bell },
];

function isActive(pathname: string, href: string): boolean {
  return href === "/admin" ? pathname === href || pathname.startsWith("/admin/munkak") : pathname.startsWith(href);
}

export function AdminShell({ children }: { children: ReactNode }) {
  const router = useRouter();
  const pathname = usePathname();
  const current = useApiQuery("current-admin", (api) => api.auth.current());
  const admin = current.status === "ready" ? current.data : null;
  const signedOut = current.status === "error" || (current.status === "ready" && !admin);

  useEffect(() => {
    if (signedOut) router.replace("/belepes");
  }, [signedOut, router]);

  async function signOut() {
    await getApi().auth.signOut();
    router.replace("/belepes");
  }

  async function resetDemo() {
    const result = await runAction(() => getApi().resetDemo(), "A demóadatok visszaálltak.");
    if (result.ok) router.replace("/belepes");
  }

  if (!admin) {
    return (
      <div className="p-6">
        <LoadingState />
      </div>
    );
  }

  const resetButton = (
    <ConfirmButton
      variant="ghost"
      size="sm"
      className="justify-start text-sidebar-foreground hover:bg-sidebar-accent hover:text-sidebar-accent-foreground"
      dialogTitle="Visszaállítod a demóadatokat?"
      description="Minden változás és feltöltött fájl törlődik ebből a böngészőből, a korábbi linkek megszűnnek."
      confirmLabel="Visszaállítás"
      destructive
      onConfirm={resetDemo}
      aria-label="Demóadatok visszaállítása"
    >
      <RotateCcw aria-hidden />
      <span className="hidden md:inline">Demó visszaállítása</span>
    </ConfirmButton>
  );

  return (
    <AdminContext.Provider value={admin}>
      <div className="flex min-h-dvh flex-1 flex-col md:flex-row">
        <aside className="hidden w-64 shrink-0 flex-col rounded-3xl bg-sidebar p-4 text-sidebar-foreground md:sticky md:top-3 md:m-3 md:mr-0 md:flex md:h-[calc(100dvh-1.5rem)]">
          <div className="mb-8 flex items-center justify-between px-1 pt-1">
            <Brand />
            <DemoBadge />
          </div>
          <nav aria-label="Fő navigáció" className="flex-1 space-y-1">
            {NAVIGATION.map(({ href, label, icon: Icon }) => (
              <Link
                key={href}
                href={href}
                aria-current={isActive(pathname, href) ? "page" : undefined}
                className={cn(
                  "flex items-center gap-2.5 rounded-xl px-3 py-2.5 text-sm font-medium transition-colors",
                  isActive(pathname, href)
                    ? "bg-primary font-semibold text-primary-foreground"
                    : "hover:bg-sidebar-accent",
                )}
              >
                <Icon className="size-4" aria-hidden />
                {label}
              </Link>
            ))}
          </nav>
          <div className="space-y-1 border-t border-sidebar-border pt-3">
            <p className="px-2 text-sm font-medium" data-testid="company-name">
              {admin.company.name}
            </p>
            <p className="px-2 pb-1 text-xs opacity-70">{admin.session.userName}</p>
            <div className="flex flex-col">
              {resetButton}
              <Button
                variant="ghost"
                size="sm"
                className="justify-start text-sidebar-foreground hover:bg-sidebar-accent hover:text-sidebar-accent-foreground"
                onClick={() => void signOut()}
              >
                <LogOut aria-hidden /> Kijelentkezés
              </Button>
            </div>
          </div>
        </aside>

        <header className="sticky top-0 z-30 flex items-center gap-2 bg-sidebar px-4 py-2.5 text-sidebar-foreground md:hidden">
          <Brand className="text-base" />
          <DemoBadge />
          <span className="min-w-0 flex-1 truncate text-right text-xs opacity-80">{admin.company.name}</span>
          {resetButton}
          <Button
            variant="ghost"
            size="icon"
            className="text-sidebar-foreground hover:bg-sidebar-accent hover:text-sidebar-accent-foreground"
            aria-label="Kijelentkezés"
            onClick={() => void signOut()}
          >
            <LogOut aria-hidden />
          </Button>
        </header>

        <main className="min-w-0 flex-1 p-4 pb-28 md:p-8 lg:p-10">
          <div className="mx-auto max-w-6xl">{children}</div>
        </main>

        <nav
          aria-label="Fő navigáció mobilon"
          className="fixed inset-x-3 bottom-[max(0.75rem,env(safe-area-inset-bottom))] z-30 grid grid-cols-4 gap-1 rounded-2xl bg-sidebar p-1.5 text-sidebar-foreground shadow-[0_12px_32px_-12px_rgb(0_0_0/0.5)] md:hidden"
        >
          {NAVIGATION.map(({ href, label, icon: Icon }) => (
            <Link
              key={href}
              href={href}
              aria-current={isActive(pathname, href) ? "page" : undefined}
              className={cn(
                "flex min-h-13 flex-col items-center justify-center gap-0.5 rounded-xl text-[0.7rem] font-medium",
                isActive(pathname, href) && "bg-primary font-semibold text-primary-foreground",
              )}
            >
              <Icon className="size-5" aria-hidden />
              {label}
            </Link>
          ))}
        </nav>
      </div>
    </AdminContext.Provider>
  );
}
