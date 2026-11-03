A fejlesztés alapelve: először egy látványos, kattintható, valóban használható demó készüljön, amelyhez még nem kell éles adatbázis. Ugyanakkor a kód szerkezete már tegye lehetővé, hogy később a mock adatréteget Supabase-re cseréljük.
Projekt: WorkLink
Munkanév · Termékspecifikáció v1.0 · 2026. november 3.

Termék: Többcéges, mobilbarát munkalapkezelő és kommunikációs platform helyszíni szolgáltatást végző vállalkozások számára.

Alapötlet: Minden munkához tartozik egy közös, transzparens digitális munkalap, amelyen a cég, a szerelők és az ügyfél ugyanazokat az információkat látják, kommentelhetnek, dokumentumokat oszthatnak meg és értesítéseket kaphatnak.

Kulcsmegoldás: Az ügyfél és a szerelő regisztráció nélkül, egyedi hozzáférési linken keresztül használja a rendszert. A céges adminisztrátor bejelentkezéssel dolgozik.
1. Kötelező termékfunkciók
Funkció	Prioritás
Több cég elkülönített kezelése	P0 – alap
Céges adminisztrátori bejelentkezés	P0
Munkalap létrehozása, módosítása	P0
Ügyfél és szerelő meghívása egyedi linken	P0
Kiemelt helyszíni információk	P0
Közös, mindenki által látható kommentek	P0
PDF-ek és fényképek csatolása	P0
Munkastátusz kezelése	P0
Asztali naptárnézet	P0
Mobilos, reszponzív munkalap	P0
Munkalap lezárása és automatikus lejárata	P0
Email- és pushértesítések	P1
SMS-meghívók és értesítések	P1
Digitális munkalap-aláírás	P2
Fotós teljesítésigazolás	P2

A P0 funkciók a tervezett alapverzió részei, de a legelső demóban mock adatokkal és szimulált értesítésekkel működhetnek. Az éles értesítésküldés és az éles adatbázis későbbi mérföldkő.
2. Felhasználók és jogosultságok
Céges adminisztrátor

Bejelentkezik, munkalapokat készít, szerkeszt, résztvevőket rendel hozzá, linkeket generál és visszavon, dokumentumokat tölt fel, munkákat zár le.


Szerelő

Saját munkájához tartozó linkkel fér hozzá. Megtekintheti az összes munkalapinformációt, kommentelhet, képeket csatolhat, és jelezheti a késést vagy az elvégzett munkát.


Ügyfél

Saját munkájához tartozó linkkel fér hozzá. Megjegyzéseket, fotókat és dokumentumokat adhat hozzá, és láthatja a munkalap aktuális állapotát.



A munkalapon nincsenek rejtett belső kommentek vagy belső mellékletek. Minden, ami a munkalapra kerül, minden hozzáféréssel rendelkező résztvevő számára látható. A rendszer ezt már adatbevitelkor egyértelműen jelzi.

A szerepkörök nem a láthatóságot, hanem a műveleti jogosultságokat szabályozzák. Például a munkalapot csak adminisztrátor zárhatja le.
3. Hozzáférés és életciklus
A munkánkénti egyedi linkek nem hagyományos, bejelentkeztető magic linkek, hanem visszavonható, lejáró, véletlenszerű hozzáférési tokenek.
- Minden meghívott résztvevő külön tokent kap.
- A token kriptográfiailag biztonságos, legalább 256 bites véletlen érték.
- Az adatbázisban kizárólag a token hash-e tárolható.
- A link kizárólag egyetlen munkalaphoz biztosít hozzáférést.
- A linket az admin bármikor visszavonhatja vagy újragenerálhatja.
- A token nem kerülhet naplóba, analitikába vagy harmadik félhez.
- A link birtokosa hozzáfér a munkalaphoz; ezt a kockázatot a rendszernek és a felhasználóknak is világosan jelezni kell.
Lezárási szabály: A munkalap lezárható kézzel, illetve automatikusan egy beállított időpontban. Lezáráskor az összes külső hozzáférés azonnal érvénytelenné válik. A munkalap a céges adminisztrátor számára olvasható archívumba kerül.

