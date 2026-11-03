"use client";

import { useEffect, useRef, useState } from "react";
import { type WorklioApi } from "@/application/api";
import { getApi } from "@/lib/api";

export type QueryState<T> =
  | { status: "loading" }
  | { status: "ready"; data: T }
  | { status: "error"; error: unknown };

interface Options {
  /** Időzített újraellenőrzés, hogy a lejárat a nyitott oldalon is érvényesüljön. */
  refreshMs?: number;
}

/**
 * Lekérdezés a szolgáltatásrétegből. Adatváltozáskor és a fül visszatérésekor
 * újrafut, így a másik fülön írt komment is megjelenik.
 */
export function useApiQuery<T>(
  key: string,
  query: (api: WorklioApi) => Promise<T>,
  { refreshMs }: Options = {},
): QueryState<T> {
  const [result, setResult] = useState<{ key: string; state: QueryState<T> } | null>(null);
  const queryRef = useRef(query);

  useEffect(() => {
    queryRef.current = query;
  });

  useEffect(() => {
    const api = getApi();
    let active = true;
    let sequence = 0;
    let timer: ReturnType<typeof setTimeout> | undefined;

    const run = () => {
      const current = ++sequence;
      queryRef.current(api).then(
        (data) => {
          if (active && current === sequence) setResult({ key, state: { status: "ready", data } });
        },
        (error: unknown) => {
          if (active && current === sequence) setResult({ key, state: { status: "error", error } });
        },
      );
    };

    const schedule = () => {
      clearTimeout(timer);
      timer = setTimeout(run, 20);
    };

    run();
    const unsubscribe = api.subscribe(schedule);
    const interval = refreshMs ? setInterval(run, refreshMs) : undefined;
    window.addEventListener("focus", run);

    return () => {
      active = false;
      clearTimeout(timer);
      clearInterval(interval);
      unsubscribe();
      window.removeEventListener("focus", run);
    };
  }, [key, refreshMs]);

  return result?.key === key ? result.state : { status: "loading" };
}
