# 0005 – Szakemberenkénti előrehaladás

Dátum: 2026-11-04. Állapot: elfogadva.

**Döntés:** az „Úton vagyok”, „Megérkeztem”, „Késem” és „Elkészültem” jelzés önálló esemény a `job_events` táblában, résztvevőhöz kötve. A szakember aktuális állapotát ezekből számoljuk. A jelzések nem változtatják a munkalap státuszát, a lezárás az admin feladata. Ha minden szakember végzett, az admin csak figyelmeztetést kap.

**Indok:** egy munkán több szakember dolgozhat, eltérő időben. Az eseménynapló később a teljesítés külön nyilvántartásának is alapja lehet.

**Következmény:** a szolgáltatás elutasítja a folyamattal ellentétes jelzést, például a megérkezés utáni késést. Téves jelzés visszavonására még nincs külön művelet.
