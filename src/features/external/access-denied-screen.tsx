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
    <main
      className="flex flex-1 flex-col justify-between bg-sidebar p-6 text-sidebar-foreground"
      data-testid="access-denied"
      data-reason={reason}
    >
      <Brand />
      <div className="mx-auto w-full max-w-md py-12">
        <Icon className="mb-6 size-12 text-primary" aria-hidden />
        <h1 className="font-display text-4xl leading-tight font-extrabold tracking-tight">{title}</h1>
        <p className="mt-3 opacity-80">{body}</p>
        <p className="mt-3 opacity-80">Ha még szükséged van rá, kérj új linket a szolgáltatótól.</p>
      </div>
      <span />
    </main>
  );
}
