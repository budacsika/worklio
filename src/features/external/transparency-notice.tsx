"use client";

import { useEffect, useState } from "react";
import { Eye } from "lucide-react";
import { Button } from "@/components/ui/button";

/** Csak kényelmi adat: ha a tároló nem elérhető, a figyelmeztetés minden megnyitáskor látszik. */
function readDismissed(key: string): boolean {
  try {
    return window.localStorage.getItem(key) === "1";
  } catch {
    return false;
  }
}

export function TransparencyNotice({ participantId }: { participantId: string }) {
  const storageKey = `worklio.notice.${participantId}`;
  const [visible, setVisible] = useState(false);

  useEffect(() => {
    const timer = setTimeout(() => setVisible(!readDismissed(storageKey)), 0);
    return () => clearTimeout(timer);
  }, [storageKey]);

  function dismiss() {
    setVisible(false);
    try {
      window.localStorage.setItem(storageKey, "1");
    } catch {
      // A tároló hiánya nem akadályozza a használatot.
    }
  }

  if (!visible) return null;

  return (
    <div className="rounded-xl border border-sky-200 bg-sky-50 p-3 text-sm text-sky-950" data-testid="transparency-notice">
      <p className="flex gap-2">
        <Eye className="mt-0.5 size-4 shrink-0" aria-hidden />
        <span>
          Ez egy közös munkalap: minden résztvevő ugyanazt látja, a kommenteket, fájlokat és a helyszíni tudnivalókat is.
          Akinél a link van, hozzáfér, ezért ne add tovább. A megadott nevek nem igazolt személyazonosságok.
        </span>
      </p>
      <Button variant="outline" className="mt-2 h-10 w-full bg-card" onClick={dismiss}>
        Értem
      </Button>
    </div>
  );
}
