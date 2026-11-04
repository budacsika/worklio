import { Check } from "lucide-react";
import { type ExternalSheetView } from "@/application/views";
import { Brand, DemoBadge } from "@/components/layout/brand";
import { ACTOR_ROLE_LABELS } from "@/domain/participant";
import { mostRelevantProgress, stepOf, type WorkerProgress, type WorkerStage } from "@/domain/worker-progress";
import { progressText } from "@/features/job-sheet/event-text";
import { formatDate, formatTime } from "@/lib/datetime";
import { cn } from "@/lib/utils";

interface Headline {
  kicker: string;
  title: string;
  subtitle: string;
  stage: WorkerStage;
}

function workerHeadline(view: ExternalSheetView): Headline {
  const { ownProgress: own, job, company, pendingSignal } = view;
  const planned = formatTime(job.arrivalWindowStart ?? job.plannedStart, company.timezone);
  const subtitle = pendingSignal ? "Még visszavonhatod" : undefined;

  switch (own.stage) {
    case "idle":
      return {
        kicker: "Következő lépés",
        title: `Tervezett érkezés: ${planned}`,
        subtitle: "Jelezd, ha elindultál",
        stage: own.stage,
      };
    case "on_the_way":
      return { kicker: "Most", title: "Úton vagy", subtitle: subtitle ?? `Tervezett érkezés: ${planned}`, stage: own.stage };
    case "delayed":
      return {
        kicker: "Most",
        title: `Várható érkezés: ${own.expectedArrivalAt ? formatTime(own.expectedArrivalAt, company.timezone) : planned}`,
        subtitle: subtitle ?? `${own.delayMinutes} perc késést jeleztél`,
        stage: own.stage,
      };
    case "arrived":
      return {
        kicker: "Most",
        title: "Megérkeztél a helyszínre",
        subtitle: subtitle ?? "Jelezd, ha elkészültél",
        stage: own.stage,
      };
    case "finished":
      return {
        kicker: "Most",
        title: "Befejezted a munkád",
        subtitle: subtitle ?? "A munkalapot az adminisztrátor zárja le",
        stage: own.stage,
      };
  }
}

function customerTitle(item: WorkerProgress, timeZone: string): string {
  if (item.stage === "delayed" && item.expectedArrivalAt) {
    return `${item.displayName} ${formatTime(item.expectedArrivalAt, timeZone)}-kor érkezik`;
  }
  return progressText(item);
}

function customerHeadline(view: ExternalSheetView): Headline {
  const { progress, job, company } = view;
  const main = mostRelevantProgress(progress);
  if (!main) {
    return {
      kicker: "Tervezett érkezés",
      title: formatTime(job.arrivalWindowStart ?? job.plannedStart, company.timezone),
      subtitle: formatDate(job.plannedStart, company.timezone),
      stage: "idle",
    };
  }
  const others = progress.filter((item) => item.stage !== "idle" && item.participantId !== main.participantId);
  return {
    kicker: "A szakemberek állapota",
    title: customerTitle(main, company.timezone),
    subtitle: others.length > 0 ? others.map(progressText).join(", ") : "Itt követheted, mikor érkeznek",
    stage: main.stage,
  };
}

const STEPS = ["Úton", "Megérkezett", "Kész"];

function Stepper({ stage }: { stage: WorkerStage }) {
  const done = stepOf(stage);
  return (
    <ol className="flex items-start" aria-label="A munka lépései">
      {STEPS.map((label, index) => {
        const reached = index < done;
        return (
          <li key={label} className={cn("flex items-start", index > 0 && "flex-1")}>
            {index > 0 && (
              <span aria-hidden className={cn("mt-2.5 h-0.5 flex-1", reached ? "bg-white" : "bg-white/40")} />
            )}
            <span className="flex w-21 flex-col items-center gap-1.5 text-xs font-semibold">
              <span
                className={cn(
                  "flex size-5.5 items-center justify-center rounded-full border-2",
                  reached ? "border-white bg-white text-sidebar" : "border-white/55",
                )}
              >
                {reached && <Check className="size-3.5" strokeWidth={3} aria-hidden />}
              </span>
              {label}
            </span>
          </li>
        );
      })}
    </ol>
  );
}

/** A mobil fő üzenete: mi történik most. A munka adatai alatta, a felcsúszó lapon vannak. */
export function LiveHero({ view }: { view: ExternalSheetView }) {
  const { me } = view;
  const headline = me.role === "worker" ? workerHeadline(view) : customerHeadline(view);

  return (
    <header className="bg-sidebar px-4 pt-4 pb-10 text-sidebar-foreground">
      <div className="mx-auto flex max-w-xl flex-col gap-4">
        <div className="flex items-center justify-between gap-2">
          <span className="flex items-center gap-2">
            <Brand />
            <DemoBadge />
          </span>
          <span className="text-[0.8rem] opacity-85" data-testid="viewer">
            {me.displayName} ({ACTOR_ROLE_LABELS[me.role]}) nézete
          </span>
        </div>
        <div className="space-y-1">
          <p className="text-sm opacity-85">{headline.kicker}</p>
          <p className="text-[1.75rem] leading-tight font-bold tracking-tight wrap-anywhere" data-testid="live-title">
            {headline.title}
          </p>
          <p className="text-sm opacity-90">{headline.subtitle}</p>
        </div>
        <Stepper stage={headline.stage} />
      </div>
    </header>
  );
}
