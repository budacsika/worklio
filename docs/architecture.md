# Architektúra

## Rétegek

```text
képernyő (src/features, src/app)
  → WorklioApi (src/application/api.ts)
    → szolgáltatások (src/application)
      → szerződések (src/application/ports.ts)
        → mock adapter (src/infrastructure/mock)
```

- `src/domain`: típusok és tiszta üzleti szabályok, keretrendszer nélkül.
- `src/application`: használati esetek, Zod-validáció, jogosultság-ellenőrzés.
- `src/infrastructure/mock`: localStorage és IndexedDB alapú adattár, seed adatok.
- `src/features`: képernyők, csak a `WorklioApi` felületet hívják.
- `src/lib/api.ts`: a kompozíciós pont, itt dől el, melyik adatforrás fut.

## Hozzáférés

- Admin: a cég mindig a munkamenetből jön, soha nem a hívótól. Más cég munkalapja „nem található”.
- Külső résztvevő: minden művelet az `external-service.ts` `authorize` függvényén megy át, amely a tokenből állapítja meg a munkalapot és a szerzőt.
- Lejárat: az `evaluateAccess` minden kérésnél az aktuális idő alapján dönt, háttérfeladat nélkül.

## Áttérés valódi adatforrásra

Az M1-ben a szolgáltatások a böngészőben futnak (lásd [ADR 0001](decisions/0001-browser-mock.md)). Élesben:

1. Az `src/infrastructure/supabase` megvalósítja a `ports.ts` szerződéseit.
2. A szolgáltatások szerveroldalra kerülnek (route handler vagy server action).
3. Az `src/lib/api.ts` olyan `WorklioApi` megvalósítást ad, amely ezeket hívja.

A képernyők nem változnak. Az élő frissítést adó `subscribe` helyére Supabase Realtime vagy lekérdezés kerül.
