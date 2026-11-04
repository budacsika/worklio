import { z } from "zod";
import { ATTACHMENT_MIME_TYPES, MAX_ATTACHMENT_BYTES, MAX_DELAY_MINUTES, WORKER_SIGNALS } from "@/domain/activity";
import { AppError } from "@/domain/errors";
import { INSTRUCTION_CATEGORIES } from "@/domain/job";
import { PARTICIPANT_ROLES } from "@/domain/participant";

const isoDate = z.iso.datetime({ message: "Adj meg érvényes időpontot." });

export const instructionInputSchema = z.object({
  category: z.enum(INSTRUCTION_CATEGORIES),
  text: z.string().trim().min(1, "Írd be a tudnivalót, vagy töröld a sort.").max(500, "Legfeljebb 500 karakter lehet."),
});

export type InstructionInput = z.infer<typeof instructionInputSchema>;

export const jobInputSchema = z
  .object({
    title: z.string().trim().min(1, "Add meg a munka címét.").max(160, "Legfeljebb 160 karakter lehet."),
    address: z.string().trim().min(1, "Add meg a helyszínt.").max(240, "Legfeljebb 240 karakter lehet."),
    plannedStart: isoDate,
    plannedEnd: isoDate,
    arrivalWindowStart: isoDate.nullable(),
    arrivalWindowEnd: isoDate.nullable(),
    description: z.string().trim().max(5000, "Legfeljebb 5000 karakter lehet."),
    expiresAt: isoDate.nullable(),
    instructions: z
      .array(instructionInputSchema.extend({ id: z.string().optional() }))
      .max(20, "Legfeljebb 20 tudnivaló adható meg."),
  })
  .superRefine((value, ctx) => {
    if (value.plannedEnd <= value.plannedStart) {
      ctx.addIssue({
        code: "custom",
        path: ["plannedEnd"],
        message: "A befejezés a kezdés után legyen.",
      });
    }
    const hasStart = value.arrivalWindowStart !== null;
    const hasEnd = value.arrivalWindowEnd !== null;
    if (hasStart !== hasEnd) {
      ctx.addIssue({
        code: "custom",
        path: ["arrivalWindowEnd"],
        message: "Az érkezési sávhoz mindkét időpont kell.",
      });
    }
    if (hasStart && hasEnd && value.arrivalWindowEnd! <= value.arrivalWindowStart!) {
      ctx.addIssue({
        code: "custom",
        path: ["arrivalWindowEnd"],
        message: "Az érkezési sáv vége a kezdete után legyen.",
      });
    }
  });

export type JobInput = z.infer<typeof jobInputSchema>;

export const participantInputSchema = z.object({
  displayName: z.string().trim().min(1, "Adj meg egy megjelenített nevet.").max(60, "Legfeljebb 60 karakter lehet."),
  role: z.enum(PARTICIPANT_ROLES),
  contact: z
    .string()
    .trim()
    .max(120, "Legfeljebb 120 karakter lehet.")
    .transform((value) => (value === "" ? null : value))
    .nullable(),
});

export type ParticipantInput = z.input<typeof participantInputSchema>;

export const commentBodySchema = z
  .string()
  .trim()
  .min(1, "Írj üzenetet a küldéshez.")
  .max(2000, "Legfeljebb 2000 karakter lehet.");

export const workerSignalInputSchema = z
  .object({
    signal: z.enum(WORKER_SIGNALS),
    delayMinutes: z
      .number("Add meg a késés mértékét percben.")
      .int("Egész percet adj meg.")
      .min(1, "Legalább 1 perc lehet.")
      .max(MAX_DELAY_MINUTES, `Legfeljebb ${MAX_DELAY_MINUTES} perc lehet.`)
      .nullable(),
  })
  .refine((value) => value.signal !== "delayed" || value.delayMinutes !== null, {
    path: ["delayMinutes"],
    message: "Add meg a késés mértékét.",
  });

export type WorkerSignalInput = z.infer<typeof workerSignalInputSchema>;

export function validateFile(file: { name: string; type: string; size: number }): void {
  if (!(ATTACHMENT_MIME_TYPES as readonly string[]).includes(file.type)) {
    throw new AppError("validation", "Csak PDF és kép (JPG, PNG, WebP) csatolható.");
  }
  if (file.size === 0) {
    throw new AppError("validation", "A fájl üres.");
  }
  if (file.size > MAX_ATTACHMENT_BYTES) {
    throw new AppError("validation", "A fájl legfeljebb 10 MB lehet.");
  }
}

export function parseOrThrow<T extends z.ZodType>(schema: T, input: unknown): z.output<T> {
  const result = schema.safeParse(input);
  if (result.success) return result.data;

  const fieldErrors: Record<string, string> = {};
  for (const issue of result.error.issues) {
    const key = issue.path.join(".");
    fieldErrors[key] ??= issue.message;
  }
  throw new AppError("validation", result.error.issues[0]?.message ?? "Hibás adat.", fieldErrors);
}
