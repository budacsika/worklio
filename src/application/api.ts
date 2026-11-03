import { type AdminService } from "./admin-service";
import { type AuthService } from "./auth-service";
import { type ExternalService } from "./external-service";

/**
 * A felület kizárólag ezt az aszinkron felületet látja. Élesben ugyanez a
 * szerződés szerveroldali hívásokra épül, a képernyők változatlanok maradnak.
 */
export interface WorklioApi {
  auth: AuthService;
  admin: AdminService;
  external: ExternalService;
  /** Adatváltozáskor szól, hogy a nyitott nézetek frissülhessenek. */
  subscribe(listener: () => void): () => void;
  /** Csak a demóhoz: visszaállítja a kiinduló adatokat. */
  resetDemo(): Promise<void>;
}
