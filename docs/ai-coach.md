# FitTrack Coach

Web und Expo verwenden dieselben authentifizierten FastAPI-Routen und den gemeinsamen Chat-Controller in `frontend/src/api/chat.ts`. Die mobile App benötigt beim Build den vollständigen Checkout und nach Installation von expo-clipboard einen neuen Development-Build.

## Einrichtung

1. Im Repository die ignorierte Backend-Datei `.env` lokal schützen. Nur dort oder in der geschützten Serverumgebung `GEMINI_API_KEY` setzen. Den Schlüssel aus [AI Studio](https://aistudio.google.com/apikey) nur für die Gemini API freigeben. Geteilte Schlüssel widerrufen und ersetzen. Keine Schlüssel in VITE-, EXPO_PUBLIC-Variablen oder Build-Archiven.
2. Standard ist `GEMINI_MODEL=gemini-3.1-flash-lite`. Modellzugang und Kontingent beim Anbieter prüfen. Ist nur `OPENAI_API_KEY` konfiguriert, wird gpt-4o-mini verwendet. Kein automatischer Anbieterwechsel bei Fehlern. Ohne Konfiguration bleibt der Verlauf lesbar, Senden ist deaktiviert.
3. PostgreSQL sichern, aus dem Projektverzeichnis `alembic upgrade head` ausführen und Backend neu starten. Für Web und Mobile jeweils `npm ci` im jeweiligen Ordner. In Produktion TLS, keine Protokollierung von Headern, Nachrichten oder SQL-Parametern, Proxy-Pufferung für den Stream ausschalten. Timeouts über 90 Sekunden setzen.
4. Unter Coach eine Frage stellen. Der erste abgeschlossene Austausch legt den Chat an. Verlauf öffnet gespeicherte Gespräche, Neuer Chat startet ohne Kontext. Neu generieren ersetzt die letzte Antwort erst bei Erfolg. Löschen entfernt den Verlauf aus der aktiven Datenbank. Die separate Trainingsplanung und Tageshinweise funktionieren weiterhin ohne KI-Anbieter.

## API und Datenschutz

- GET `/api/v1/ai/chats` liefert die eigenen Titel und Versionen, GET und DELETE `/api/v1/ai/chats/{id}` lesen bzw. löschen nur eigene Chats. Migration 010 ergänzt coach_chats mit Benutzerbezug und JSONB-Nachrichten.
- POST `/api/v1/ai/coach` akzeptiert `{"message":"Wie plane ich eine Trainingswoche?"}`. Zum Fortsetzen id und version mitsenden. Für erneutes Generieren retry=true ohne Text. NDJSON enthält delta-Fragmente und abschließend id und version oder error. Versionskonflikte erfordern Neuladen. Frühere Clients mit external-Feld aktualisieren.
- Pro Anfrage maximal 2.000 Zeichen Eingabe, sechs vorherige Frage-Antwort-Paare bis 12.000 Zeichen und 2.048 Ausgabetokens. 100 Paare pro Chat. Zwölf Anfragen je Minute pro IP und Prozess. Für mehrere Instanzen zentrale Limits und Budgetwarnungen beim Anbieter einrichten.
- Der konfigurierte Anbieter erhält Nachrichten und jüngsten Kontext. Nur bei fitness=true für die jeweilige Anfrage zusätzlich Tagesziele, Kalorienschätzung, Makros, bis zu zwölf Lebensmittelnamen, Schritte, Distanz, Wochenfortschritt und bis zu drei Gewichtsmessungen. Der angehängte Datensatz wird nicht als eigene Nachricht gespeichert. Angaben können in Antworten und dadurch in späterem Kontext stehen. Für einen unabhängigen Kontext einen neuen Chat öffnen. Kostenlose [Gemini-Tarife](https://ai.google.dev/gemini-api/docs/pricing) können Eingaben zur Produktverbesserung verwenden. Keine sensiblen Angaben senden. Datenbank und Backups vor Fremdzugriff schützen.
- Keine automatische medizinische Bewertung. Modellantworten können falsch sein. Die Tagesstatistiken und der Trainingsvorschlag sind eigenständige Berechnungen, keine Chatantworten.

## Prüfen

Backendtests nur mit isolierter Testdatenbank ausführen. `pytest tests/integration/test_chat.py` prüft Stream, Fehler und Zugriffsschutz mit ersetztem Anbieter. Nach dem Web-Build im frontend-Ordner `node tests/coach.cjs` mit installiertem Edge ausführen. Der Test verwendet lokale Testantworten. Eine Live-Prüfung benötigt einen gültigen Schlüssel und kann Kontingent verbrauchen.

## Wearables


Derzeit kein Anbieter und keine Synchronisierung. Die Schnittstelle WearableProvider
in app/application/interfaces/wearable.py trennt Verbindung pro Konto und
gemessene Schritte pro Datum. None steht für fehlende Daten, null Schritte sind
ein Messwert. Vor einem Import fehlen Plattformwahl, Anbieteradapter, registrierte
Anwendung mit Weiterleitungsadresse, Zugangs- und Leserechte, Einwilligung,
sichere Tokenverwaltung und Regeln für Überschneidungen mit manuellen Einträgen.
Ein API-Schlüssel allein aktiviert keinen Import.


## Geänderte Komponenten

- Backend in `app/` mit `api/v1/ai.py`, `schemas/coach.py`, `core/config.py`, `application/services/{ai_coach_service,chat_service}.py`, `domain/ai/{__init__,services}.py` sowie `infrastructure/database/models/{__init__,chat}.py`. Die Tabelle kommt aus `migrations/versions/010_chats.py`. Entfernt wurden die festen Antworten coach_reply und personal_reply, das synchrone Einzelfrageverfahren und `app/domain/ai/prompt_safety.py`. Pydantic validiert die Eingabe, Zeilenumbrüche bleiben erhalten.
- Web in `frontend/src/` mit `api/{ai,chat,client}.ts`, `pages/Coach.tsx`, `pages/coach.css` und dem ausgelagerten `pages/TrainingTools.tsx`. Die frühere Einzelantwort mit lokalem Ersatz entfällt.
- Expo in `mobile/` mit `metro.config.js`, `src/{Coach,More}.tsx` sowie `src/{client,session}.ts`. Beide Clients aktualisieren package.json und package-lock.json.
- Tests in `tests/integration/test_{chat,insights}.py`, `tests/unit/test_{ai_domain,mobile_coach}.py`, `frontend/tests/coach.cjs` und `mobile/tests/navigation.cjs`. Der frühere Test `tests/unit/test_prompt_safety.py` entfällt zugunsten der Kontextprüfung.
- Einrichtung in `.env.example`, `README.md`, `docs/api-views.md`, `docs/mobile-app.md` und diesem Dokument.
