import { type ReactNode } from "react";
import { Clock3, KeyRound, MapPin, ParkingCircle, ShieldAlert, StickyNote, DoorOpen, Timer, Users } from "lucide-react";
import { type SharedJobView } from "@/application/views";
import { INSTRUCTION_CATEGORY_LABELS, type InstructionCategory, type JobInstruction } from "@/domain/job";
import { ACTOR_ROLE_LABELS, type PublicParticipant } from "@/domain/participant";
import { eventText } from "./event-text";
import { formatDateTime, formatRange, formatTime } from "@/lib/datetime";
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
    <section className={cn("rounded-xl border bg-card p-4", className)}>
      <div className="mb-3 flex items-center justify-between gap-2">
        <h2 className="text-sm font-semibold">{title}</h2>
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

export function DelayBanner({ view }: { view: SharedJobView }) {
  const { delay, company } = view;
  if (!delay) return null;
  return (
    <div
      data-testid="delay-banner"
      className="flex items-start gap-2 rounded-xl border border-amber-300 bg-amber-50 p-3 text-sm text-amber-950"
    >
      <Timer className="mt-0.5 size-4 shrink-0" aria-hidden />
      <p>
        <strong>{delay.actorName}:</strong> {eventText(delay.data)}
        <span className="block text-xs text-amber-900/80">
          Jelezve: {formatDateTime(delay.createdAt, company.timezone)}. Az eredeti időpont nem változott.
        </span>
      </p>
    </div>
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
              "flex gap-2.5 rounded-lg p-2.5 text-sm",
              safety ? "bg-rose-50 text-rose-950 ring-1 ring-rose-200 ring-inset" : "bg-muted",
            )}
          >
            <Icon className="mt-0.5 size-4 shrink-0" aria-hidden />
            <div>
              <p className="text-xs font-semibold">{INSTRUCTION_CATEGORY_LABELS[item.category]}</p>
              <p className="wrap-anywhere whitespace-pre-wrap">{item.text}</p>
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
        <li key={participant.id} className="inline-flex items-center gap-1.5 rounded-full bg-muted px-3 py-1 text-sm">
          <Users className="size-3.5 opacity-60" aria-hidden />
          {participant.displayName}
          <span className="text-xs text-muted-foreground">{ACTOR_ROLE_LABELS[participant.role]}</span>
        </li>
      ))}
    </ul>
  );
}
