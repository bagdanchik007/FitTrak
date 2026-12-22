# API und Ansichten

Stand der lokalen OpenAPI-Beschreibung mit 134 HTTP-Operationen unter `/api/v1`. Zusätzlich überträgt `WS /ws/live-session` Sitzungsstatus, Übungswechsel, bestätigte Sätze und das Ende des Live-Trainings.

Die API-Zuordnung beschreibt die Aufrufstellen. Die Lebensmittelintegration wird in einer getrennten Testdatenbank geprüft. Die Übersicht ist kein Nachweis eines manuellen Durchlaufs jeder möglichen Eingabe.

## foods

Die drei Endpunkte erfordern ein Zugriffstoken. Der Produktcache enthält nur öffentliche Daten.

- GET `/foods/search?q=Haferflocken` liefert die Suchvorschau.
- GET `/foods/barcode/{barcode}` liefert Produktdetails mit lokaler ID und Version.
- GET `/foods/{food_id}` liefert das lokal gespeicherte Produkt per UUID.
- POST `/daily/{day}/meals` akzeptiert auch food_id, version, quantity, quantity_unit,
  meal_type und bei Bedarf confirmed. Die Antwort enthält den aktualisierten
  Tagesbericht mit totals und remaining. [Erklärung](open-food-facts.md)

## daily

Schritte und Ernährung · Tag öffnen, Profil oder Schritte ersetzen, Mahlzeiten hinzufügen und entfernen

- GET `/daily/{day}`
- PUT `/daily/{day}/profile`
- PUT `/daily/{day}/steps`
- POST `/daily/{day}/meals`
- DELETE `/daily/{day}/meals/{meal_id}`

## auth

Anmeldung, Registrierung und Profil · Token erneuern, Passwort ändern, E-Mail bestätigen und Sitzungen abmelden

- POST `/auth/register`
- POST `/auth/login`
- POST `/auth/refresh`
- POST `/auth/change-password`
- POST `/auth/logout`
- POST `/auth/logout-all`
- POST `/auth/request-verification`
- POST `/auth/verify-email`
- GET `/auth/verification-status`

## users

Profil und Übersicht · eigenes Konto lesen, Name ändern, Aktivität laden, Profil exportieren und Konto deaktivieren

- GET / PATCH `/users/me`
- GET `/users/{user_id}`
- GET `/users/me/activity-summary`
- POST `/users/me/soft-delete`

## exercises

Übungssuche · filtern, Details öffnen, Standards ergänzen, ähnliche Namen suchen, eigene Einträge pflegen

- POST / GET `/exercises`
- GET / DELETE / PATCH `/exercises/{exercise_id}`
- POST `/exercises/seed-defaults`
- GET `/exercises/search`

## workouts

Trainings · Liste, Filter, CSV, Details, Kennzahlen, Erfassung, Korrektur, Pausen und Entfernen

- POST / GET `/workouts`
- GET / DELETE / PATCH `/workouts/{workout_id}`
- GET `/workouts/export/csv`
- GET `/workouts/{workout_id}/metrics`
- GET `/workouts/count`
- GET `/workouts/rest-suggestion`

## progress

Wochenbericht, Kraft und Muskelgruppen · Tagesvolumen, Zeitraum, Bestleistungen und Rekordvorschau

- GET `/progress/summary`
- GET `/progress/personal-records`
- POST `/progress/personal-record/check`
- GET `/progress/analysis`

## stats

Übersicht · Gesamtsummen

- GET `/stats/dashboard`

## meta

Hilfsfunktionen

- GET `/meta/version` · Profil · Version
- GET `/meta/features` · Profil · Unterstützung für Live-Training
- GET `/meta/build` · Profil · API-Version
- POST `/meta/password-strength` · Registrierung · freiwillige Prüfung auf dem FitTrack-Server per POST
- GET `/meta/set-volume` · Trainingsformular · Satzvolumen
- GET `/meta/rest-suggestion` · Trainingsformular · Pause nach Belastung
- GET `/meta/next-split` · Übersicht · möglicher Trainingsschwerpunkt
- GET `/meta/intensity-zone` · Trainingsformular · Belastungsstufe
- GET `/meta/volume-summary` · Fortschritt · mittleres und höchstes Volumen pro Abschnitt

### Technische Helfer ohne eigenen Frontend-Aufruf

Für Übersetzungen, Zeitformatierung, lokale Vorschauen und bereits zusammengefasste Fachwerte nutzt die Oberfläche die deutsche Darstellung oder die jeweilige Fach-API. Freitextnotizen werden nicht für eine Vorschau in eine URL geschrieben. Für das Audit-Beispiel gibt es keine Nutzeraktion.

