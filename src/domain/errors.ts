export type AppErrorCode =
  | "validation"
  | "not_found"
  | "forbidden"
  | "conflict"
  | "unauthenticated"
  | "access_denied";

/** Rendezett hiba: a felület ezt jeleníti meg, a szöveg magyar és megmutatható. */
export class AppError extends Error {
  constructor(
    readonly code: AppErrorCode,
    message: string,
    readonly fieldErrors?: Record<string, string>,
  ) {
    super(message);
    this.name = "AppError";
  }
}

export type AccessDenialReason = "unavailable" | "revoked" | "expired" | "closed";

export class AccessDeniedError extends AppError {
  constructor(readonly reason: AccessDenialReason) {
    super("access_denied", "Ez a hozzáférés nem érvényes.");
    this.name = "AccessDeniedError";
  }
}
