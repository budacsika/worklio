"use client";

import Image from "next/image";
import { useRouter } from "next/navigation";
import { ChevronRight } from "lucide-react";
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
    <main className="grid flex-1 lg:grid-cols-2">
      <section className="flex flex-col justify-between gap-10 bg-sidebar p-6 text-sidebar-foreground sm:p-10 lg:p-12">
        <span className="flex items-center gap-2 lg:hidden">
          <Brand className="text-xl" />
          <DemoBadge />
        </span>
        <span className="hidden lg:block" />
        <div className="max-w-lg space-y-3">
          <p className="text-3xl leading-tight font-semibold tracking-tight sm:text-[2.75rem]">
            Minden munka, egy közös munkalapon.
          </p>
          <p className="opacity-85 sm:text-lg">A cég, a szakember és az ügyfél ugyanazt látja, valós időben.</p>
        </div>
        <span className="hidden lg:block" />
      </section>

      <section className="flex items-center justify-center p-6 sm:p-10 lg:p-12">
        <div className="w-full max-w-md">
          <Image
            src="/brand/worklio-logo.png"
            alt="Worklio: Work With Worklio"
            width={720}
            height={480}
            priority
            unoptimized
            className="mx-auto mb-4 hidden w-64 lg:block"
          />
          <h1 className="text-[1.75rem] font-semibold">Bejelentkezés</h1>
          <p className="mt-1 mb-5 text-sm text-muted-foreground">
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
                    className="flex min-h-17 w-full items-center gap-3 rounded-2xl border bg-card p-4 text-left transition outline-none hover:border-primary focus-visible:ring-3 focus-visible:ring-ring/50"
                  >
                    <span className="flex-1">
                      <span className="block font-semibold">{company.name}</span>
                      <span className="block text-[0.8rem] text-muted-foreground">Fiktív cég, demó adminisztrátor</span>
                    </span>
                    <ChevronRight className="size-5" aria-hidden />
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
