# 0005 – Szakemberenkénti előrehaladás

Dátum: 2026-11-04. Állapot: elfogadva.

**Döntés:** az „Úton vagyok”, „Megérkeztem”, „Késem” és „Elkészültem” jelzés önálló esemény a `job_events` táblában, résztvevőhöz kötve. A szakember aktuális állapotát ezekből számoljuk. A jelzések nem változtatják a munkalap státuszát, a lezárás az admin feladata. Ha minden szakember végzett, az admin csak figyelmeztetést kap.

**Indok:** egy munkán több szakember dolgozhat, eltérő időben. Az eseménynapló később a teljesítés külön nyilvántartásának is alapja lehet.

**Visszavonás:** a jelzés 10 másodpercig visszavonható, addig csak a küldője látja, és értesítés sem megy. A rögzítés minden olvasásnál lefut, ezért akkor sem vész el a jelzés, ha a szakember bezárta az oldalt. A „Küldés most” azonnal rögzít. Élesben ezt ütemezett szerveroldali feladat egészíti ki, különben az értesítés a következő olvasásig várna.

**Következmény:** a szolgáltatás elutasítja a folyamattal ellentétes jelzést, például a megérkezés utáni késést. Várakozó jelzés mellett nem küldhető új jelzés. A 10 másodperc után a jelzés már nem vonható vissza.
