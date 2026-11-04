# Worklio – projektutasítások

Frissítve: 2026. november 3.

Ez a fájl a Worklio termékének és fejlesztésének közös alapja. A specifikáció és a fejlesztővel folytatott kommunikáció magyar nyelvű; a kódazonosítók, típusok, függvények, fájlok és adatbázis-objektumok neve angol.

## 1. Termékcél és rögzített döntések

A Worklio többcéges, mobil-first munkalapkezelő és kommunikációs PWA helyszíni szolgáltatást végző vállalkozásoknak. Egy munkához egy közös digitális munkalap tartozik: cím, időpont, leírás, kiemelt helyszíni tudnivalók, résztvevők, kommentek, PDF-ek, fotók és állapotváltozások.

- Általános termék: ne épüljön egyetlen szakma vagy vállalat sajátosságaira. Az RS Ablak csak lehetséges első pilotügyfél.
- A többcéges elkülönítés az első naptól az adatmodell és az alkalmazás része.
- A legelső cél egy működő, prezentálható, kattintható demó mock adatokkal. A Supabase-integráció későbbi mérföldkő.
- Az adminisztrátor bejelentkezéssel dolgozik. Az ügyfél és a munkát végző résztvevő fiók nélkül, személyenként kiadott egyedi hozzáférési linkkel használja a munkalapot.
- A munkalap teljesen transzparens: minden hozzáférő ugyanazokat a munkainformációkat, kommenteket és mellékleteket látja. Nincs belső komment, rejtett melléklet vagy láthatóságválasztó.
- A transzparencia egy munkalapon belül értendő: más munkák, más cégek adatai, hozzáférési tokenek és adminisztrációs biztonsági adatok nem nyilvánosak.
- A munkalap kézzel lezárható, és beállított időpontban automatikusan lejárhat. Mindkét esemény megszünteti a külső hozzáférést. Az archív munkalapot csak a megfelelő cég adminisztrátora láthatja.
- A felület, az üzleti logika és az adatelérés külön réteg legyen.
- A forráskód privát GitHub-repozitóriumban legyen.

Korábbi tervek belső kommentjei, szakmaspecifikus megkötései és későbbre halasztott többcéges működése nem érvényesek. A régi `WorkLink` munkanév helyett a terméknév `Worklio`.

## 2. Első lépés: a meglévő projekt megvizsgálása

Módosítás előtt olvasd el a projekt dokumentációját, a meglévő fejlesztői utasításokat, a `package.json` fájlt, a könyvtárstruktúrát, a konfigurációkat és az elkészült funkciókat. Ellenőrizd a Git állapotát és a jelenlegi indítási, buildelési, lintelési, tesztelési lehetőségeket.

Készíts rövid állapotfelmérést: mi működik, mi hiányzik az M1 demóhoz, milyen meglévő részek használhatók újra. Ezután kis, ellenőrizhető lépésekben haladj.

- Ne generálj új projektet a meglévő helyére, és ne írd felül indokolatlanul a már elkészült alapot.
- Meglévő Vite/React alap esetén arra építs; meglévő Next.js alap esetén azt használd tovább.
- Ne válts keretrendszert, csomagkezelőt, útvonalkezelőt vagy stílusrendszert pusztán személyes preferencia miatt.
- A korábbi React/Vite + Netlify és Next.js + Vercel tervek közül egyik sem írja felül automatikusan a meglévő projektet. A hostingot a tényleges alkalmazáshoz igazítsd.
- TypeScript használata javasolt; meglévő JavaScript projekt teljes átírása ne akadályozza a demó elkészítését.
- M1-ben ne kezdj Supabase-integrációba; először a demó működését és a későbbi cserélhető adatréteget készítsd el.

## 3. Szerepkörök és hozzáférés

### Céges adminisztrátor

Saját cége munkáit kezeli: létrehozás, szerkesztés, ütemezés, résztvevők meghívása, linkek visszavonása és újrakiadása, státuszváltás, lezárás, archívum. A cégtagság és a jogosultság szerveroldalon ellenőrzendő.

