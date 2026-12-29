# Testing guide

## Unit tests

- Services with mocked repositories
- Validators, pagination, value objects, cache

```bash
pytest tests/unit -v
```

## Integration tests

- Full HTTP stack via `httpx.AsyncClient`
- Real DB session overridden in `conftest.py`

```bash
pytest tests/integration -v
```

## Coverage

```bash
pytest --cov=app --cov-report=term-missing
```

Integration: test_preferences_normalize, test_goal_progress

New: test_workout_metrics_service, test_goal_reopen

New: test_recovery_service, test_recovery

New: test_weekly_goal_service, test_weekly_goal

## Layout und Navigation für FitTrack 4

Für die Browserprüfungen wird Microsoft Edge benötigt. Im Ordner frontend zuerst
`npm.cmd test` und `npm.cmd run build` ausführen. Die Skripte `node tests/photo.cjs`
und `node tests/coach.cjs` verwenden den Build. Für `node tests/overview.cjs` und
`node tests/routes.cjs` muss Vite auf localhost:5173 laufen.

Der Routentest benötigt eine isolierte Test-API auf 127.0.0.1:8020 und ein
kurzlebiges Zugriffstoken eines Testkontos in FT_TEST_TOKEN. Keine echten
Konten verwenden. Der Test prüft die Pfade aus App.tsx bei 320, 390, 768,
1024 und 1440 Pixeln auf Seitenfehler, Hintergrundfarbe, sichtbaren Inhalt
und horizontalen Überlauf. FT_SCREEN_DIR aktiviert optionale Screenshots
bei 390 Pixeln. Sie enthalten Kontoinhalte und gehören außerhalb des Repositories.

Im Ordner mobile die Skripte typecheck, lint und test ausführen.
`npx.cmd expo export --platform android` prüft das JavaScript-Bundle.
Für `node tests/navigation.cjs` den Webexport mit EXPO_PUBLIC_API_URL
`https://fittrack.test/api/v1` in dist/web erzeugen. Das Skript leitet
die Anfragen zur isolierten API auf 127.0.0.1:8019 und benötigt FT_TEST_MAIL
und FT_TEST_PASS für das Testkonto. FT_TEST_CATALOG=1 prüft zusätzlich
die Übungsdetails bei vorhandenem Standardkatalog. Der Webexport prüft die
Navigation bei 320, 390, 768 und 1200 Pixeln. Native Systemleisten, Tastatur,
SecureStore, Animationen und Bedienungshilfen zusätzlich auf Android prüfen.

## Vorstellung für Gäste

Die Einstiegsseite unter / und der Android-Bildschirm „Willkommen“ verwenden
gemeinsame Texte und das bereitgestellte Originalbild in frontend/src/welcome.
Bei einer aktiven Sitzung erscheint direkt die Übersicht. Das Bild ist für
die lokale Vorschau eingebunden. Vor der Veröffentlichung die Nutzungsrechte
klären oder ein eigenes Motiv einsetzen.

Der Webtest overview.cjs prüft zusätzlich die Startseite bei 320, 390, 768
und 1440 Pixeln, das Laden des Bildes sowie beide Links zu den Kontoformularen.
Der mobile Navigationstest prüft den Wechsel von der Vorstellung zur Registrierung,
zurück zur Anmeldung und nach dem Abmelden wieder zur Vorstellung.

## Muskelübersicht

Die Backend-Tests in tests/integration/test_analysis.py und
tests/unit/test_muscle_analysis.py prüfen Zeitgrenzen, Kontentrennung,
Gruppennamen und Satzsummen. frontend/tests/muscles.test.mjs prüft die
Trefferbereiche und einen Jahreswechsel. Die Browserläufe routes.cjs und
navigation.cjs prüfen Auswahl und Zeitraumwechsel. FT_MUSCLE_TEST=1 aktiviert
zusätzliche Prüfungen für ein isoliertes Testkonto mit je drei Sätzen
Brust heute und vor vier Tagen (je 10 × 40 kg), drei Rückensätzen gestern
und drei Beinsätzen vor zehn Tagen. Keine persönlichen Konten verwenden.

## Wasser

`tests/integration/test_water.py` prüft das Protokoll und die Bedingungen
für die Push-Erinnerung, `frontend/tests/water.test.mjs` die gemeinsamen
Client-Berechnungen. Bei den isolierten Routentests aktiviert
FT_WATER_TEST=1 Schreibzugriffe ausschließlich auf die Wasser-Endpunkte
der jeweiligen Test-API. Frische Testkonten verwenden, da die Tests Ziele
setzen und Mengen eintragen. Den Versand von Push-Mitteilungen separat
auf einem konfigurierten Android-Gerät mit aktivem Push-Dienst prüfen.
