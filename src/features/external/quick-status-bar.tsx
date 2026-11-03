"use client";

import { type FormEvent, useState } from "react";
import { Check, CheckCheck, Clock3, MapPinCheck, Navigation, type LucideIcon } from "lucide-react";
import { type WorkerSignalInput } from "@/application/schemas";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { DELAY_OPTIONS_MINUTES, MAX_DELAY_MINUTES, type WorkerSignal } from "@/domain/activity";
import {
  allowedSignals,
  isSignalDone,
  nextSignal,
  type WorkerStage,
} from "@/domain/worker-progress";
import { runAction } from "@/features/shared/run-action";
import { cn } from "@/lib/utils";

const TILES: Array<{ signal: WorkerSignal; label: string; icon: LucideIcon }> = [
  { signal: "on_the_way", label: "Úton vagyok", icon: Navigation },
  { signal: "arrived", label: "Megérkeztem", icon: MapPinCheck },
  { signal: "delayed", label: "Késem", icon: Clock3 },
  { signal: "finished", label: "Elkészültem", icon: CheckCheck },
];

function Tile({
  label,
  icon: Icon,
  state,
  disabled,
  expanded,
  onClick,
}: {
  label: string;
  icon: LucideIcon;
  state: "next" | "done" | "idle";
  disabled: boolean;
  expanded?: boolean;
  onClick: () => void;
}) {
  return (
    <button
      type="button"
      disabled={disabled}
      aria-expanded={expanded}
      data-state={state}
      onClick={onClick}
      className={cn(
        "relative flex h-22 flex-col items-start justify-between rounded-2xl p-3.5 text-left font-display text-base font-bold transition outline-none active:scale-[0.98] focus-visible:ring-3 focus-visible:ring-ring/50 disabled:active:scale-100",
        state === "next" && "bg-primary text-primary-foreground shadow-[0_8px_24px_-8px] shadow-primary",
        state === "done" && "bg-sidebar text-sidebar-foreground",
        state === "idle" && "bg-muted text-foreground",
        disabled && state === "idle" && "text-muted-foreground/70",
      )}
    >
      <Icon className="size-6" aria-hidden />
      {label}
      {state === "done" && (
        <Check aria-hidden className="absolute top-3 right-3 size-5 text-primary" />
      )}
    </button>
  );
}

export function QuickStatusBar({
  stage,
  onSend,
}: {
  stage: WorkerStage;
  onSend: (input: WorkerSignalInput) => Promise<void>;
}) {
  const [choosingDelay, setChoosingDelay] = useState(false);
  const [customMinutes, setCustomMinutes] = useState("");
  const allowed = allowedSignals(stage);
  const next = nextSignal(stage);

  async function send(input: WorkerSignalInput) {
    const result = await runAction(() => onSend(input), "Jelzés elküldve, a résztvevők értesültek.");
    if (result.ok) {
      setChoosingDelay(false);
      setCustomMinutes("");
    }
  }

  function sendCustom(event: FormEvent) {
    event.preventDefault();
    void send({ signal: "delayed", delayMinutes: Number(customMinutes) });
  }

  return (
    <div className="space-y-2.5">
      <div className="grid grid-cols-2 gap-2.5">
        {TILES.map(({ signal, label, icon }) => (
          <Tile
            key={signal}
            label={label}
            icon={icon}
            state={signal === next ? "next" : isSignalDone(signal, stage) ? "done" : "idle"}
            disabled={!allowed.includes(signal)}
            expanded={signal === "delayed" ? choosingDelay : undefined}
            onClick={() =>
              signal === "delayed"
                ? setChoosingDelay((value) => !value)
                : void send({ signal, delayMinutes: null })
            }
          />
        ))}
      </div>

      {choosingDelay && allowed.includes("delayed") && (
        <div className="space-y-2.5 rounded-2xl bg-muted p-3">
          <p className="text-sm font-semibold">Mennyit késel?</p>
          <div className="grid grid-cols-4 gap-2" role="group" aria-label="Késés mértéke">
            {DELAY_OPTIONS_MINUTES.map((minutes) => (
              <Button
                key={minutes}
                variant="outline"
                className="h-12 bg-card"
                onClick={() => void send({ signal: "delayed", delayMinutes: minutes })}
              >
                {minutes} perc
              </Button>
            ))}
          </div>
          <form onSubmit={sendCustom} noValidate className="flex gap-2">
            <Input
              type="number"
              inputMode="numeric"
              min={1}
              max={MAX_DELAY_MINUTES}
              value={customMinutes}
              onChange={(event) => setCustomMinutes(event.target.value)}
              aria-label="Egyedi késés percben"
              placeholder="Egyedi érték, perc"
              className="h-12 bg-card"
            />
            <Button type="submit" className="h-12 shrink-0 px-5" disabled={customMinutes === ""}>
              Jelzem
            </Button>
          </form>
        </div>
      )}

      {stage === "finished" && (
        <p className="text-xs text-muted-foreground">
          Jelezted, hogy befejezted a munkád. A munkalapot az adminisztrátor zárja le.
        </p>
      )}
    </div>
  );
}