### Külső résztvevők

Az ügyfél (`customer`) és a munkát végző résztvevő (`worker`) kizárólag a hozzájuk rendelt munkához fér hozzá. Aktív hozzáféréssel megtekinthetik a munkalapot, kommentelhetnek és csatolhatnak. Az ügyfél és a munkavégző is felvehet kiemelt helyszíni tudnivalót, mert a munkafelvevő ezeket nem mindig ismeri, és a sajátját szerkesztheti is. A munkavégző saját előrehaladási jelzéseket küldhet. Nem módosíthatják a cég beállításait, az alapütemezést vagy mások jogosultságait, és nem zárhatják le a munkalapot.

A megjelenített név lehet keresztnév vagy rövidített név, például `Attila` vagy `B. Attila`. Nem kell kötelezően teljes nevet vagy fiókot kérni. A link birtoklása hozzáférést jelent; a megadott név nem igazolt személyazonosság.

## 4. Alapfunkciók

### Adminisztráció

- Magyar nyelvű bejelentkezési felület, munkalaplista, keresés, státusz- és dátumszűrés.
- Asztali naptárnézet a munkák áttekintéséhez, mobilon jól használható lista.
- Munkalap létrehozása és szerkesztése: cím, helyszín, időpont, leírás, kiemelt tudnivalók, résztvevők, lejárati idő.
- Résztvevőnkénti meghívólink létrehozása, másolása, visszavonása és cseréje.
- Kézi lezárás, automatikus lejárat és csak admin által elérhető archívum.
- Cégek szerinti elkülönítés; a demóban legalább két fiktív cég szerepeljen.

### Közös munkalap

- Mobilon áttekinthető fejléc, cím, időpont, státusz és kiemelt helyszíni információk.
- Időrendi, szerzővel, szerepkörrel és időbélyeggel megjelenő közös kommentfolyam.
- PDF- és fotócsatolás, megtekintés és jogosultság szerinti letöltés.
- Gyorsgombok: „Úton vagyok”, „Megérkeztem”, „Késem”, „Elkészültem”. A gombok a szakember saját munkafolyamatát követik, a jelzések szakemberenként a munkalap tetején látszanak.
- A jelzések események: nem változtatják a munkalap státuszát és az eredeti időpontot, és az „Elkészültem” nem zárja le a munkát. A késés mértéke előre megadott vagy egyedi érték.
- A jelzés 10 másodpercig visszavonható. Addig csak a küldője látja, utána rögzül a tény, és csak ekkor megy az értesítés.
- Egyértelmű visszajelzés mentéskor, hibánál, üres listánál, betöltéskor és érvénytelen hozzáférésnél.
- Rövid figyelmeztetés a közös tartalom láthatóságáról. A kapukód és a kulcs helye is minden résztvevőnek látszik, ha felkerül a munkalapra.

### Értesítések

Tervezett események: meghívás, új komment, csatolmány, késés és fontos állapotváltozás. M1-ben láthatóan szimulált értesítési napló vagy előnézet elegendő; valódi e-mailt, SMS-t vagy pushüzenetet ne küldjön.

Élesítéskor az e-mail az első csatorna, a web push következő lépés, az SMS későbbi bővítés. A push támogatását eszközönként ellenőrizni kell; az alapvető használat ne függjön tőle. Értesítési előnézetben ne szerepeljen kapukód, pontos helyszíni hozzáférési információ vagy más szükségtelen személyes adat.

## 5. Munkalap-életciklus

Állapotok: `draft`, `scheduled`, `in_progress`, `completed`, `cancelled`, `closed`, `expired`. A szabályozott átmenetek a `src/domain/job.ts` fájlban vannak.

