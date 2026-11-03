# Adatmodell (M1)

A típusok forrása az `src/domain`. Ez logikai modell, a PostgreSQL-séma migrációkkal készül az M2-ben.

| Tábla | Fontos mezők |
| --- | --- |
| `companies` | `id`, `name`, `timezone` |
| `company_users` | `id`, `companyId`, `displayName`, `role` |
| `jobs` | `id`, `companyId`, `title`, `address`, `plannedStart`, `plannedEnd`, `arrivalWindowStart`, `arrivalWindowEnd`, `description`, `status`, `expiresAt`, `closedAt`, `createdBy` |
| `job_instructions` | `id`, `companyId`, `jobId`, `category`, `text` |
| `job_participants` | `id`, `companyId`, `jobId`, `displayName`, `role`, `contact` |
| `access_tokens` | `id`, `companyId`, `jobId`, `participantId`, `tokenHash`, `expiresAt`, `revokedAt` |
| `comments` | `id`, `companyId`, `jobId`, `authorRole`, `authorName`, `authorParticipantId`, `body` |
| `attachments` | `id`, `companyId`, `jobId`, `uploaderRole`, `uploaderName`, `storagePath`, `fileName`, `mimeType`, `size` |
| `job_events` | `id`, `companyId`, `jobId`, `actorRole`, `actorName`, `data` |
| `notifications` | `id`, `companyId`, `jobId`, `type`, `recipientName`, `channel`, `status`, `preview` |

## Szabályok

- Minden munkához kötődő rekord cége egyezik a munkalapéval. A mock adattár ezt íráskor ellenőrzi, élesben adatbázis-korlát kell.
- Nincs láthatósági mező. A `link_issued` és `link_revoked` esemény adminisztrációs adat, a közös nézetben nem jelenik meg.
- A `contact` csak az adminnak látszik.
- Az időpontok UTC-ben tárolódnak, a felület a cég időzónájában mutatja őket.

## Még nem része az M1-nek

`notification_preferences`, `audit_events`. A `job_status_history` szerepét az M1-ben a `job_events` tölti be.
