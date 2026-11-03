# Adatmodell (M1)

A típusok forrása az `src/domain`. Ez logikai modell, a PostgreSQL-séma migrációkkal készül az M2-ben.

| Tábla | Fontos mezők |
| --- | --- |
| `companies` | `id`, `name`, `timezone` |
| `company_users` | `id`, `companyId`, `displayName`, `role` |
| `jobs` | `id`, `companyId`, `title`, `address`, `plannedStart`, `plannedEnd`, `arrivalWindowStart`, `arrivalWindowEnd`, `description`, `status`, `expiresAt`, `closedAt`, `createdBy` |
| `job_instructions` | `id`, `companyId`, `jobId`, `category`, `text`, `addedByRole`, `addedByName`, `addedByParticipantId`, `createdAt`, `updatedAt` |
| `job_participants` | `id`, `companyId`, `jobId`, `displayName`, `role`, `contact` |
| `access_tokens` | `id`, `companyId`, `jobId`, `participantId`, `tokenHash`, `expiresAt`, `revokedAt` |
| `comments` | `id`, `companyId`, `jobId`, `authorRole`, `authorName`, `authorParticipantId`, `body` |
| `attachments` | `id`, `companyId`, `jobId`, `uploaderRole`, `uploaderName`, `storagePath`, `fileName`, `mimeType`, `size` |
| `job_events` | `id`, `companyId`, `jobId`, `participantId`, `actorRole`, `actorName`, `createdAt`, `pendingUntil`, `data` |
| `notifications` | `id`, `companyId`, `jobId`, `type`, `recipientName`, `channel`, `status`, `preview` |

## Szabályok

- Minden munkához kötődő rekord cége egyezik a munkalapéval. A mock adattár ezt íráskor ellenőrzi, élesben adatbázis-korlát kell.
- Nincs láthatósági mező. A `link_issued` és `link_revoked` esemény adminisztrációs adat, a közös nézetben nem jelenik meg.
- A `contact` csak az adminnak látszik.
- Az időpontok UTC-ben tárolódnak, a felület a cég időzónájában mutatja őket.

## Előrehaladási események

A `job_events` a munkák tényleges előrehaladását is rögzíti. Az `on_the_way`, `arrived`, `delayed` és `finished` típus mindig a `participantId` résztvevőhöz tartozik, a `delayed` eseményben `delayMinutes` és `expectedArrivalAt` is van. A szakemberek aktuális állapota ezekből számolódik (`src/domain/worker-progress.ts`), külön tárolt állapot nincs.

A `pendingUntil` a visszavonási idő vége. Amíg ki van töltve, a jelzés csak a küldőjének látszik, és visszavonáskor törlődik. Az idő leteltével a mező `null` lesz, ekkor rögzült tény, és ekkor megy ki az értesítés.

A várható érkezés a tervezett érkezéshez adja a késést. Ha az az időpont már elmúlt, a jelzés időpontjához.

## Még nem része az M1-nek

`notification_preferences`, `audit_events`. A `job_status_history` szerepét az M1-ben a `job_events` tölti be.