- `draft`: vázlat; a külső link még nem nyitja meg.
- `cancelled`: a munka elmarad; a linkek élnek, így az ügyfél látja a lemondást, amíg az admin le nem zárja.
- `completed`: a munka elvégzett; ez önmagában még nem szünteti meg a hozzáférést.
- `closed`: az admin lezárta; minden külső hozzáférés és írás tiltott.
- `expired`: a beállított `expires_at` időpont eltelt; a hatás azonos a lezáráséval.
- A lezárt és lejárt munkalap az admin számára archív, csak olvasható nézetben marad elérhető.
- A lezárás és a lejárat nem adattörlés. A megőrzés és törlés külön szabályozandó.
- Az újranyitás nem része az első verziónak. Későbbi bevezetésekor a régi linkek nem aktiválódhatnak újra; új hozzáférés kiadása szükséges.

Az automatikus lejáratot nem elég időzített háttérfeladatra bízni: minden külső olvasási és írási kérésnél az aktuális szerveridő alapján is ellenőrizni kell. A már megnyitott oldal következő kérését is utasítsa el a rendszer; a korábban letöltött tartalom távoli visszavonása nem garantálható.

## 6. Fejlesztési mérföldkövek és elfogadás

### M1 – működő, kattintható demó

Valós szerver és valódi személyes adatok nélkül készüljön el a teljes bemutatható folyamat:

1. Demó adminbelépés egyértelmű demójelöléssel, két fiktív cég elkülönített adataival.
2. Lista, szűrés, naptár, munkalap létrehozása és módosítása.
3. Résztvevők kezelése, működő demólink és külső mobilnézet.
4. Komment, helyi PDF-/fotócsatolás és megnyitható előnézet vagy letöltés.
5. Gyors állapotüzenetek, késés és szimulált értesítések.
6. Lezárás, lejárat, linkvisszavonás, az ezekhez tartozó hibaképernyők és adminarchívum.
7. Demóadatok visszaállítása és dokumentált indítás.

Minden látható elsődleges gomb működjön; ami későbbi funkció, legyen egyértelműen jelölve. A demó belépése és linkkezelése csak szimuláció, nem éles biztonsági megoldás. A bemutatáshoz ne kelljen Supabase-fiók vagy titkos kulcs.

A mock adattár maradjon meg oldalfrissítéskor, ha ez a meglévő alapba egyszerűen illeszthető. Kis demóadatokhoz használható `localStorage`; fájlokhoz szükség esetén IndexedDB. Dokumentáld, hogy a helyi adatok nem szinkronizálódnak más böngészőkkel vagy eszközökkel. A demólinket ugyanabban a böngészőben mutasd be, amíg nincs közös háttértár.

Elfogadás: a teljes folyamat végigkattintható asztali és mobilnézetben, a cégek adatai külön maradnak, a lezárt/lejárt/visszavont munkalap külső nézetből nem érhető el, és a projekt meglévő ellenőrzései teljesülnek. A demó ezt alkalmazásszinten szemlélteti; éles biztonságot az M2–M3 ad.

### M2–M3 – Supabase és éles hozzáférési modell

M2: Supabase Postgres, Auth EU régióban, verziózott migrációk, cégenkénti RLS, valódi adminbelépés. M3: szerveroldali résztvevő-hozzáférés, privát Storage és fájljogosultságok. A mock helyére új adattár-implementáció kerüljön, ne a felület teljes átírása.

Elfogadás: igazolt cégek közötti izoláció, tiltott közvetlen adatelérés, lejárati és visszavonási tesztek, lezárás utáni fájlhozzáférés tiltása, helyreállítható adatkezelés és ellenőrzött éles konfiguráció.

### M4–M7 – terepi használat és termékesítés

M4: megbízható e-mail-küldés, web push, később SMS. M5: PWA telepíthetőség és frissítéskezelés, automatizált tesztek, biztonsági ellenőrzés. M6: első céges pilot. M7: digitális aláírás, fotós teljesítésigazolás, cégarculat és előfizetési működés. Ezek ne lassítsák az M1-et.

A mérföldkövek számozása a `docs/product-spec.md` M0–M7 felosztását követi.

## 7. Architektúra

