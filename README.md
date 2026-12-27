# sids-design-garage

## Öffentlicher Seitenaufrufzähler

- Cloudflare Pages: im Produktionsprojekt die D1-Datenbank `sdg-pageviews` unter Bindungen als `SDG_VIEWS` verbinden und danach neu bereitstellen.
- `pageviews.js` sendet bei sichtbaren Seitenladungen aller 15 Inhalte einen einzelnen gleich-originigen Aufruf an `/api/pageviews`. Es gibt keine Besucherkennung, kein Cookie und keine IP-Adresse in der Zählerdatenbank. Offensichtliche Bots werden übersprungen; die Summe ist keine Anzahl individueller Personen.
- `functions/api/pageviews.js` initialisiert bei der ersten gültigen Zählanfrage die Tabelle `sdg_pageviews` mit dem vereinbarten gerundeten Cloudflare-Startwert 11.140 (30 Tage bis 27.12.2026), sofern noch keine Zählerzeile existiert. Die Summe wird atomar erhöht. Ein GET auf `/api/pageviews` liest nur den aktuellen Wert und erhöht ihn nicht.
- Ist die Bindung nicht verfügbar, zeigt die Startseite weiterhin ausschließlich die datierte historische Zahl. Bestehende Zählerdaten bei späteren Deployments nicht zurücksetzen; neue HTML-Inhaltsseiten erhalten ebenfalls `<script defer src="/pageviews.js?v=2"></script>`.

- Eigene Aufrufe lassen sich pro Browser über `/?sdg-counter=off` ausschließen. `/?sdg-counter=on` hebt den Ausschluss wieder auf. Die einzige lokale Speicherung ist die optionale Ausschlusspräferenz; ausgeschlossene Seitenladungen rufen die Summe nur lesend ab. Die URL-Einstellung selbst wird nach Verarbeitung entfernt. Auf bereits gezählte Aufrufe hat sie keinen rückwirkenden Einfluss.