A lejáratot a szerver minden hozzáférésnél ellenőrzi, így akkor sem marad nyitva a munkalap, ha egy ütemezett háttérfeladat késik. A lejárt tokeneket később fizikailag is törölni lehet.

4. Technológiai architektúra

Next.js + TypeScript
Asztali admin + mobilos PWA

Application Services
Munkalapok, jogosultságok, kommentek, értesítések

Repository Interfaces
Adatelérés absztrakciója

Mock Adapter
Első demó

Supabase Adapter
Éles rendszer

Technológiai stack:
- Next.js App Router, React, TypeScript
- Tailwind CSS, shadcn/ui
- Supabase PostgreSQL, Auth, Storage, Realtime
- PostgreSQL RLS a céges adatok elkülönítésére
- Zod a bemeneti adatok validálására
- Vercel a telepítéshez
- Resend az emailküldéshez
- Web Push, később SMS-szolgáltató
- Vitest, React Testing Library, Playwright
- GitHub privát repository, GitHub Actions CI
A böngésző soha nem kaphat Supabase service role kulcsot. A külső tokenek ellenőrzése és a hozzájuk tartozó műveletek szerveroldalon történjenek.

5. Adatmodell
A Claude Code számára ezt a logikai adatmodellt határoznám meg. A fizikai PostgreSQL-sémát migrációkkal kell elkészíteni, nem kézzel létrehozott táblákkal.
Tábla	Felelősség
companies	Cégek, beállítások, előfizetési státusz
company_users	Bejelentkező adminisztrátorok és céges tagságuk
jobs	Munkalapok, cím, időpont, leírás, státusz, lejárat
job_participants	Ügyfelek és szerelők, szerepkör, megjelenített név
access_tokens	Résztvevőnkénti tokenhash, lejárat, visszavonás
job_instructions	Kiemelt helyszíni tudnivalók
comments	Közös üzenetek, szerző, időbélyeg
attachments	PDF-ek, képek és fájlmetaadatok
notifications	Értesítési események és kézbesítési állapot
notification_preferences	Értesítési csatornák és hozzájárulások
job_status_history	Státuszváltozások előzményei
audit_events	Biztonsági és adminisztratív események

Fontos adatmodell-szabályok
Többcéges működés: minden céges adathoz tartozzon company_id. Az összetett kapcsolatoknál is ellenőrizni kell, hogy az összekapcsolt rekordok ugyanahhoz a céghez tartoznak.

Munkalap-státuszok: draft, scheduled, in_progress, completed, cancelled, closed, expired. A státuszváltozásoknak szabályozott átmenetei legyenek. A closed és expired végállapotok.

Kommentek: minden komment minden résztvevő számára látható. A visibility oszlopot ezért nem tartanám meg, mert a termékben nincs privát komment. A szerző szerepköre és megjelenített neve viszont szerepeljen.

Helyszíni információk: kategóriák például access, keys, safety, parking, other. A biztonsági figyelmeztetések vizuálisan kiemelhetők.

Időpontok: az adatbázisban UTC, megjelenítéskor céges időzóna szerint. Legyen tervezett kezdés és befejezés, illetve opcionális érkezési idősáv.

Fájlok: privát objektumtároló, rövid életű hozzáférés, méret- és fájltípus-korlát, szerveroldali jogosultság-ellenőrzés.

Törlés: a munkalap lezárása nem azonos a személyes adatok törlésével. Az adatmegőrzési és törlési szabályok külön konfigurálhatók.
6. GDPR és biztonság
A termék személyes adatokat kezel, ezért már a prototípusban is meg kell tervezni a megfelelő adatvédelmi működést.

Kötelező követelmények:
- Adatminimalizálás: csak a működéshez szükséges adatokat kérjük be.
- Megjelenített név lehet Attila, B. Attila vagy egy választott megnevezés.
- A megjelenített név nem azonos a hitelesített személyazonossággal.
- Az ügyfél elérhetősége opcionális lehet, ha a linket más csatornán kapja meg.
- Adatkezelési tájékoztató és céges adatfeldolgozási megállapodás előkészítése.
- Adatok exportálhatósága és törlési kérelmek kezelése.
- HTTPS, biztonságos sütik, rate limiting, auditnaplózás.
- Keresőmotoros indexelés tiltása a munkalapoknál.
- Titkok és API-kulcsok kizárólag környezeti változókban.
- A demóban kizárólag fiktív személyes adatok használhatók.
Fontos: a link birtoklása önmagában nem bizonyítja, hogy a megfelelő személy használja. Az éles verzió előtt külön kockázatelemzés szükséges a kapukódok, kulcsátvételi információk és egyéb érzékeny helyszíni adatok miatt.
7. A demó követelményei
Ez a fejlesztés első és legfontosabb mérföldköve.

