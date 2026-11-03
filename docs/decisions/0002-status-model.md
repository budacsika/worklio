# 0002 – Munkalap-állapotok

Dátum: 2026-11-03. Állapot: elfogadva.

**Döntés:** a spec hét állapotát használjuk. A `draft` munkalap külső linkkel nem nyitható. A `cancelled` munkalapon a linkek élnek, hogy az ügyfél lássa a lemondást, a lezárás külön admin művelet. A munkavégző „Elkészültem” gombja a saját munkáját jelzi, a `completed` állapotot az admin állítja be (lásd [0005](0005-worker-progress.md)).

**Indok:** külső résztvevő ne váltson státuszt, a lezárás és a lejárat maradjon az egyetlen két végállapot.
