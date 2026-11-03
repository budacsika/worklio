"use client";

import { useRouter } from "next/navigation";
import { ArrowRight } from "lucide-react";
import { Brand, DemoBadge } from "@/components/layout/brand";
import { ErrorState, LoadingState } from "@/components/feedback";
import { errorMessage, runAction } from "@/features/shared/run-action";
import { useApiQuery } from "@/features/shared/use-api-query";
import { getApi } from "@/lib/api";

export function LoginPage() {
  const router = useRouter();
  const companies = useApiQuery("demo-companies", (api) => api.auth.listDemoCompanies());

  async function signIn(companyId: string) {
    const result = await runAction(() => getApi().auth.signIn(companyId));
    if (result.ok) router.push("/admin");
  }

  return (
    <main className="grid flex-1 bg-sidebar text-sidebar-foreground lg:grid-cols-[minmax(0,1.2fr)_minmax(0,1fr)]">
      <section className="flex flex-col justify-between gap-10 p-6 sm:p-10 lg:p-14">
        <div className="flex items-center gap-3">
          <Brand />
          <DemoBadge />
        </div>
        <p className="font-display text-5xl leading-[0.98] font-extrabold tracking-tight sm:text-7xl xl:text-8xl">
          Egy munka.
          <br />
          Egy közös
          <br />
          <span className="text-primary">munkalap.</span>
        </p>
        <p className="hidden max-w-md opacity-70 lg:block">
          Cég, szakember és ügyfél ugyanazt látja: időpontot, tudnivalókat, üzeneteket és dokumentumokat.
        </p>
      </section>

      <section className="flex items-center rounded-t-[2rem] bg-background p-6 text-foreground sm:p-10 lg:rounded-t-none lg:rounded-l-[2.5rem] lg:p-14">
        <div className="mx-auto w-full max-w-md">
          <h1 className="font-display text-3xl font-extrabold tracking-tight md:text-4xl">Bejelentkezés</h1>
          <p className="mt-2 mb-6 text-sm text-muted-foreground">
            Ez bemutató: nincs jelszó, válassz egy fiktív céget. Az adatok csak ebben a böngészőben tárolódnak.
          </p>

          {companies.status === "loading" && <LoadingState rows={2} />}
          {companies.status === "error" && <ErrorState message={errorMessage(companies.error)} />}
          {companies.status === "ready" && (
            <ul className="space-y-3">
              {companies.data.map((company) => (
                <li key={company.id}>
                  <button
                    type="button"
                    onClick={() => void signIn(company.id)}
                    className="group flex min-h-18 w-full items-center gap-3 rounded-2xl bg-card p-4 text-left ring-1 ring-foreground/8 transition outline-none hover:bg-primary hover:ring-primary focus-visible:ring-3 focus-visible:ring-ring/50"
                  >
                    <span className="flex-1">
                      <span className="block font-display text-lg font-bold">{company.name}</span>
                      <span className="block text-xs opacity-70">Fiktív cég, demó adminisztrátor</span>
                    </span>
                    <ArrowRight className="transition group-hover:translate-x-1" aria-hidden />
                  </button>
                </li>
              ))}
            </ul>
          )}
        </div>
      </section>
    </main>
  );
}
