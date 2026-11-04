# Worklio

Többcéges, mobil-first munkalapkezelő és kommunikációs alkalmazás helyszíni szolgáltatóknak.

**Aktuális mérföldkő: M1, kattintható demó mock adatokkal.** A demó nem éles rendszer: nincs valódi belépés, adatbázis vagy üzenetküldés, és csak fiktív adatokkal használható.

## Indítás

Szükséges: Node.js 22 vagy újabb. Környezeti változó és külső fiók nem kell.

```bash
npm install
npm run dev
```

Ezután nyisd meg a <http://localhost:3000> címet.

## Demóbelépés

A belépőoldalon válassz egyet a két fiktív cég közül, jelszó nincs. A cégek adatai külön maradnak.

## Bemutatófolyamat

1. Lépj be a Demó Nyílászáró Szerviz céggel.
2. Az **Új munkalap** gombbal hozz létre egy munkát, adj hozzá kiemelt tudnivalót.
3. A munkalapon csatolj PDF-et vagy fotót.
4. Vegyél fel egy ügyfelet és két szakembert.
5. A **Link létrehozása** gombbal adj ki linkeket, másold ki őket.
6. A **Megnyitás mobilnézetben** gombbal nyisd meg az ügyfél nézetét, és írj kommentet. Az admin fülön azonnal megjelenik.
7. Ügyfélként vegyél fel egy új helyszíni tudnivalót, majd szerkeszd a ceruza ikonnal.
8. Nyisd meg egy szakember linkjét, nyomd meg az **Úton vagyok** gombot, majd jelezz késést. A jelzés 10 másodpercig visszavonható, utána látszik a többieknél, és akkor megy a szimulált értesítés.
9. Az adminnál kattints a **Lezárás** gombra. A külső nézetek hibaoldalra váltanak, a munka az **Archívumba** kerül.

További bemutatható funkciók: naptár, keresés és szűrés, linkvisszavonás, **Lejárat szimulálása**, szimulált **Értesítések**.

## Visszaállítás

Az oldalsáv **Demó visszaállítása** gombja (mobilon a környíl ikon) minden változást és feltöltött fájlt töröl ebből a böngészőből.

## Korlátok

- Az adatok a böngészőben élnek (localStorage, IndexedDB), és nem szinkronizálódnak. A linkeket ugyanabban a böngészőben kell megnyitni, valódi telefonon nem működnek.
- A belépés és a linkkezelés szimuláció, a böngésző tárolója nem biztonsági határ.
- Az értesítések csak naplóbejegyzések, nem megy ki e-mail, SMS vagy push.
- A PWA-telepítés még nincs kész (M5).

## Parancsok

| Parancs | Feladat |
| --- | --- |
| `npm run dev` | Fejlesztői szerver |
| `npm run build` | Éles build |
| `npm run lint` | ESLint |
| `npm run typecheck` | Típusellenőrzés |
| `npm test` | Unit- és komponenstesztek |
| `npm run test:e2e` | Playwright asztali és mobilnézetben (első alkalommal: `npx playwright install chromium`) |
| `npm run check` | Lint, típusok, tesztek, build |

## Dokumentáció

- [Termékspecifikáció](docs/product-spec.md)
- [Architektúra](docs/architecture.md)
- [Adatmodell](docs/data-model.md)
- [Biztonság](docs/security.md)
- [Döntések](docs/decisions/)
- [Fejlesztési szabályok](CLAUDE.md)
