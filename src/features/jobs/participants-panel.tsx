"use client";

import { type FormEvent, useState } from "react";
import { Check, Copy, ExternalLink, Link2, Link2Off, Trash2, UserPlus } from "lucide-react";
import { type AdminJobDetail, type AdminParticipantView } from "@/application/views";
import { ConfirmButton } from "@/components/confirm-button";
import { DemoBadge } from "@/components/layout/brand";
import { Field, NativeSelect } from "@/components/form-controls";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { AppError } from "@/domain/errors";
import { type LinkState } from "@/domain/access";
import { ACTOR_ROLE_LABELS, type ParticipantRole } from "@/domain/participant";
import { runAction } from "@/features/shared/run-action";
import { getApi } from "@/lib/api";
import { cn } from "@/lib/utils";

const LINK_STATE: Record<LinkState, { label: string; className: string }> = {
  none: { label: "Nincs link", className: "bg-muted text-muted-foreground" },
  active: { label: "Aktív link", className: "bg-secondary text-secondary-foreground" },
  revoked: { label: "Visszavonva", className: "bg-rose-100 text-rose-900" },
};

function LinkDialog({ issued, onClose }: { issued: { url: string; name: string } | null; onClose: () => void }) {
  const [copied, setCopied] = useState(false);

  async function copy() {
    if (!issued) return;
    const result = await runAction(() => navigator.clipboard.writeText(issued.url));
    if (result.ok) setCopied(true);
  }

  function openMobile() {
    if (!issued) return;
    // A popup keskeny ablaka a mobilnézetet mutatja, ugyanabban a böngészőben.
    window.open(issued.url, "_blank", "popup,width=400,height=820");
  }

  return (
    <Dialog
      open={issued !== null}
      onOpenChange={(open) => {
        if (!open) {
          setCopied(false);
          onClose();
        }
      }}
    >
      <DialogContent>
        <DialogHeader>
          <DialogTitle>Hozzáférési link: {issued?.name}</DialogTitle>
          <DialogDescription>
            Másold ki most: a rendszer csak a lenyomatát őrzi meg, később csak új link kérhető.
          </DialogDescription>
        </DialogHeader>
        <Input readOnly value={issued?.url ?? ""} aria-label="Hozzáférési link" data-testid="issued-link" onFocus={(event) => event.target.select()} />
        <p className="text-xs text-muted-foreground">
          Akinél a link van, hozzáfér a munkalaphoz. <DemoBadge className="mx-0.5" /> A link csak szimuláció, és csak ebben a
          böngészőben működik.
        </p>
        <div className="flex flex-wrap gap-2">
          <Button className="h-11 md:h-9" onClick={() => void copy()}>
            {copied ? <Check aria-hidden /> : <Copy aria-hidden />}
            {copied ? "Kimásolva" : "Link másolása"}
          </Button>
          <Button variant="outline" className="h-11 md:h-9" onClick={openMobile}>
            <ExternalLink aria-hidden /> Megnyitás mobilnézetben
          </Button>
        </div>
      </DialogContent>
    </Dialog>
  );
}

function ParticipantRow({
  participant,
  readOnly,
  onIssue,
}: {
  participant: AdminParticipantView;
  readOnly: boolean;
  onIssue: (participant: AdminParticipantView) => void;
}) {
  const api = getApi().admin;
  const state = LINK_STATE[participant.linkState];

  return (
    <li className="py-3 first:pt-0 last:pb-0" data-testid="participant-row">
      <div className="flex items-start justify-between gap-2">
        <div className="min-w-0">
          <p className="truncate text-sm font-medium">{participant.displayName}</p>
          <p className="truncate text-xs text-muted-foreground">
            {ACTOR_ROLE_LABELS[participant.role]}
            {participant.contact && ` · ${participant.contact}`}
          </p>
        </div>
        <span className={cn("shrink-0 rounded-full px-2.5 py-1 text-xs font-semibold", state.className)}>{state.label}</span>
      </div>
      {!readOnly && (
        <div className="mt-2 flex flex-wrap gap-1.5">
          {participant.linkState === "active" ? (
            <ConfirmButton
              variant="outline"
              size="sm"
              className="h-9 md:h-7"
              dialogTitle="Új linket adsz ki?"
              description={`${participant.displayName} jelenlegi linkje azonnal megszűnik.`}
              confirmLabel="Új link"
              onConfirm={() => onIssue(participant)}
            >
              <Link2 aria-hidden /> Új link
            </ConfirmButton>
          ) : (
            <Button variant="outline" size="sm" className="h-9 md:h-7" onClick={() => onIssue(participant)}>
              <Link2 aria-hidden /> Link létrehozása
            </Button>
          )}
          {participant.linkState === "active" && (
            <ConfirmButton
              variant="outline"
              size="sm"
              className="h-9 md:h-7"
              dialogTitle="Visszavonod a linket?"
              description={`${participant.displayName} többé nem éri el a munkalapot ezzel a linkkel.`}
              confirmLabel="Visszavonás"
              destructive
              onConfirm={async () => {
                await runAction(() => api.revokeLink(participant.id), "Link visszavonva.");
              }}
            >
              <Link2Off aria-hidden /> Visszavonás
            </ConfirmButton>
          )}
          <ConfirmButton
            variant="ghost"
            size="icon-sm"
            className="size-9 md:size-7"
            aria-label={`${participant.displayName} eltávolítása`}
            dialogTitle="Eltávolítod a résztvevőt?"
            description="A linkje megszűnik. A korábbi kommentjei megmaradnak a munkalapon."
            confirmLabel="Eltávolítás"
            destructive
            onConfirm={async () => {
              await runAction(() => api.removeParticipant(participant.id), "Résztvevő eltávolítva.");
            }}
          >
            <Trash2 aria-hidden />
          </ConfirmButton>
        </div>
      )}
    </li>
  );
}

