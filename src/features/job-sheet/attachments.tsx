"use client";

import { useEffect, useState } from "react";
import { Download, FileText, Image as ImageIcon } from "lucide-react";
import { type FileDownload } from "@/application/views";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { type Attachment } from "@/domain/activity";
import { ACTOR_ROLE_LABELS } from "@/domain/participant";
import { formatDateTime } from "@/lib/datetime";
import { formatFileSize } from "@/lib/format";
import { runAction } from "@/features/shared/run-action";

interface OpenedFile extends FileDownload {
  url: string;
}

export function AttachmentList({
  attachments,
  timeZone,
  loadFile,
}: {
  attachments: Attachment[];
  timeZone: string;
  loadFile: (attachmentId: string) => Promise<FileDownload>;
}) {
  const [opened, setOpened] = useState<OpenedFile | null>(null);

  useEffect(() => {
    if (!opened) return;
    return () => URL.revokeObjectURL(opened.url);
  }, [opened]);

  async function open(attachmentId: string) {
    const result = await runAction(() => loadFile(attachmentId));
    if (result.ok) setOpened({ ...result.value, url: URL.createObjectURL(result.value.blob) });
  }

  if (attachments.length === 0) {
    return <p className="text-sm text-muted-foreground">Még nincs csatolmány.</p>;
  }

  return (
    <>
      <ul className="divide-y" data-testid="attachments">
        {attachments.map((attachment) => {
          const Icon = attachment.mimeType === "application/pdf" ? FileText : ImageIcon;
          return (
            <li key={attachment.id}>
              <button
                type="button"
                onClick={() => void open(attachment.id)}
                className="flex min-h-12 w-full items-center gap-3 rounded-md py-2 text-left outline-none hover:bg-muted/60 focus-visible:ring-3 focus-visible:ring-ring/50"
              >
                <Icon className="size-5 shrink-0 text-muted-foreground" aria-hidden />
                <span className="min-w-0 flex-1">
                  <span className="block truncate text-sm font-medium">{attachment.fileName}</span>
                  <span className="block text-xs text-muted-foreground">
                    {attachment.uploaderName} ({ACTOR_ROLE_LABELS[attachment.uploaderRole]}) ·{" "}
                    {formatFileSize(attachment.size)} · {formatDateTime(attachment.createdAt, timeZone)}
                  </span>
                </span>
              </button>
            </li>
          );
        })}
      </ul>

      <Dialog open={opened !== null} onOpenChange={(open) => !open && setOpened(null)}>
        <DialogContent className="max-h-[90dvh] sm:max-w-2xl">
          <DialogHeader>
            <DialogTitle className="truncate pr-6">{opened?.fileName}</DialogTitle>
            <DialogDescription>A csatolmányt a munkalap minden résztvevője látja.</DialogDescription>
          </DialogHeader>
          {opened &&
            (opened.mimeType === "application/pdf" ? (
              <iframe title={opened.fileName} src={opened.url} className="h-[60dvh] w-full rounded-md border" />
            ) : (
              // eslint-disable-next-line @next/next/no-img-element -- helyi objektum-URL, nem optimalizálható
              <img src={opened.url} alt={opened.fileName} className="max-h-[60dvh] w-full rounded-md object-contain" />
            ))}
          {opened && (
            <Button asChild variant="outline" className="h-11 md:h-9">
              <a href={opened.url} download={opened.fileName}>
                <Download aria-hidden /> Letöltés
              </a>
            </Button>
          )}
        </DialogContent>
      </Dialog>
    </>
  );
}
