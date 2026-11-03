import { toast } from "sonner";
import { AppError } from "@/domain/errors";

export function errorMessage(error: unknown): string {
  if (error instanceof AppError) return error.message;
  if (error instanceof Error && error.message) return error.message;
  return "Váratlan hiba történt. Próbáld újra.";
}

/** Felhasználói művelet futtatása egységes visszajelzéssel. */
export async function runAction<T>(
  action: () => Promise<T>,
  successMessage?: string,
): Promise<{ ok: true; value: T } | { ok: false; error: unknown }> {
  try {
    const value = await action();
    if (successMessage) toast.success(successMessage);
    return { ok: true, value };
  } catch (error) {
    toast.error(errorMessage(error));
    return { ok: false, error };
  }
}