Technológia: Next.js App Router, TypeScript strict, Tailwind CSS, shadcn/ui, Zod, Vitest, React Testing Library, Playwright, npm. A döntések indoklása a `docs/decisions/` mappában van, fontos architekturális döntést dokumentálás nélkül ne változtass meg.

Az alábbi réteghatárok kötelezőek:

```text
src/
  domain/          # Típusok, állapotok és tiszta üzleti szabályok
  application/     # Esetek: létrehozás, komment, lezárás, hozzáférés
                   # ports.ts: adattár-szerződések, api.ts: a felület egyetlen belépési pontja
  infrastructure/
    mock/         # Fiktív adatok és helyi adattár
    supabase/     # Későbbi éles adapter
  features/       # Funkciókhoz tartozó nézetek és felületi vezérlés
  components/     # Újrahasználható megjelenítési elemek
  lib/            # Közös technikai segédek
```

- A felületi komponensek ne tartalmazzanak közvetlen Supabase-lekérdezést vagy hozzáférési szabályokat.
- A használati esetek adattár-interfészeken dolgozzanak; például `JobRepository`, `CommentRepository`, `AttachmentRepository`, `AccessService`.
- A mock és a későbbi éles adapter azonos szerződést kövessen, aszinkron műveletekkel, rendezett hibakezeléssel.
- A komponensek elrejtése nem jogosultságkezelés. Az éles biztonságot szerver és adatbázis kényszerítse ki.
- A szolgáltatói kulcsok és privilegizált műveletek kizárólag szerveroldalra kerülhetnek, Vite esetén külön backend/függvény szükséges.
- A dátumokat UTC-ben tárold, a felületen a cég időzónájában jelenítsd meg; kiinduló időzóna `Europe/Budapest`.
- Ne építs általános keretrendszert a feladat köré. Csak a rétegek cserélhetőségéhez szükséges absztrakciókat vezesd be.

## 8. Kiinduló adatmodell

Az alábbi modell tervezési alap, nem kész migráció. Az M1-ben megvalósított, ezt pontosító modell a `docs/data-model.md` fájlban van; eltérés esetén az az irányadó.

| Entitás | Feladat és fontos mezők |
| --- | --- |
| `companies` | `id`, `name`, `timezone`, `created_at` |
| `company_members` | `company_id`, `user_id`, `role`; adminisztrátor cégtagsága |
| `jobs` | `id`, `company_id`, `title`, `address`, `scheduled_at`, `description`, `site_notes`, `status`, `expires_at`, `closed_at`, `created_by`, időbélyegek |
| `participants` | `id`, `company_id`, `job_id`, `display_name`, `role`, szükség esetén minimális kapcsolati adat |
| `access_links` | `id`, `company_id`, `job_id`, `participant_id`, `token_hash`, `expires_at`, `revoked_at`, időbélyegek |
| `comments` | `id`, `company_id`, `job_id`, ellenőrzött szerzőhivatkozás, `body`, `created_at` |
| `attachments` | `id`, `company_id`, `job_id`, feltöltő, `storage_path`, `file_name`, `mime_type`, `size`, `created_at` |
| `job_events` | `id`, `company_id`, `job_id`, `participant_id`, esemény típusa (például `on_the_way`, `arrived`, `delayed`, `finished`), szereplő, késés percben, várható érkezés, `created_at` |
| `notifications` | `id`, `company_id`, `job_id`, címzett, eseményhivatkozás, `channel`, `status`, `sent_at` |

Nincs komment- vagy melléklet-láthatósági mező. A kapcsolati adatok meghíváshoz használhatók, nem kell azokat minden résztvevőnek megmutatni. A szerzőt és a céget ne a kliens által szabadon megadott érték alapján fogadd el.

Minden munkához kötődő rekord cége egyezzen a munkalap cégével. Ezt adatbázis-korlátokkal is védd; egy kliensoldali `company_id` szűrés nem elegendő. A szerepkörök, állapotok, kötelező kapcsolatok és hivatkozási szabályok legyenek explicit módon meghatározva.

## 9. Egyedi linkek és éles biztonság

