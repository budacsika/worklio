# 0001 – Az M1 demó adatai a böngészőben élnek

Dátum: 2026-11-03. Állapot: elfogadva.

**Döntés:** a mock adattár localStorage-ot, a fájlok IndexedDB-t használnak, a szolgáltatások a böngészőben futnak.

**Indok:** a demó így szerver, fiók és titok nélkül fut. A memóriában tartott szerveroldali mock Vercelen nem lenne megbízható.

**Következmény:** a link csak ugyanabban a böngészőben működik, valódi telefonon nem. A mobilnézet keskeny ablakban mutatható be. Többeszközös bemutatóhoz közös háttértár kell.