A demónak adatbázis és külső API-k nélkül is működnie kell, fiktív adatokkal. Nem elegendő statikus képernyőket készíteni.

A következő folyamat legyen végigkattintható:
1. Az adminisztrátor belép egy demó cégbe.
2. Létrehoz egy munkalapot, megadja a címet, időpontot, leírást.
3. Hozzáad kiemelt információkat és dokumentumokat.
4. Hozzárendel egy ügyfelet és két szerelőt.
5. Generál és kimásol egyedi hozzáférési linkeket.
6. Megnyitja a munkalapot ügyfélként, mobilos nézetben.
7. Ügyfélként kommentet ír, amely az adminisztrátori nézetben is megjelenik.
8. Szerelőként késést jelez, ami látható a munkalapon.
9. Az adminisztrátor lezárja a munkát; a külső linkek többé nem működnek.
A demó adatai fejlesztői környezetben tárolhatók memóriában vagy böngészős tárolóban. A böngészős tároló nem tekinthető valódi biztonsági határnak, ezért a demó hozzáférési linkjei csak szimulációk lehetnek.

A valódi linkes jogosultságkezelést kizárólag szerveroldali megoldással szabad élesíteni.

8. Javasolt projektstruktúra

worklink/
├── docs/
│   ├── product-spec.md
│   ├── architecture.md
│   ├── data-model.md
│   ├── security.md
│   └── decisions/
├── src/
│   ├── app/
│   │   ├── (admin)/
│   │   └── (public)/
│   ├── components/
│   │   ├── ui/
│   │   ├── jobs/
│   │   └── layout/
│   ├── domain/
│   │   ├── jobs/
│   │   ├── participants/
│   │   └── notifications/
│   ├── application/
│   ├── infrastructure/
│   │   ├── mock/
│   │   └── supabase/
│   └── lib/
├── supabase/
│   └── migrations/
├── tests/
├── public/
├── CLAUDE.md
└── README.md

A felhasználói felület nem tartalmazhat közvetlen adatbázis-lekérdezéseket. Az üzleti szabályok az alkalmazási és domain rétegben legyenek.

A repository interfészeket úgy kell kialakítani, hogy a mock implementációt később Supabase implementációra lehessen cserélni a felhasználói felület átírása nélkül.
9. Git és fejlesztési munkafolyamat
A projekt privát GitHub-repozitóriumban készüljön.
- Alapértelmezett branch: main
- Fejlesztési ágak: feature/..., fix/...
- Minden érdemi változás külön commitban.
- .env fájlok és titkok nem kerülhetnek Gitbe.
- .env.example tartalmazza a szükséges változók neveit.
- GitHub Actions: lint, typecheck, unit tesztek, build.
- Pull requesteknél automatikus ellenőrzések.
- Dokumentált adatbázis-migrációk.
- A CLAUDE.md rögzítse a fejlesztési szabályokat.
A Claude Code ne telepítsen automatikusan éles környezetbe, ne módosítson produkciós adatokat, és ne hajtson végre visszafordíthatatlan műveleteket jóváhagyás nélkül.
10. Fejlesztési mérföldkövek
Fázis	Eredmény
M0	Projekt inicializálása, privát Git, architektúra
M1	Kattintható, működő demó mock adatokkal
M2	Supabase adatbázis, migrációk, RLS
M3	Valódi tokenes hozzáférés és fájltárolás
M4	Email, push, később SMS
M5	PWA, automatizált tesztek, biztonsági ellenőrzés
M6	Első céges pilot
M7	Digitális aláírás, fotós igazolás, további funkciók

Elfogadási feltétel az M1 végén: a teljes demófolyamat végigvihető, a nézetek mobilon és asztali gépen működnek, és az adatforrás lecseréléséhez nem kell újraírni a képernyőkomponenseket.