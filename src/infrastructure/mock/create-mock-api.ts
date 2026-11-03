import { createAdminService } from "@/application/admin-service";
import { type WorklioApi } from "@/application/api";
import { createAuthService } from "@/application/auth-service";
import { createExternalService } from "@/application/external-service";
import { type Clock, type Dependencies, type SessionStore, type TokenService } from "@/application/ports";
import { type AdminSession } from "@/domain/company";
import { type ClearableFileStore, withSeedFiles } from "./file-stores";
import { MockDb, type StringStorage } from "./mock-db";
import { createMockRepositories } from "./repositories";
import { createSeedTables } from "./seed";

const SESSION_KEY = "worklio.demo.session.v1";

function toHex(buffer: ArrayBuffer): string {
  return Array.from(new Uint8Array(buffer), (byte) => byte.toString(16).padStart(2, "0")).join("");
}

/** 256 bites véletlen token, csak a SHA-256 lenyomata tárolódik. */
export const webCryptoTokens: TokenService = {
  generate() {
    const bytes = crypto.getRandomValues(new Uint8Array(32));
    return btoa(String.fromCharCode(...bytes))
      .replaceAll("+", "-")
      .replaceAll("/", "_")
      .replaceAll("=", "");
  },
  async hash(rawToken) {
    const digest = await crypto.subtle.digest("SHA-256", new TextEncoder().encode(rawToken));
    return toHex(digest);
  },
};

function createSessionStore(storage: StringStorage): SessionStore {
  return {
    get() {
      const raw = storage.getItem(SESSION_KEY);
      return raw ? (JSON.parse(raw) as AdminSession) : null;
    },
    set: (session) => storage.setItem(SESSION_KEY, JSON.stringify(session)),
    clear: () => storage.removeItem(SESSION_KEY),
  };
}

export interface MockApiOptions {
  storage: StringStorage;
  files: ClearableFileStore;
  clock?: Clock;
  tokens?: TokenService;
  broadcast?: () => void;
}

export interface MockApi extends WorklioApi {
  deps: Dependencies;
  db: MockDb;
}

export function createMockApi(options: MockApiOptions): MockApi {
  const clock = options.clock ?? { now: () => new Date() };
  const db = new MockDb(options.storage, () => createSeedTables(clock.now()), options.broadcast);
  const files = withSeedFiles(options.files);

  const deps: Dependencies = {
    ...createMockRepositories(db),
    files,
    session: createSessionStore(options.storage),
    clock,
    tokens: options.tokens ?? webCryptoTokens,
    ids: { next: () => crypto.randomUUID() },
  };

  return {
    deps,
    db,
    auth: createAuthService(deps),
    admin: createAdminService(deps),
    external: createExternalService(deps),
    subscribe: (listener) => db.subscribe(listener),
    async resetDemo() {
      deps.session.clear();
      await files.clear();
      db.reset();
    },
  };
}
