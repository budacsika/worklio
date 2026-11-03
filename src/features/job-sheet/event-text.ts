import { type JobEventData, quickStatusText } from "@/domain/activity";
import { JOB_STATUS_LABELS } from "@/domain/job";

export function eventText(data: JobEventData): string {
  switch (data.type) {
    case "job_created":
      return "Munkalap létrehozva";
    case "job_updated":
      return "A munkalap adatai módosultak";
    case "status_changed":
      return `Állapot: ${JOB_STATUS_LABELS[data.from]} → ${JOB_STATUS_LABELS[data.to]}`;
    case "quick_status":
      return quickStatusText(data.kind, data.delayMinutes);
    case "attachment_added":
      return `Csatolmány hozzáadva: ${data.fileName}`;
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
