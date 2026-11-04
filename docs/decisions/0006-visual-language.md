# 0006 – Vizuális nyelv

Dátum: 2026-11-04. Állapot: elfogadva, az első tinta-lime irányt váltja.

**Döntés:** „Kék élő állapot”, a felhasználó által három irány közül kiválasztott A és C ötvözete. Fehér felület, mélykék (`#12305C`) és kék (`#1D5FD1`) színek, Inter betű, oldalsó menü, rendezett táblázat. Mobilon a legnagyobb elem az élő állapot a lépésjelzővel. A Munkalapok oldalon négy státuszgomb mutatja a darabszámokat, és szűr is.

**Indok:** a vevő a cégvezető, őt modern, megbízható szoftverrel kell lenyűgözni, a napi használók viszont egyszerű felhasználók. A tinta-lime túl fiatalos és túl technológiai volt. A kiemelések erős kontrasztja viszont megmaradt.

**Következmény:** az állapotszínek jelentése állandó: kék a munka, zöld a kész, narancs a késés és figyelmeztetés, piros a biztonság és lezárás. Új képernyőn is ezt kell követni. A logó felirata sötét háttéren nem olvasható, ezért sötét fejlécen az ikon és fehér szöveg szerepel, a teljes logó csak világos háttérre kerül. A méretek a `public/brand` mappában, a böngészőikonok az `src/app` mappában vannak, az eredeti fájlból kivágva. Vektoros logó esetén ezeket érdemes újragenerálni.
