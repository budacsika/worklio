"use client";

import { type FormEvent, useEffect, useRef, useState } from "react";
import { Check, CheckCheck, Clock3, MapPinCheck, Navigation, Send, Undo2, type LucideIcon } from "lucide-react";
import { type WorkerSignalInput } from "@/application/schemas";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import {
  DELAY_OPTIONS_MINUTES,
  MAX_DELAY_MINUTES,
  SIGNAL_UNDO_WINDOW_SECONDS,
  type WorkerSignal,
} from "@/domain/activity";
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
        "relative flex h-20 flex-col items-start justify-between rounded-xl border p-3 text-left text-[0.95rem] font-semibold transition outline-none active:scale-[0.98] focus-visible:ring-3 focus-visible:ring-ring/50 disabled:active:scale-100",
        state === "next" && "border-primary bg-primary text-primary-foreground",
        state === "done" && "border-secondary bg-secondary text-secondary-foreground",
        state === "idle" && "bg-card text-foreground",
        disabled && state === "idle" && "bg-muted text-muted-foreground",
      )}
    >
      <Icon className="size-6" aria-hidden />
      {label}
      {state === "done" && (
        <Check aria-hidden className="absolute top-3 right-3 size-5" />
      )}
    </button>
  );
}

interface PendingView {
  eventId: string;
  undoUntil: string;
  text: string;
}

function remainingMs(undoUntil: string): number {
  return Math.max(0, new Date(undoUntil).getTime() - Date.now());
}

/** A jelzés addig csak itt látszik, amíg a visszaszámlálás le nem jár. */
function UndoBar({
  pending,
  onUndo,
  onConfirm,
  onElapsed,
}: {
  pending: PendingView;
  onUndo: () => void;
  onConfirm: () => void;
  onElapsed: () => void;
}) {
  const [remaining, setRemaining] = useState(() => remainingMs(pending.undoUntil));
  const elapsedRef = useRef(onElapsed);

  useEffect(() => {
    elapsedRef.current = onElapsed;
  });

  useEffect(() => {
    const timer = setInterval(() => {
      const next = remainingMs(pending.undoUntil);
      setRemaining(next);
      if (next === 0) {
        clearInterval(timer);
        elapsedRef.current();
      }
    }, 200);
    return () => clearInterval(timer);
  }, [pending.undoUntil]);

  const seconds = Math.ceil(remaining / 1000);
  const share = Math.min(100, (remaining / (SIGNAL_UNDO_WINDOW_SECONDS * 1000)) * 100);

  return (
    <div
      data-testid="undo-bar"
      role="status"
      className="relative overflow-hidden rounded-xl bg-sidebar p-3.5 text-sidebar-foreground"
    >
      <p className="text-base font-semibold">{pending.text}</p>
      <p className="mb-3 text-xs opacity-75">
        {seconds > 0 ? `A többiek ${seconds} másodperc múlva kapják meg.` : "Rögzítés…"}
      </p>
      <div className="grid grid-cols-2 gap-2">
        <Button className="h-11 bg-white text-sidebar hover:bg-white/90" onClick={onUndo}>
          <Undo2 aria-hidden /> Visszavonás
        </Button>
        <Button
          variant="ghost"
          className="h-11 border-sidebar-border text-sidebar-foreground hover:bg-sidebar-accent hover:text-sidebar-foreground"
          onClick={onConfirm}
        >
          <Send aria-hidden /> Küldés most
        </Button>
      </div>
      <span
        aria-hidden
        className="absolute bottom-0 left-0 h-1 bg-sidebar-ring transition-[width] duration-200 ease-linear"
        style={{ width: `${share}%` }}
      />
    </div>
  );
}

export function QuickStatusBar({
  stage,
  pending,
  onSend,
  onUndo,
  onConfirm,
  onElapsed,
}: {
  stage: WorkerStage;
  pending: PendingView | null;
  onSend: (input: WorkerSignalInput) => Promise<void>;
  onUndo: (eventId: string) => Promise<void>;
  onConfirm: (eventId: string) => Promise<void>;
  onElapsed: () => Promise<unknown>;
}) {
  const [choosingDelay, setChoosingDelay] = useState(false);
  const [customMinutes, setCustomMinutes] = useState("");
  const allowed = allowedSignals(stage);
  const next = nextSignal(stage);

  async function send(input: WorkerSignalInput) {
    const result = await runAction(() => onSend(input));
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
      {pending && (
        <UndoBar
          key={pending.eventId}
          pending={pending}
          onUndo={() => void runAction(() => onUndo(pending.eventId), "Jelzés visszavonva.")}
          onConfirm={() => void runAction(() => onConfirm(pending.eventId), "Jelzés elküldve.")}
          onElapsed={() => void onElapsed().catch(() => undefined)}
        />
      )}
      <div className="grid grid-cols-2 gap-2.5">
        {TILES.map(({ signal, label, icon }) => (
          <Tile
            key={signal}
            label={label}
            icon={icon}
            state={signal === next && !pending ? "next" : isSignalDone(signal, stage) ? "done" : "idle"}
            disabled={pending !== null || !allowed.includes(signal)}
            expanded={signal === "delayed" ? choosingDelay : undefined}
            onClick={() =>
              signal === "delayed"
                ? setChoosingDelay((value) => !value)
                : void send({ signal, delayMinutes: null })
            }
          />
        ))}
      </div>

      {choosingDelay && !pending && allowed.includes("delayed") && (
        <div className="space-y-2.5 rounded-xl bg-muted p-3">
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
