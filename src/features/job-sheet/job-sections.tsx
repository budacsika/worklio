import { type ReactNode } from "react";
import { Clock3, MapPin, Timer, Users } from "lucide-react";
import { type SharedJobView } from "@/application/views";
import { ACTOR_ROLE_LABELS, type PublicParticipant } from "@/domain/participant";
import { type WorkerProgress, type WorkerStage } from "@/domain/worker-progress";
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
    <section className={cn("rounded-2xl border bg-card p-4", className)}>
      <div className="mb-3 flex items-center justify-between gap-2">
        <h2 className="text-base font-semibold">{title}</h2>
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
  on_the_way: "bg-primary",
  delayed: "bg-warning",
  arrived: "bg-success",
  finished: "bg-success",
};

const STAGE_DOT_ON_DARK: Record<WorkerStage, string> = {
  idle: "bg-zinc-400",
  on_the_way: "bg-[#7fb0f5]",
  delayed: "bg-[#f2b66d]",
  arrived: "bg-[#7fd1ae]",
  finished: "bg-[#7fd1ae]",
};

/** A szakemberek saját állapota. Ez nem a munkalap státusza. */
export function ProgressList({
  progress,
  timeZone,
  onDark,
}: {
  progress: WorkerProgress[];
  timeZone: string;
  onDark?: boolean;
}) {
  const active = progress.filter((item) => item.stage !== "idle");
  if (active.length === 0) return null;

  return (
    <ul data-testid="progress-banner" className="space-y-2">
      {active.map((item) => (
        <li key={item.participantId} className="flex items-start gap-2.5 text-sm">
          <span
            aria-hidden
            className={cn(
              "mt-1.5 size-2.5 shrink-0 rounded-full",
              (onDark ? STAGE_DOT_ON_DARK : STAGE_DOT)[item.stage],
            )}
          />
          <span className="min-w-0 flex-1 font-semibold">
            {progressText(item)}
            {item.expectedArrivalAt && (
              <span className="block text-xs font-normal opacity-80">
                Várható érkezés: {formatTime(item.expectedArrivalAt, timeZone)}
              </span>
            )}
          </span>
          {item.since && (
            <time className="shrink-0 text-xs font-normal opacity-75" dateTime={item.since}>
              {formatTime(item.since, timeZone)}
            </time>
          )}
        </li>
      ))}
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
