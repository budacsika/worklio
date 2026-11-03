"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { type FormEvent, useState } from "react";
import { addDays, format } from "date-fns";
import { Plus, ShieldAlert, Trash2 } from "lucide-react";
import { type JobInput } from "@/application/schemas";
import { type AdminJobDetail } from "@/application/views";
import { ErrorState, LoadingState } from "@/components/feedback";
import { Field, NativeSelect } from "@/components/form-controls";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { AppError } from "@/domain/errors";
import { INSTRUCTION_CATEGORIES, INSTRUCTION_CATEGORY_LABELS, type InstructionCategory } from "@/domain/job";
import { useAdmin } from "@/features/auth/admin-context";
import { errorMessage, runAction } from "@/features/shared/run-action";
import { useApiQuery } from "@/features/shared/use-api-query";
import { getApi } from "@/lib/api";
import { fromLocalInput, toLocalInput } from "@/lib/datetime";

interface InstructionDraft {
  key: number;
  id?: string;
  category: InstructionCategory;
  text: string;
}

interface FormValues {
  title: string;
  address: string;
  plannedStart: string;
  plannedEnd: string;
  arrivalWindowStart: string;
  arrivalWindowEnd: string;
  description: string;
  expiresAt: string;
}

function emptyValues(): FormValues {
  const tomorrow = format(addDays(new Date(), 1), "yyyy-MM-dd");
  return {
    title: "",
    address: "",
    plannedStart: `${tomorrow}T08:00`,
    plannedEnd: `${tomorrow}T10:00`,
    arrivalWindowStart: "",
    arrivalWindowEnd: "",
    description: "",
    expiresAt: "",
  };
}

function valuesOf(detail: AdminJobDetail, timeZone: string): FormValues {
  const { job } = detail;
  return {
    title: job.title,
    address: job.address,
    plannedStart: toLocalInput(job.plannedStart, timeZone),
    plannedEnd: toLocalInput(job.plannedEnd, timeZone),
    arrivalWindowStart: toLocalInput(job.arrivalWindowStart, timeZone),
    arrivalWindowEnd: toLocalInput(job.arrivalWindowEnd, timeZone),
    description: job.description,
    expiresAt: toLocalInput(job.expiresAt, timeZone),
  };
}

