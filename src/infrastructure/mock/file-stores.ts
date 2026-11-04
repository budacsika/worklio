import { type FileStore } from "@/application/ports";
import { createSeedPdf, SEED_FILE_PREFIX } from "./seed";

export interface ClearableFileStore extends FileStore {
  clear(): Promise<void>;
}

export function createMemoryFileStore(): ClearableFileStore {
  const files = new Map<string, Blob>();
  return {
    put: async (path, file) => void files.set(path, file),
    get: async (path) => files.get(path) ?? null,
    clear: async () => files.clear(),
  };
}

const DB_NAME = "worklio-demo-files";
const STORE_NAME = "files";

function openDatabase(): Promise<IDBDatabase> {
  return new Promise((resolve, reject) => {
    const request = indexedDB.open(DB_NAME, 1);
    request.onupgradeneeded = () => request.result.createObjectStore(STORE_NAME);
    request.onsuccess = () => resolve(request.result);
    request.onerror = () => reject(request.error);
  });
}

async function withStore<T>(
  mode: IDBTransactionMode,
  run: (store: IDBObjectStore) => IDBRequest<T>,
): Promise<T> {
  const database = await openDatabase();
  try {
    return await new Promise<T>((resolve, reject) => {
      const request = run(database.transaction(STORE_NAME, mode).objectStore(STORE_NAME));
      request.onsuccess = () => resolve(request.result);
      request.onerror = () => reject(request.error);
    });
  } finally {
    database.close();
  }
}

/** A demófájlok csak ebben a böngészőben élnek. */
export function createIndexedDbFileStore(): ClearableFileStore {
  return {
    put: async (path, file) => {
      await withStore("readwrite", (store) => store.put(file, path));
    },
    get: async (path) => {
      const value = await withStore<Blob | undefined>("readonly", (store) => store.get(path));
      return value ?? null;
    },
    clear: async () => {
      await withStore("readwrite", (store) => store.clear());
    },
  };
}

/** A mintamellékletek tartalma nincs eltárolva, igény szerint készül el. */
export function withSeedFiles(inner: ClearableFileStore): ClearableFileStore {
  return {
    ...inner,
    get: async (path) =>
      path.startsWith(SEED_FILE_PREFIX) ? createSeedPdf("Worklio minta dokumentum") : inner.get(path),
  };
}
