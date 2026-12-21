# Frontend

React, TypeScript, Vite und Tailwind. Manrope und die Symbole werden lokal
aus den npm-Abhängigkeiten bereitgestellt.

```sh
cd frontend
npm ci
npm run dev
```

Vite leitet /api einschließlich WebSocket an FastAPI auf Port 8000 weiter.
Im Browser http://localhost:5173 öffnen. Ein abweichender API-Pfad ist über
VITE_API_BASE möglich. VITE_WS_HOST erwartet Host und optional Port ohne Schema.
In Produktion die SPA-Routen auf index.html zurückführen und /api separat
weiterleiten. Für /api/v1/ws/live-session muss das WebSocket-Upgrade funktionieren.

## Prüfen

- npm run build führt die TypeScript-Prüfung aus und baut dist. Mit
  npm run preview den Produktionsbuild lokal prüfen.
- Backendtests mit pytest ausschließlich gegen eine getrennte Testdatenbank
  ausführen. Für Endpunktverträge siehe /api/v1/openapi.json.
- Mit einem Testkonto bei 320, 375, 768, 1024 und 1440 Pixeln alle
  [Ansichten](api-views.md) öffnen. Dokumentbreite und Fensterbreite vergleichen.
  Zusätzlich einen Satz aufklappen, eine Übung mit und ohne Foto öffnen,
  den Ernährungstag wechseln und die Zeiträume der Fortschrittsansicht testen.
- Live-Satz zählen, beenden und ins Formular übernehmen. Ohne Speichern
  darf kein neues Training entstehen. Bei einem zweiten Konto dürfen die
  privaten Daten des ersten Kontos nicht erscheinen.

[Navigation](app-shell.md) · [Installationsstatus](download-app.md)
