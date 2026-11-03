"use client";

import { useRouter } from "next/navigation";
import { Building2, LogIn } from "lucide-react";
import { Brand, DemoBadge } from "@/components/layout/brand";
import { ErrorState, LoadingState } from "@/components/feedback";
import { Button } from "@/components/ui/button";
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
    <main className="flex flex-1 items-center justify-center bg-sidebar p-4">
      <div className="w-full max-w-md rounded-2xl bg-card p-6 shadow-xl sm:p-8">
        <div className="mb-6 flex items-center justify-between text-primary">
          <Brand />
          <DemoBadge />
        </div>
        <h1 className="text-2xl font-semibold tracking-tight">Bejelentkezés</h1>
        <p className="mt-1 mb-6 text-sm text-muted-foreground">
          Ez bemutató: nincs jelszó, válassz egy fiktív céget. Az adatok csak ebben a böngészőben tárolódnak.
        </p>

        {companies.status === "loading" && <LoadingState rows={2} />}
        {companies.status === "error" && <ErrorState message={errorMessage(companies.error)} />}
        {companies.status === "ready" && (
          <ul className="space-y-3">
            {companies.data.map((company) => (
              <li key={company.id}>
                <Button
                  variant="outline"
                  className="h-auto min-h-14 w-full justify-start gap-3 px-4 py-3 text-left whitespace-normal"
                  onClick={() => void signIn(company.id)}
                >
                  <Building2 className="text-primary" aria-hidden />
                  <span className="flex-1">
                    <span className="block font-medium">{company.name}</span>
                    <span className="block text-xs font-normal text-muted-foreground">Fiktív cég, demó adminisztrátor</span>
                  </span>
                  <LogIn className="text-muted-foreground" aria-hidden />
                </Button>
              </li>
            ))}
          </ul>
        )}
      </div>
    </main>
  );
}