- A résztvevői link hozzáférési jogosultságot hordozó titok, nem pusztán munkalap-azonosító és nem Supabase Auth bejelentkezési link.
- Résztvevőnként külön, kriptográfiailag biztonságos, 256 bit entrópiájú véletlen token készüljön. A szerveren csak a token lenyomata tárolható.
- A nyers token csak kiadáskor vagy cserénél álljon rendelkezésre; ha elveszik, új link készüljön. A régi link legyen visszavonható.
- A tokenhez cég, munkalap, résztvevő, lejárat és visszavonási állapot tartozzon. A külső hozzáférés a link és a munkalap lejárata közül a korábbinál szűnjön meg.
- Minden külső művelet ellenőrizze a tokent vagy az abból létrehozott korlátozott munkamenetet, a munkalap állapotát, lejáratát és a résztvevő jogosultságát.
- Ha a linkből munkamenet keletkezik, a link visszavonása és a munkalap lezárása azt is érvénytelenítse. A hosszú életű, ellenőrzés nélküli munkamenet nem elfogadható.
- A linkek és tokenek ne kerüljenek naplóba, analitikába vagy hibajelentésbe. A külső munkalap használjon megfelelő referrer-szabályt, és ne töltsön be szükségtelen külső követőket.
- A nem létező, lejárt és visszavont hozzáférés kulturált, adatot nem szivárogtató hibaoldalt adjon.
- Használj HTTPS-t, bemenetellenőrzést, üzenethossz- és feltöltési korlátokat, valamint próbálgatás és visszaélés elleni sebességkorlátozást.

Supabase esetén minden kliensből elérhető táblához megfelelő RLS kell. Az admin saját cégtagsága alapján férhet hozzá. A fiók nélküli résztvevőnek szűk szerveroldali végpont vagy ellenőrzött adatbázis-művelet biztosítson hozzáférést; ne kapjon általános anonim olvasási jogot.

A `service_role` kulcs soha nem kerülhet böngészőbe, publikus környezeti változóba vagy Gitbe. Használata esetén a szervernek külön is ki kell kényszerítenie a jogosultságot, mert ez a kulcs megkerülheti az RLS-t.

A fájlok privát tárhelyen legyenek. A fájlútvonal ismerete nem jogosultság. A letöltési végpont ellenőrizze a hozzáférést. A lezáráskor azonnal megszűnő külső fájleléréshez ellenőrzött közvetítő végpont szükséges; a már kiadott aláírt URL önmagában nem biztosít azonnali visszavonást.

## 10. Adatvédelem és GDPR-tervezés

Személyes adatnak tekintendő többek között a név, cím, kapcsolati adat, komment, fotó és azonosítható eseménynapló. M1-ben csak fiktív adatok használhatók. Az EU régió választása önmagában nem jelent GDPR-megfelelést.

Megvalósítandó adatvédelmi alapok:

- Adattakarékosság: a teljes név ne legyen kötelező; kapcsolati adat csak szükséges meghívási/értesítési célra kelljen.
- Világos tájékoztatás az adatkezelés céljáról és a munkalap közös láthatóságáról, a link használata előtt vagy az első megnyitáskor.
- Cégenként meghatározható adatmegőrzés, törlés vagy anonimizálás, beleértve a fájlokat és a technikai naplókat is.
- Érintetti hozzáférési, exportálási, helyesbítési és törlési kérelmek kezelhetősége, megfelelő személyazonosítás mellett.
- Minimális, hozzáférésvédett biztonsági napló; titkos token és teljes érzékeny tartalom naplózása nélkül.
- A lezárás nem egyenlő a törléssel. A biztonsági mentések megőrzési és törlési rendje is dokumentálandó.

Éles indulás előtt az adatkezelő/adatfeldolgozó szerepeket, a jogalapot, a megőrzési időket, a szolgáltatói szerződéseket, az esetleges adattovábbításokat és az incidenskezelést az üzemeltetőnek kell tisztáznia. Ne találj ki jogalapot, kötelező hozzájárulást vagy rögzített megőrzési időt. Ezek maradjanak dokumentált élesítési döntések.

