import { CircleSlash, Clock3, Link2Off, Lock, type LucideIcon } from "lucide-react";
import { Brand } from "@/components/layout/brand";
import { type AccessDenialReason } from "@/domain/errors";

const CONTENT: Record<AccessDenialReason, { icon: LucideIcon; title: string; body: string }> = {
  closed: {
    icon: Lock,
    title: "Ez a munkalap lezárult",
    body: "A munka befejeződött, a munkalap már nem érhető el ezen a linken.",
  },
  expired: {
    icon: Clock3,
    title: "Ez a link lejárt",
    body: "A munkalap hozzáférési ideje véget ért.",
  },
  revoked: {
    icon: Link2Off,
    title: "Ez a link már nem érvényes",
    body: "A linket visszavonták vagy újat adtak ki helyette.",
  },
  unavailable: {
    icon: CircleSlash,
    title: "A munkalap nem érhető el",
    body: "A link hibás, vagy a munkalap még nem nyitható meg.",
  },
};

/** Szándékosan nem mutat semmilyen munkaadatot. */
export function AccessDeniedScreen({ reason }: { reason: AccessDenialReason }) {
  const { icon: Icon, title, body } = CONTENT[reason];
  return (
    <main className="flex flex-1 flex-col p-6" data-testid="access-denied" data-reason={reason}>
      <Brand />
      <div className="mx-auto my-auto w-full max-w-md space-y-4 py-12">
        <span className="flex size-14 items-center justify-center rounded-full bg-secondary text-secondary-foreground">
          <Icon className="size-6.5" aria-hidden />
        </span>
        <h1 className="text-[1.75rem] leading-tight font-semibold">{title}</h1>
        <p className="text-muted-foreground">{body}</p>
        <p className="text-muted-foreground">Ha még szükséged van rá, kérj új linket a szolgáltatótól.</p>
      </div>
    </main>
  );
}
