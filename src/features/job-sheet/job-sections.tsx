import { type ReactNode } from "react";
import { Clock3, KeyRound, MapPin, ParkingCircle, ShieldAlert, StickyNote, DoorOpen, Timer, Users } from "lucide-react";
import { type SharedJobView } from "@/application/views";
import { INSTRUCTION_CATEGORY_LABELS, type InstructionCategory, type JobInstruction } from "@/domain/job";
import { ACTOR_ROLE_LABELS, type PublicParticipant } from "@/domain/participant";
import { type WorkerStage } from "@/domain/worker-progress";
import { progressText } from "./event-text";
import { formatRange, formatTime } from "@/lib/datetime";
import { cn } from "@/lib/utils";

export function Section({
  title,
  action,
  children,
  className,
}: {
  title: string;
  action?: ReactNode;
  children: ReactNode;
  className?: string;
}) {
  return (
    <section className={cn("rounded-2xl bg-card p-4 ring-1 ring-foreground/6 md:p-5", className)}>
      <div className="mb-3 flex items-center justify-between gap-2">
        <h2 className="font-display text-lg font-bold tracking-tight">{title}</h2>
        {action}
      </div>
      {children}
    </section>
  );
}

export function JobFacts({ view }: { view: SharedJobView }) {
  const { job, company } = view;
  const timeZone = company.timezone;

  return (
    <dl className="space-y-1.5 text-sm">
      <div className="flex gap-2">
        <dt className="sr-only">Időpont</dt>
        <Clock3 className="mt-0.5 size-4 shrink-0 opacity-70" aria-hidden />
        <dd>{formatRange(job.plannedStart, job.plannedEnd, timeZone)}</dd>
      </div>
      {job.arrivalWindowStart && job.arrivalWindowEnd && (
        <div className="flex gap-2">
          <dt className="sr-only">Érkezési sáv</dt>
          <Timer className="mt-0.5 size-4 shrink-0 opacity-70" aria-hidden />
          <dd>
            Érkezés: {formatTime(job.arrivalWindowStart, timeZone)}–
            {formatTime(job.arrivalWindowEnd, timeZone)}
          </dd>
        </div>
      )}
      <div className="flex gap-2">
        <dt className="sr-only">Helyszín</dt>
        <MapPin className="mt-0.5 size-4 shrink-0 opacity-70" aria-hidden />
        <dd>{job.address}</dd>
      </div>
    </dl>
  );
}

const STAGE_DOT: Record<WorkerStage, string> = {
  idle: "bg-zinc-400",
  on_the_way: "bg-violet-600 pulse-dot text-violet-600",
  delayed: "bg-rose-600 pulse-dot text-rose-600",
  arrived: "bg-emerald-600",
  finished: "bg-primary-foreground",
};

/** A szakemberek saját állapota. Ez nem a munkalap státusza. */
export function ProgressBanner({ view }: { view: SharedJobView }) {
  const active = view.progress.filter((item) => item.stage !== "idle");
  if (active.length === 0) return null;
  const timeZone = view.company.timezone;

  return (
    <ul data-testid="progress-banner" className="space-y-1.5 rounded-2xl bg-primary p-3.5 text-primary-foreground">
      {active.map((item) => (
        <li key={item.participantId} className="flex items-center gap-2.5 text-sm">
          <span aria-hidden className={cn("size-2.5 shrink-0 rounded-full", STAGE_DOT[item.stage])} />
          <span className="min-w-0 flex-1 font-semibold">
            {progressText(item)}
            {item.expectedArrivalAt && (
              <span className="block text-xs font-medium opacity-80">
                Várható érkezés: {formatTime(item.expectedArrivalAt, timeZone)}. Az eredeti időpont nem változott.
              </span>
            )}
          </span>
          {item.since && (
            <time className="shrink-0 text-xs font-medium opacity-70" dateTime={item.since}>
              {formatTime(item.since, timeZone)}
            </time>
          )}
        </li>
      ))}
    </ul>
  );
}

const CATEGORY_ICONS: Record<InstructionCategory, typeof KeyRound> = {
  access: DoorOpen,
  keys: KeyRound,
  safety: ShieldAlert,
  parking: ParkingCircle,
  other: StickyNote,
};

export function InstructionList({ instructions }: { instructions: JobInstruction[] }) {
  if (instructions.length === 0) {
    return <p className="text-sm text-muted-foreground">Nincs kiemelt tudnivaló.</p>;
  }
  const ordered = [...instructions].sort(
    (a, b) => Number(b.category === "safety") - Number(a.category === "safety"),
  );
  return (
    <ul className="space-y-2">
      {ordered.map((item) => {
        const Icon = CATEGORY_ICONS[item.category];
        const safety = item.category === "safety";
        return (
          <li
            key={item.id}
            className={cn(
              "flex gap-3 rounded-xl p-3 text-sm",
              safety ? "bg-rose-600 text-white" : "bg-muted",
            )}
          >
            <Icon className="mt-0.5 size-5 shrink-0" aria-hidden />
            <div className="min-w-0">
              <p className="text-xs font-bold tracking-wide uppercase opacity-80">
                {INSTRUCTION_CATEGORY_LABELS[item.category]}
              </p>
              <p className="font-medium wrap-anywhere whitespace-pre-wrap">{item.text}</p>
              {item.addedByRole !== "admin" && (
                <p className="mt-0.5 text-xs opacity-75">
                  {item.addedByName} ({ACTOR_ROLE_LABELS[item.addedByRole]}) adta hozzá
                </p>
              )}
            </div>
          </li>
        );
      })}
    </ul>
  );
}

export function ParticipantChips({ participants }: { participants: PublicParticipant[] }) {
  if (participants.length === 0) {
    return <p className="text-sm text-muted-foreground">Még nincs résztvevő.</p>;
  }
  return (
    <ul className="flex flex-wrap gap-2">
      {participants.map((participant) => (
        <li key={participant.id} className="inline-flex items-center gap-1.5 rounded-full bg-muted px-3 py-1.5 text-sm font-medium">
          <Users className="size-3.5 opacity-60" aria-hidden />
          {participant.displayName}
          <span className="text-xs font-normal text-muted-foreground">{ACTOR_ROLE_LABELS[participant.role]}</span>
        </li>
      ))}
    </ul>
  );
}