- GET `/meta/pagination`
- GET `/meta/timezones`
- GET `/meta/audit-example`
- GET `/meta/duration-band`
- GET `/meta/goal-progress-label`
- GET `/meta/recovery-hint`
- GET `/meta/page-meta`
- GET `/meta/notes-preview`
- GET `/meta/activity-label`
- GET `/meta/volume-delta`
- GET `/meta/personal-record`
- GET `/meta/error-message`
- GET `/meta/consistency-band`
- GET `/meta/live-status-label`
- GET `/meta/should-remind`
- GET `/meta/slug`
- GET `/meta/progress-view`
- GET `/meta/format-mmss`
- GET `/meta/soft-delete-copy`

## goals

Ziele · Überblick, Bearbeitung mit Fortschritt, Abschluss, Wiederöffnung und Entfernen. Profil · JSON-Export

- POST / GET `/goals`
- GET `/goals/{goal_id}/progress`
- PATCH / DELETE `/goals/{goal_id}`
- POST `/goals/{goal_id}/complete`
- POST `/goals/{goal_id}/reopen`
- GET `/goals/active-count`
- GET `/goals/with-progress`

## body-weights

Körpergewicht · Verlauf, letzter Wert, Anzahl, Veränderungen, Eingabe, Korrektur und Entfernen

- POST / GET `/body-weights`
- GET `/body-weights/delta`
- GET `/body-weights/latest`
- GET `/body-weights/count`
- GET `/body-weights/week-delta`
- PUT / DELETE `/body-weights/{entry_id}`

## templates

Trainingsplanung · Pläne erzeugen, laden, kopieren, umbenennen, starten und löschen. Training als Plan speichern. Übersicht · Anzahl

- GET / POST `/templates`
- GET / DELETE `/templates/{template_id}`
- POST `/templates/{template_id}/duplicate`
- PATCH `/templates/{template_id}/rename`
- GET `/templates/count`
- POST `/templates/generate`
- GET `/templates/progression`

## preferences

Profil · Einstellungen laden, speichern, wirksame Werte prüfen und zurücksetzen

- GET / PUT `/preferences/me`
- POST `/preferences/me/reset`
- GET `/preferences/me/effective`

## activity

Verlauf · nach Training und Körpergewicht filtern

- GET `/activity/feed`

## journal

Tagebuch · Einträge erstellen, ändern, entfernen, durchsuchen und Stimmung auswerten

- POST / GET `/journal`
- PATCH / DELETE `/journal/{entry_id}`
- GET `/journal/search`
- GET `/journal/mood-stats`
- GET `/journal/count`
- GET `/journal/mood-polarity`

## favorites

Übungssuche · markieren, entfernen, zählen, filtern und aktuellen Status im Detail laden

- GET / POST `/favorites`
- DELETE `/favorites/{exercise_id}`
- GET `/favorites/count`
- GET `/favorites/exists/{exercise_id}`

## streaks

Trainingsserie · aktuelle und längste Serie, Erholung und Anteil der Trainingstage

- GET `/streaks/me`
- GET `/streaks/me/recovery`
- GET `/streaks/me/consistency`

## summary

Übersicht · Wochenbericht, Ziel, Trainingstage und Vergleich mit der Vorwoche

- GET `/summary/weekly`
- GET `/summary/weekly-goal`
- GET `/summary/training-days`
- GET `/summary/volume-trend`

## notifications

Hinweise · fällige Ziele, erste Einheit oder nächste Planung öffnen

- GET `/notifications`

## live-session

Live-Training · laufende Sitzung erkennen

- GET `/live-session/status`

## ai

Coach und Übersicht · Nachrichten und jüngster Kontext gehen an den Anbieter, Fitnessdaten nur nach Auswahl. Siehe [KI-Chat](ai-coach.md).

- POST `/ai/suggest-workout`
- POST `/ai/coach` (NDJSON-Stream)
- GET `/ai/chats`
- GET und DELETE `/ai/chats/{id}`
- GET `/ai/insights`

## health

Profil · Verbindung, Datenbankbereitschaft und Version prüfen

- GET `/health`
- GET `/health/ready`
- GET `/health/version`

## health-calc

Rechner · Aktivitätsliste, Zuordnung aus einer Übung, Verbrauch und Strecke schätzen

- GET `/health-calc/calories`
- GET `/health-calc/steps`
- GET `/health-calc/activities`
- GET `/health-calc/exercise-activity`
