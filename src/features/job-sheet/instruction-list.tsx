"use client";

import { useState } from "react";
import { DoorOpen, KeyRound, ParkingCircle, Pencil, ShieldAlert, StickyNote } from "lucide-react";
import { type InstructionInput } from "@/application/schemas";
import { Button } from "@/components/ui/button";
import {
  INSTRUCTION_CATEGORY_LABELS,
  type InstructionCategory,
  type JobInstruction,
} from "@/domain/job";
import { ACTOR_ROLE_LABELS } from "@/domain/participant";
import { formatDateTime } from "@/lib/datetime";
import { cn } from "@/lib/utils";
import { InstructionForm } from "./instruction-composer";

const CATEGORY_ICONS: Record<InstructionCategory, typeof KeyRound> = {
  access: DoorOpen,
  keys: KeyRound,
  safety: ShieldAlert,
  parking: ParkingCircle,
  other: StickyNote,
};

export function InstructionList({
  instructions,
  timeZone,
  canEdit,
  onUpdate,
}: {
  instructions: JobInstruction[];
  timeZone: string;
  canEdit?: (instruction: JobInstruction) => boolean;
  onUpdate?: (instructionId: string, input: InstructionInput) => Promise<void>;
}) {
  const [editingId, setEditingId] = useState<string | null>(null);

  if (instructions.length === 0) {
    return <p className="text-sm text-muted-foreground">Nincs kiemelt tudnivaló.</p>;
  }

  const ordered = [...instructions].sort(
    (a, b) => Number(b.category === "safety") - Number(a.category === "safety"),
  );

  return (
    <ul className="space-y-2" data-testid="instructions">
      {ordered.map((item) => {
        if (item.id === editingId && onUpdate) {
          return (
            <li key={item.id}>
              <InstructionForm
                initial={{ category: item.category, text: item.text }}
                submitLabel="Mentés"
                successMessage="Tudnivaló módosítva, a résztvevők értesültek."
                onSubmit={(input) => onUpdate(item.id, input)}
                onCancel={() => setEditingId(null)}
              />
            </li>
          );
        }

        const Icon = CATEGORY_ICONS[item.category];
        const safety = item.category === "safety";
        return (
          <li
            key={item.id}
            className={cn("flex gap-3 rounded-xl p-3 text-sm", safety ? "bg-rose-600 text-white" : "bg-muted")}
          >
            <Icon className="mt-0.5 size-5 shrink-0" aria-hidden />
            <div className="min-w-0 flex-1">
              <p className="text-xs font-bold tracking-wide uppercase opacity-80">
                {INSTRUCTION_CATEGORY_LABELS[item.category]}
              </p>
              <p className="font-medium wrap-anywhere whitespace-pre-wrap">{item.text}</p>
              {(item.addedByRole !== "admin" || item.updatedAt) && (
                <p className="mt-0.5 text-xs opacity-75">
                  {item.addedByRole !== "admin" &&
                    `${item.addedByName} (${ACTOR_ROLE_LABELS[item.addedByRole]}) adta hozzá`}
                  {item.addedByRole !== "admin" && item.updatedAt && " · "}
                  {item.updatedAt && `Módosítva: ${formatDateTime(item.updatedAt, timeZone)}`}
                </p>
              )}
            </div>
            {onUpdate && canEdit?.(item) && (
              <Button
                variant="ghost"
                size="icon"
                className="-mt-1 -mr-1 size-10 shrink-0 hover:bg-black/10 hover:text-current"
                aria-label="Tudnivaló szerkesztése"
                onClick={() => setEditingId(item.id)}
              >
                <Pencil aria-hidden />
              </Button>
            )}
          </li>
        );
      })}
    </ul>
  );
}
