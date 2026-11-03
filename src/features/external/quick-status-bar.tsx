"use client";

import { useState } from "react";
import { CheckCheck, Clock3, MapPinCheck, Navigation } from "lucide-react";
import { type QuickStatusInput } from "@/application/schemas";
import { Button } from "@/components/ui/button";
import { DELAY_OPTIONS_MINUTES } from "@/domain/activity";
import { runAction } from "@/features/shared/run-action";

export function QuickStatusBar({ onSend }: { onSend: (input: QuickStatusInput) => Promise<void> }) {
  const [choosingDelay, setChoosingDelay] = useState(false);

  async function send(input: QuickStatusInput) {
    const result = await runAction(() => onSend(input), "Jelzés elküldve.");
    if (result.ok) setChoosingDelay(false);
  }

  return (
    <div className="space-y-2">
      <div className="grid grid-cols-2 gap-2">
        <Button variant="outline" className="h-12" onClick={() => void send({ kind: "on_the_way", delayMinutes: null })}>
          <Navigation aria-hidden /> Úton vagyok
        </Button>
        <Button variant="outline" className="h-12" onClick={() => void send({ kind: "arrived", delayMinutes: null })}>
          <MapPinCheck aria-hidden /> Megérkeztem
        </Button>
        <Button
          variant="outline"
          className="h-12"
          aria-expanded={choosingDelay}
          onClick={() => setChoosingDelay((value) => !value)}
        >
          <Clock3 aria-hidden /> Késem
        </Button>
        <Button variant="outline" className="h-12" onClick={() => void send({ kind: "finished", delayMinutes: null })}>
          <CheckCheck aria-hidden /> Elkészültem
        </Button>
      </div>
      {choosingDelay && (
        <div className="grid grid-cols-4 gap-2" role="group" aria-label="Késés mértéke">
          {DELAY_OPTIONS_MINUTES.map((minutes) => (
            <Button
              key={minutes}
              variant="secondary"
              className="h-12"
              onClick={() => void send({ kind: "delayed", delayMinutes: minutes })}
            >
              {minutes} perc
            </Button>
          ))}
        </div>
      )}
    </div>
  );
}
