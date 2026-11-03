import { type WorklioApi } from "@/application/api";
import { createBrowserApi } from "@/infrastructure/mock/create-browser-api";

let instance: WorklioApi | null = null;

/** A kompozíciós pont: az adatforrás cseréjekor csak ezt a fájlt kell módosítani. */
export function getApi(): WorklioApi {
  instance ??= createBrowserApi();
  return instance;
}