function JobFormFields({ detail }: { detail: AdminJobDetail | null }) {
  const router = useRouter();
  const { company } = useAdmin();
  const timeZone = company.timezone;

  const [values, setValues] = useState<FormValues>(() => (detail ? valuesOf(detail, timeZone) : emptyValues()));
  const [instructions, setInstructions] = useState<InstructionDraft[]>(
    () => detail?.instructions.map((item, key) => ({ key, id: item.id, category: item.category, text: item.text })) ?? [],
  );
  const [nextKey, setNextKey] = useState(() => (detail?.instructions.length ?? 0) + 1);
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [busy, setBusy] = useState(false);

  function update<K extends keyof FormValues>(key: K, value: FormValues[K]) {
    setValues((current) => ({ ...current, [key]: value }));
  }

  function toInput(): JobInput {
    const utc = (value: string) => (value ? fromLocalInput(value, timeZone) : null);
    return {
      title: values.title,
      address: values.address,
      plannedStart: utc(values.plannedStart) ?? "",
      plannedEnd: utc(values.plannedEnd) ?? "",
      arrivalWindowStart: utc(values.arrivalWindowStart),
      arrivalWindowEnd: utc(values.arrivalWindowEnd),
      description: values.description,
      expiresAt: utc(values.expiresAt),
      instructions: instructions.map(({ id, category, text }) => ({ id, category, text })),
    };
  }

  async function save(asDraft: boolean) {
    setBusy(true);
    setErrors({});
    const api = getApi().admin;
    const result = await runAction(async () => {
      if (detail) {
        await api.updateJob(detail.job.id, toInput());
        return detail.job.id;
      }
      return api.createJob(toInput(), { asDraft });
    }, "Munkalap mentve.");
    setBusy(false);

    if (result.ok) {
      router.push(`/admin/munkak/${result.value}`);
    } else if (result.error instanceof AppError && result.error.fieldErrors) {
      setErrors(result.error.fieldErrors);
    }
  }

  function handleSubmit(event: FormEvent) {
    event.preventDefault();
    void save(false);
  }

  const cancelHref = detail ? `/admin/munkak/${detail.job.id}` : "/admin";

  return (
    <form onSubmit={handleSubmit} noValidate className="max-w-3xl space-y-5">
      <section className="min-w-0 space-y-4 rounded-2xl bg-card p-5 ring-1 ring-foreground/6">
        <h2 className="font-display text-lg font-bold tracking-tight">Alapadatok</h2>
        <Field id="title" label="Munka címe" required error={errors.title}>
          <Input id="title" value={values.title} onChange={(event) => update("title", event.target.value)} className="h-10" aria-invalid={!!errors.title} />
        </Field>
        <Field id="address" label="Helyszín" required error={errors.address}>
          <Input id="address" value={values.address} onChange={(event) => update("address", event.target.value)} className="h-10" aria-invalid={!!errors.address} />
        </Field>
        <Field id="description" label="Leírás" error={errors.description}>
          <Textarea id="description" rows={4} value={values.description} onChange={(event) => update("description", event.target.value)} />
        </Field>
      </section>

      <section className="min-w-0 space-y-4 rounded-2xl bg-card p-5 ring-1 ring-foreground/6">
        <h2 className="font-display text-lg font-bold tracking-tight">Időpontok ({timeZone})</h2>
        <div className="grid gap-4 sm:grid-cols-[repeat(2,minmax(0,1fr))]">
          <Field id="plannedStart" label="Tervezett kezdés" required error={errors.plannedStart}>
            <Input id="plannedStart" type="datetime-local" value={values.plannedStart} onChange={(event) => update("plannedStart", event.target.value)} className="h-10" />
          </Field>
          <Field id="plannedEnd" label="Tervezett befejezés" required error={errors.plannedEnd}>
            <Input id="plannedEnd" type="datetime-local" value={values.plannedEnd} onChange={(event) => update("plannedEnd", event.target.value)} className="h-10" />
          </Field>
          <Field id="arrivalWindowStart" label="Érkezési sáv kezdete" error={errors.arrivalWindowStart}>
            <Input id="arrivalWindowStart" type="datetime-local" value={values.arrivalWindowStart} onChange={(event) => update("arrivalWindowStart", event.target.value)} className="h-10" />
          </Field>
          <Field id="arrivalWindowEnd" label="Érkezési sáv vége" error={errors.arrivalWindowEnd}>
            <Input id="arrivalWindowEnd" type="datetime-local" value={values.arrivalWindowEnd} onChange={(event) => update("arrivalWindowEnd", event.target.value)} className="h-10" />
          </Field>
        </div>
        <Field id="expiresAt" label="Automatikus lejárat" hint="Ekkor minden külső link megszűnik. Üresen hagyva csak kézzel zárható le." error={errors.expiresAt}>
          <Input id="expiresAt" type="datetime-local" value={values.expiresAt} onChange={(event) => update("expiresAt", event.target.value)} className="h-10" />
        </Field>
      </section>

      <section className="min-w-0 space-y-3 rounded-2xl bg-card p-5 ring-1 ring-foreground/6">
        <h2 className="font-display text-lg font-bold tracking-tight">Kiemelt helyszíni tudnivalók</h2>
        <p className="flex items-start gap-2 rounded-xl bg-muted p-2.5 text-xs font-medium">
          <ShieldAlert className="mt-0.5 size-4 shrink-0" aria-hidden />
          Minden, ami ide kerül, a munkalap minden résztvevőjének látszik, a kapukód és a kulcs helye is.
        </p>
        {instructions.map((item, index) => (
          <div key={item.key} className="grid grid-cols-[1fr_auto] gap-2 sm:grid-cols-[9rem_1fr_auto]">
            <NativeSelect
              aria-label={`${index + 1}. tudnivaló kategóriája`}
              value={item.category}
              onChange={(event) =>
                setInstructions((items) =>
                  items.map((other) =>
                    other.key === item.key ? { ...other, category: event.target.value as InstructionCategory } : other,
                  ),
                )
              }
            >
              {INSTRUCTION_CATEGORIES.map((category) => (
                <option key={category} value={category}>
                  {INSTRUCTION_CATEGORY_LABELS[category]}
                </option>
              ))}
            </NativeSelect>
            <div className="order-3 col-span-2 sm:order-none sm:col-span-1">
              <Input
                aria-label={`${index + 1}. tudnivaló szövege`}
                value={item.text}
                aria-invalid={!!errors[`instructions.${index}.text`]}
                onChange={(event) =>
                  setInstructions((items) =>
                    items.map((other) => (other.key === item.key ? { ...other, text: event.target.value } : other)),
                  )
                }
                className="h-10 md:h-9"
              />
              {errors[`instructions.${index}.text`] && (
                <p className="mt-1 text-xs font-medium text-destructive">{errors[`instructions.${index}.text`]}</p>
              )}
            </div>
            <Button
              type="button"
              variant="ghost"
              size="icon"
              className="size-10 md:size-9"
              aria-label={`${index + 1}. tudnivaló törlése`}
              onClick={() => setInstructions((items) => items.filter((other) => other.key !== item.key))}
            >
              <Trash2 aria-hidden />
            </Button>
          </div>
        ))}
        <Button
          type="button"
          variant="outline"
          className="h-10 md:h-9"
          onClick={() => {
            setInstructions((items) => [...items, { key: nextKey, category: "access", text: "" }]);
            setNextKey((key) => key + 1);
          }}
        >
          <Plus aria-hidden /> Tudnivaló hozzáadása
        </Button>
      </section>

      <div className="flex flex-wrap gap-2">
        <Button type="submit" className="h-11 px-5" disabled={busy}>
          {detail ? "Mentés" : "Munkalap létrehozása"}
        </Button>
        {!detail && (
          <Button type="button" variant="outline" className="h-11 md:h-9" disabled={busy} onClick={() => void save(true)}>
            Mentés vázlatként
          </Button>
        )}
        <Button asChild variant="ghost" className="h-11 md:h-9">
          <Link href={cancelHref}>Mégse</Link>
        </Button>
      </div>
    </form>
  );
}

export function NewJobPage() {
  return (
    <>
      <h1 className="mb-5 font-display text-3xl font-extrabold tracking-tight md:text-5xl">Új munkalap</h1>
      <JobFormFields detail={null} />
    </>
  );
}

export function EditJobPage({ jobId }: { jobId: string }) {
  const detail = useApiQuery(`edit:${jobId}`, (api) => api.admin.getJob(jobId));

  return (
    <>
      <h1 className="mb-5 font-display text-3xl font-extrabold tracking-tight md:text-5xl">Munkalap szerkesztése</h1>
      {detail.status === "loading" && <LoadingState />}
      {detail.status === "error" && <ErrorState message={errorMessage(detail.error)} />}
      {detail.status === "ready" &&
        (detail.data.readOnly ? (
          <ErrorState message="Ez a munkalap archív, már nem szerkeszthető." />
        ) : (
          <JobFormFields key={detail.data.job.id} detail={detail.data} />
        ))}
    </>
  );
}
