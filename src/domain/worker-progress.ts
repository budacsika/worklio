import { isWorkerSignal, type JobEvent, type WorkerSignal } from "./activity";
import { type Job } from "./job";
import { type PublicParticipant } from "./participant";

export type WorkerStage = "idle" | WorkerSignal;

export interface WorkerProgress {
  participantId: string;
  displayName: string;
  stage: WorkerStage;
  since: string | null;
  delayMinutes: number | null;
  expectedArrivalAt: string | null;
}

/** Minden szakember saját állapota: egy munkán többen, eltérő időben is dolgozhatnak. */
export function workerProgress(
  workers: readonly PublicParticipant[],
  events: readonly JobEvent[],
): WorkerProgress[] {
  const ordered = [...events].sort((a, b) => a.createdAt.localeCompare(b.createdAt));

  return workers.map((worker) => {
    const progress: WorkerProgress = {
      participantId: worker.id,
      displayName: worker.displayName,
      stage: "idle",
      since: null,
      delayMinutes: null,
      expectedArrivalAt: null,
    };
    for (const event of ordered) {
      if (event.participantId !== worker.id || !isWorkerSignal(event.data)) continue;
      progress.stage = event.data.type;
      progress.since = event.createdAt;
      progress.delayMinutes = event.data.type === "delayed" ? event.data.delayMinutes : null;
      progress.expectedArrivalAt = event.data.type === "delayed" ? event.data.expectedArrivalAt : null;
    }
    return progress;
  });
}

const ALLOWED_SIGNALS: Record<WorkerStage, readonly WorkerSignal[]> = {
  idle: ["on_the_way", "arrived", "delayed"],
  on_the_way: ["arrived", "delayed"],
  delayed: ["arrived", "delayed"],
  arrived: ["finished"],
  // A befejezés csak a saját munkát jelzi, másik napon újra el lehet indulni.
  finished: ["on_the_way", "arrived"],
};

export function allowedSignals(stage: WorkerStage): readonly WorkerSignal[] {
  return ALLOWED_SIGNALS[stage];
}

export function nextSignal(stage: WorkerStage): WorkerSignal | null {
  switch (stage) {
    case "idle":
      return "on_the_way";
    case "on_the_way":
    case "delayed":
      return "arrived";
    case "arrived":
      return "finished";
    case "finished":
      return null;
  }
}

export function isSignalDone(signal: WorkerSignal, stage: WorkerStage): boolean {
  switch (signal) {
    case "on_the_way":
      return stage !== "idle";
    case "arrived":
      return stage === "arrived" || stage === "finished";
    case "finished":
      return stage === "finished";
    case "delayed":
      return false;
  }
}

/** A tervezett érkezéshez adódik a késés; ha az már elmúlt, a jelzés időpontjához. */
export function expectedArrivalAfterDelay(
  job: Pick<Job, "plannedStart" | "arrivalWindowStart">,
  delayMinutes: number,
  now: Date,
): string {
  const planned = new Date(job.arrivalWindowStart ?? job.plannedStart).getTime();
  return new Date(Math.max(planned, now.getTime()) + delayMinutes * 60_000).toISOString();
}

export function allWorkersFinished(progress: readonly WorkerProgress[]): boolean {
  return progress.length > 0 && progress.every((item) => item.stage === "finished");
}
