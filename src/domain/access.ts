import { type AccessDenialReason } from "./errors";
import { effectiveStatus, type Job } from "./job";

export interface AccessToken {
  id: string;
  companyId: string;
  jobId: string;
  participantId: string;
  /** Csak a lenyomat tárolható, a nyers token kiadás után nem visszanyerhető. */
  tokenHash: string;
  expiresAt: string | null;
  revokedAt: string | null;
  createdAt: string;
}

export type AccessDecision = { allowed: true } | { allowed: false; reason: AccessDenialReason };

/** Minden külső művelet előtt lefut, az aktuális idő alapján. */
export function evaluateAccess(token: AccessToken, job: Job, now: Date): AccessDecision {
  if (token.jobId !== job.id || token.companyId !== job.companyId) {
    return { allowed: false, reason: "unavailable" };
  }
  if (token.revokedAt !== null) return { allowed: false, reason: "revoked" };

  const status = effectiveStatus(job, now);
  if (status === "closed") return { allowed: false, reason: "closed" };
  if (status === "expired") return { allowed: false, reason: "expired" };
  if (status === "draft") return { allowed: false, reason: "unavailable" };

  if (token.expiresAt !== null && new Date(token.expiresAt).getTime() <= now.getTime()) {
    return { allowed: false, reason: "expired" };
  }
  return { allowed: true };
}

export type LinkState = "none" | "active" | "revoked";

export function linkStateOf(tokens: readonly AccessToken[]): LinkState {
  if (tokens.length === 0) return "none";
  return tokens.some((token) => token.revokedAt === null) ? "active" : "revoked";
}
