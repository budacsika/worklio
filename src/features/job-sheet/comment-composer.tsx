"use client";

import { type FormEvent, type KeyboardEvent, useRef, useState } from "react";
import { Paperclip, Send } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { ATTACHMENT_MIME_TYPES } from "@/domain/activity";
import { runAction } from "@/features/shared/run-action";

export function CommentComposer({
  onSend,
  onAttach,
}: {
  onSend: (body: string) => Promise<void>;
  onAttach: (file: File) => Promise<void>;
}) {
  const [body, setBody] = useState("");
  const [busy, setBusy] = useState(false);
  const fileInput = useRef<HTMLInputElement>(null);

  async function send(event?: FormEvent) {
    event?.preventDefault();
    if (busy) return;
    setBusy(true);
    const result = await runAction(() => onSend(body));
    if (result.ok) setBody("");
    setBusy(false);
  }

  async function attach(file: File | undefined) {
    if (!file) return;
    setBusy(true);
    await runAction(() => onAttach(file), "Csatolmány hozzáadva.");
    setBusy(false);
    if (fileInput.current) fileInput.current.value = "";
  }

  function handleKeyDown(event: KeyboardEvent<HTMLTextAreaElement>) {
    if (event.key === "Enter" && (event.metaKey || event.ctrlKey)) void send();
  }

  return (
    <form onSubmit={(event) => void send(event)} className="space-y-1">
      <div className="flex items-end gap-2">
        <input
          ref={fileInput}
          type="file"
          className="sr-only"
          accept={ATTACHMENT_MIME_TYPES.join(",")}
          aria-label="Fájl csatolása"
          tabIndex={-1}
          onChange={(event) => void attach(event.target.files?.[0])}
        />
        <Button
          type="button"
          variant="outline"
          size="icon"
          className="size-11 shrink-0"
          aria-label="PDF vagy fotó csatolása"
          disabled={busy}
          onClick={() => fileInput.current?.click()}
        >
          <Paperclip aria-hidden />
        </Button>
        <Textarea
          value={body}
          onChange={(event) => setBody(event.target.value)}
          onKeyDown={handleKeyDown}
          placeholder="Írj üzenetet…"
          aria-label="Komment"
          rows={1}
          maxLength={2000}
          className="max-h-32 min-h-11 rounded-xl"
        />
        <Button type="submit" size="icon" className="size-11 shrink-0" aria-label="Küldés" disabled={busy || body.trim() === ""}>
          <Send aria-hidden />
        </Button>
      </div>
      <p className="px-1 text-xs text-muted-foreground">Amit ide írsz vagy csatolsz, a munkalap minden résztvevője látja.</p>
    </form>
  );
}
