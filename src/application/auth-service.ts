import { type Company } from "@/domain/company";
import { AppError } from "@/domain/errors";
import { type Dependencies } from "./ports";
import { type CurrentAdmin } from "./views";

export interface AuthService {
  listDemoCompanies(): Promise<Company[]>;
  signIn(companyId: string): Promise<void>;
  signOut(): Promise<void>;
  current(): Promise<CurrentAdmin | null>;
}

/** Demó belépés: jelszó nélküli szimuláció, az éles Auth váltja ki. */
export function createAuthService(deps: Dependencies): AuthService {
  return {
    listDemoCompanies: () => deps.companies.list(),

    async signIn(companyId) {
      const [user] = await deps.companies.listUsers(companyId);
      if (!user) throw new AppError("not_found", "Ehhez a céghez nincs demó adminisztrátor.");
      deps.session.set({ userId: user.id, userName: user.displayName, companyId });
    },

    async signOut() {
      deps.session.clear();
    },

    async current() {
      const session = deps.session.get();
      if (!session) return null;
      const company = await deps.companies.getById(session.companyId);
      return company ? { session, company } : null;
    },
  };
}
