"use client";

import { type FormEvent, useState } from "react";
import { Plus, ShieldAlert } from "lucide-react";
import { type InstructionInput } from "@/application/schemas";
import { Field, NativeSelect } from "@/components/form-controls";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { AppError } from "@/domain/errors";
import {
  INSTRUCTION_CATEGORIES,
  INSTRUCTION_CATEGORY_LABELS,
  type InstructionCategory,
} from "@/domain/job";
import { runAction } from "@/features/shared/run-action";

export function InstructionForm({
  initial,
  submitLabel,
  successMessage,
  onSubmit,
  onCancel,
}: {
  initial?: InstructionInput;
  submitLabel: string;
  successMessage: string;
  onSubmit: (input: InstructionInput) => Promise<void>;
  onCancel: () => void;
}) {
  const [category, setCategory] = useState<InstructionCategory>(initial?.category ?? "access");
  const [text, setText] = useState(initial?.text ?? "");
  const [error, setError] = useState<string>();

  async function submit(event: FormEvent) {
    event.preventDefault();
    setError(undefined);
    const result = await runAction(() => onSubmit({ category, text }), successMessage);
    if (result.ok) onCancel();
    else if (result.error instanceof AppError) setError(result.error.fieldErrors?.text);
  }

  return (
    <form
      onSubmit={(event) => void submit(event)}
      noValidate
      className="space-y-3 rounded-xl bg-muted p-3 text-foreground"
    >
      <p className="flex items-start gap-2 text-xs font-medium">
        <ShieldAlert className="mt-px size-4 shrink-0" aria-hidden />
        A munkalap minden résztvevője látni fogja, a kapukódot és a kulcs helyét is.
      </p>
      <Field id="instruction-category" label="Kategória">
        <NativeSelect
          id="instruction-category"
          value={category}
          onChange={(event) => setCategory(event.target.value as InstructionCategory)}
        >
          {INSTRUCTION_CATEGORIES.map((value) => (
            <option key={value} value={value}>
              {INSTRUCTION_CATEGORY_LABELS[value]}
            </option>
          ))}
        </NativeSelect>
      </Field>
      <Field id="instruction-text" label="Tudnivaló" error={error}>
        <Textarea
          id="instruction-text"
          rows={2}
          maxLength={500}
          value={text}
          onChange={(event) => setText(event.target.value)}
          placeholder="Például: a csengő nem működik, hívjatok telefonon."
          className="bg-card"
        />
      </Field>
      <div className="flex gap-2">
        <Button type="submit" className="h-11 flex-1 md:h-9 md:flex-none">
          {submitLabel}
        </Button>
        <Button type="button" variant="ghost" className="h-11 md:h-9" onClick={onCancel}>
          Mégse
        </Button>
      </div>
    </form>
  );
}

/** Helyszíni tudnivaló utólagos felvétele: a munkafelvevő nem mindig ismeri ezeket. */
export function InstructionComposer({ onAdd }: { onAdd: (input: InstructionInput) => Promise<void> }) {
  const [open, setOpen] = useState(false);

  if (!open) {
    return (
      <Button variant="secondary" className="mt-3 h-11 w-full md:h-9 md:w-auto" onClick={() => setOpen(true)}>
        <Plus aria-hidden /> Tudnivaló hozzáadása
      </Button>
    );
  }

  return (
    <div className="mt-3">
      <InstructionForm
        submitLabel="Hozzáadás"
        successMessage="Tudnivaló hozzáadva."
        onSubmit={onAdd}
        onCancel={() => setOpen(false)}
      />
    </div>
  );
}
