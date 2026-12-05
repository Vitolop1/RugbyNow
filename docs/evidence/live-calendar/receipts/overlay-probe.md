# Fresh Verifier — identidad del partido

Checkout /home/pc/rugbynow-calendar-fresh-final, HEAD 17b5b82. Leí overlayAgendaObservation y su prueba específica.

Comando: PATH=/home/pc/.local/bin:/usr/bin:/bin node --import tsx --test tests/livePresentation.formal.test.ts

- GREEN inicial: 5/5, salida 0.
- RED: sustituí solo e.matchId===row.id por e.matchId!==row.id en lib/livePresentation.ts. Salida 1, 4/5. El test team live overlay uses actual agenda identity and timestamp; snapshot metadata remains intact falló con AssertionError [ERR_ASSERTION], valor real NS, esperado LIVE.
- Restauré lib/livePresentation.ts byte a byte y comprobé git diff --quiet HEAD -- lib/livePresentation.ts.
- GREEN restaurado: 5/5, salida 0. Sin build ni navegador.
