# Biztonság

## Az M1 demó nem biztonságos rendszer

A demó minden szabálya a böngészőben fut. A helyi tároló szerkeszthető, ezért nem valódi biztonsági határ. A szabályokat alkalmazásszinten szemlélteti, valódi személyes adat nem használható benne.

## Ami már most az éles modellt követi

- 256 bites véletlen token, csak a SHA-256 lenyomata tárolódik. Kiadás után a nyers token nem kérhető vissza, csak új adható ki.
- A link cseréje a régit visszavonja.
- Lezárás, lejárat és visszavonás után minden külső olvasás, írás és fájlletöltés elutasítva, a már nyitott oldalon is.
- A hibaoldalak nem mutatnak munkaadatot.
- A `/munkalap/` útvonalakon `Referrer-Policy: no-referrer` és `noindex` van.
- Az értesítési előnézet nem tartalmaz kommentet vagy helyszíni tudnivalót.

## Élesítés előtt kötelező

- Tokenellenőrzés és minden külső művelet szerveroldalon, sebességkorlátozással.
- Az útvonalba kerülő token miatt a szerver- és hosting-naplók szűrése, vagy a token cseréje rövid életű munkamenetre.
- RLS, privát tárhely, közvetítő letöltési végpont.
- Fájltartalom ellenőrzése: az M1 csak a böngésző által jelzett típust nézi.
- Kockázatelemzés a kapukódokra és kulcsátvételi információkra, ahogy a spec előírja.