## 11. Felület és PWA

- Magyar nyelvű, egyszerű, közérthető felület; angol kódazonosítók.
- Mobilon kényelmes érintési célok, olvasható szöveg, kevés kötelező mező és gyors kommentküldés.
- Asztalon hatékony munkaszervezés, lista, naptár és szerkesztés.
- Billentyűzetes használhatóság, címkézett mezők, megfelelő kontraszt és érthető hibák.
- Az admin- és résztvevői nézet legyen egyértelműen megkülönböztethető, a vizuális rendszer maradjon egységes.
- A dizájn változhat anélkül, hogy az üzleti szabályokat vagy adattárakat újra kellene írni.
- Vizuális nyelv: „Kék élő állapot”. Fehér felület, mélykék és kék színek, Inter betű, visszafogott súlyok. A Google- vagy Microsoft-szintű nyugalom a cél, nem a látványos technológiai külső. Az állapotszínek jelentése állandó: kék a munka, zöld a kész, narancs a késés és figyelmeztetés, piros a biztonság és lezárás. A tokenek az `src/app/globals.css` fájlban vannak, a jóváhagyott tervek a design vásznon.
- A PWA statikus alkalmazásvázat gyorsítótárazhat; munkalapadatot, személyes adatot és privát fájlt alapból ne tároljon offline.
- Kijelentkezéskor és hozzáférésvesztéskor töröld a kapcsolódó kliensállapotot. Az offline szerkesztés és szinkronizálás külön későbbi feladat.

## 12. Git, konfiguráció és dokumentáció

- A GitHub-repozitórium maradjon privát; ne változtasd nyilvánosra.
- Őrizd meg a meglévő módosításokat. Ne végezz indokolatlan törlést, előzményátírást vagy kényszerített feltöltést.
- Kis, értelmes commitok készüljenek, ha a munkamenetben a commitolás engedélyezett. A push és a telepítés a kapott felhatalmazás szerint történjen.
- Titkok, valódi ügyféladatok, hozzáférési linkek és helyi feltöltések ne kerüljenek Gitbe. Legyen megfelelő `.gitignore` és titok nélküli `.env.example`.
- A `README.md` írja le a tényleges indítást, a demóbelépést, a bemutatófolyamatot, a visszaállítást, a korlátokat és az aktuális mérföldkövet.
- Ne állítsd, hogy egy funkció éles, biztonságos vagy kész, ha még csak mock vagy nincs ellenőrizve.

## 13. Ellenőrzés és munkavégzés

Használd a projekt meglévő build-, lint- és tesztparancsait. A változtatásokhoz arányos ellenőrzés tartozzon; ne hozz létre külön tesztkeretrendszert pusztán formalitásból.

Kiemelt ellenőrzések:

- Cégek és munkalapok közötti jogosulatlan hozzáférés tiltása.
- Visszavont, lejárt, lezárt és más munkához tartozó link elutasítása.
- Lezárás után kommentküldés, fájlfeltöltés és külső fájlletöltés tiltása.
- Minden résztvevő ugyanazt a közös tartalmat látja; nincs véletlenül megmaradt belső láthatóság.
- A fő demófolyamat működése mobilon és asztalon, oldalfrissítés és hibás bemenet esetén is.
- Élesítéskor az ellenőrzések közvetlen szerver-/adatbázis-hívásokra is terjedjenek ki, ne csak a felületre.

Munka végén magyarul írd le, mi készült el, mit ellenőriztél, mi maradt szimulált és mi a következő szükséges lépés. Ha valamit nem tudtál futtatni, nevezd meg pontosan.

Az M1 demó elkészült, a fejlesztés erre az alapra épül. A felhasználó döntése szerint egyelőre adatbázis nélkül a funkciókat és a kinézetet csiszoljuk, az M2 későbbre marad. Ne kezdj automatikus keretrendszercserébe. A felületen a `worker` szerep neve „Szakember”, szakmához kötött megnevezés ne kerüljön a termékbe.