function AddParticipantForm({ jobId }: { jobId: string }) {
  const [displayName, setDisplayName] = useState("");
  const [role, setRole] = useState<ParticipantRole>("customer");
  const [contact, setContact] = useState("");
  const [errors, setErrors] = useState<Record<string, string>>({});

  async function submit(event: FormEvent) {
    event.preventDefault();
    setErrors({});
    const result = await runAction(
      () => getApi().admin.addParticipant(jobId, { displayName, role, contact }),
      "Résztvevő hozzáadva.",
    );
    if (result.ok) {
      setDisplayName("");
      setContact("");
    } else if (result.error instanceof AppError && result.error.fieldErrors) {
      setErrors(result.error.fieldErrors);
    }
  }

  return (
    <form onSubmit={(event) => void submit(event)} noValidate className="mt-4 space-y-3 border-t pt-4">
      <Field id="participant-name" label="Megjelenített név" hint="Elég a keresztnév vagy rövidítés, például B. Attila." error={errors.displayName}>
        <Input id="participant-name" value={displayName} onChange={(event) => setDisplayName(event.target.value)} className="h-10 md:h-9" />
      </Field>
      <div className="grid grid-cols-2 gap-2">
        <Field id="participant-role" label="Szerep">
          <NativeSelect id="participant-role" value={role} onChange={(event) => setRole(event.target.value as ParticipantRole)}>
            <option value="customer">{ACTOR_ROLE_LABELS.customer}</option>
            <option value="worker">{ACTOR_ROLE_LABELS.worker}</option>
          </NativeSelect>
        </Field>
        <Field id="participant-contact" label="Elérhetőség" error={errors.contact}>
          <Input id="participant-contact" value={contact} onChange={(event) => setContact(event.target.value)} placeholder="Nem kötelező" className="h-10 md:h-9" />
        </Field>
      </div>
      <Button type="submit" variant="secondary" className="h-11 w-full md:h-9">
        <UserPlus aria-hidden /> Résztvevő hozzáadása
      </Button>
    </form>
  );
}

export function ParticipantsPanel({ detail }: { detail: AdminJobDetail }) {
  const [issued, setIssued] = useState<{ url: string; name: string } | null>(null);

  async function issue(participant: AdminParticipantView) {
    const result = await runAction(() => getApi().admin.issueLink(participant.id));
    if (result.ok) {
      setIssued({ url: `${window.location.origin}${result.value.path}`, name: participant.displayName });
    }
  }

  return (
    <>
      {detail.adminParticipants.length === 0 ? (
        <p className="text-sm text-muted-foreground">Még nincs résztvevő.</p>
      ) : (
        <ul className="divide-y">
          {detail.adminParticipants.map((participant) => (
            <ParticipantRow
              key={participant.id}
              participant={participant}
              readOnly={detail.readOnly}
              onIssue={(item) => void issue(item)}
            />
          ))}
        </ul>
      )}
      {detail.job.status === "draft" && detail.adminParticipants.length > 0 && (
        <p className="mt-3 rounded-xl bg-muted p-2.5 text-xs font-medium">
          Vázlat állapotban a linkek még nem nyitják meg a munkalapot. Tedd közzé a munkát.
        </p>
      )}
      {!detail.readOnly && <AddParticipantForm jobId={detail.job.id} />}
      <LinkDialog issued={issued} onClose={() => setIssued(null)} />
    </>
  );
}
