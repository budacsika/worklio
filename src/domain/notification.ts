export const NOTIFICATION_TYPES = [
  "invitation",
  "comment",
  "attachment",
  "delay",
  "progress",
  "instruction",
  "instruction_updated",
  "status",
] as const;

export type NotificationType = (typeof NOTIFICATION_TYPES)[number];

export type NotificationStatus = "simulated" | "no_contact";

export interface Notification {
  id: string;
  companyId: string;
  jobId: string;
  type: NotificationType;
  recipientName: string;
  channel: "email";
  status: NotificationStatus;
  /** Csak általános szöveg: kapukód, kulcs vagy komment tartalma nem szerepelhet benne. */
  preview: string;
  createdAt: string;
}

export function notificationPreview(type: NotificationType, jobTitle: string): string {
  switch (type) {
    case "invitation":
      return `Meghívást kaptál a(z) „${jobTitle}” munkalaphoz.`;
    case "comment":
      return `Új komment érkezett a(z) „${jobTitle}” munkalapra.`;
    case "attachment":
      return `Új csatolmány került a(z) „${jobTitle}” munkalapra.`;
    case "delay":
      return `Késést jeleztek a(z) „${jobTitle}” munkánál.`;
    case "progress":
      return `Új jelzés érkezett a(z) „${jobTitle}” munkáról.`;
    case "instruction":
      return `Új helyszíni tudnivaló került a(z) „${jobTitle}” munkalapra.`;
    case "instruction_updated":
      return `Módosult egy helyszíni tudnivaló a(z) „${jobTitle}” munkalapon.`;
    case "status":
      return `Megváltozott a(z) „${jobTitle}” munka állapota.`;
  }
}
