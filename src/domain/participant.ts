export const PARTICIPANT_ROLES = ["customer", "worker"] as const;

export type ParticipantRole = (typeof PARTICIPANT_ROLES)[number];

export type ActorRole = ParticipantRole | "admin";

export const ACTOR_ROLE_LABELS: Record<ActorRole, string> = {
  admin: "Adminisztrátor",
  customer: "Ügyfél",
  worker: "Szakember",
};

export interface JobParticipant {
  id: string;
  companyId: string;
  jobId: string;
  displayName: string;
  role: ParticipantRole;
  /** Meghíváshoz használható, a többi résztvevőnek nem látszik. */
  contact: string | null;
  createdAt: string;
}

/** Ami a munkalapon minden résztvevőnek látszik. */
export type PublicParticipant = Pick<JobParticipant, "id" | "displayName" | "role">;

export function toPublicParticipant(participant: JobParticipant): PublicParticipant {
  return {
    id: participant.id,
    displayName: participant.displayName,
    role: participant.role,
  };
}
