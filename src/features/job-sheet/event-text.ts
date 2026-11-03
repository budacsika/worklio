import { type JobEventData } from "@/domain/activity";
import { INSTRUCTION_CATEGORY_LABELS, JOB_STATUS_LABELS } from "@/domain/job";
import { type WorkerProgress } from "@/domain/worker-progress";
import { formatTime } from "@/lib/datetime";

export function eventText(data: JobEventData, actorName: string, timeZone: string): string {
  switch (data.type) {
    case "job_created":
      return "Munkalap létrehozva";
    case "job_updated":
      return "A munkalap adatai módosultak";
    case "status_changed":
      return `Állapot: ${JOB_STATUS_LABELS[data.from]} → ${JOB_STATUS_LABELS[data.to]}`;
    case "on_the_way":
      return `${actorName} úton van`;
    case "arrived":
      return `${actorName} megérkezett`;
    case "delayed":
      return data.expectedArrivalAt
        ? `${actorName} ${data.delayMinutes} percet késik, várható érkezés: ${formatTime(data.expectedArrivalAt, timeZone)}`
        : `${actorName} ${data.delayMinutes} percet késik`;
    case "finished":
      return `${actorName} befejezte a munkáját`;
    case "attachment_added":
      return `Csatolmány hozzáadva: ${data.fileName}`;
    case "instruction_added":
      return `${actorName} új tudnivalót adott hozzá (${INSTRUCTION_CATEGORY_LABELS[data.category]})`;
    case "instruction_updated":
      return `${actorName} módosított egy tudnivalót (${INSTRUCTION_CATEGORY_LABELS[data.category]})`;
    case "participant_added":
      return `${data.displayName} csatlakozott a munkalaphoz`;
    case "participant_removed":
      return `${data.displayName} már nem résztvevő`;
    case "link_issued":
      return `Új hozzáférési link: ${data.displayName}`;
    case "link_revoked":
      return `Link visszavonva: ${data.displayName}`;
  }
}

export function progressText(progress: WorkerProgress): string {
  switch (progress.stage) {
    case "idle":
      return `${progress.displayName} még nem jelzett`;
    case "on_the_way":
      return `${progress.displayName} úton van`;
    case "delayed":
      return `${progress.displayName} ${progress.delayMinutes} percet késik`;
    case "arrived":
      return `${progress.displayName} megérkezett`;
    case "finished":
      return `${progress.displayName} befejezte a munkáját`;
  }
}
