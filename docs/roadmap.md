### FitTrack 4 – Phase 2 · Vorlagen und persönliche Übersicht

Unter **Ernährung → Vorlagen & Favoriten** einen Tag mit Einträgen wählen.
Im Web „Aus Tagesprotokoll erstellen“ aufklappen. Eine bis 30 Portionen
auswählen, benennen und speichern. Die Suche findet Namen und Zutaten.
Favoriten stehen oben. Das Eintragen am ausgewählten Datum legt je Portion
eine neue Mahlzeit an. Mehrfaches bewusstes Eintragen zählt mehrfach.
Menge, Kategorie und Nährwerte entsprechen dem gespeicherten Stand.
Löschen einer Vorlage oder eines ursprünglichen Eintrags wirkt sich
nicht auf die anderen Kopien aus. Änderungen erfordern eine Verbindung.

Migration 015 ergänzt meal_templates. Unter /api/v1/meal-templates liefern
GET und POST die eigenen Vorlagen bzw. erstellen eine aus day, name und
meal_ids. PATCH /{id} ändert favorite, DELETE /{id} entfernt die Vorlage.
POST /{id}/apply/{day} liefert den aktualisierten Tagesbericht (JJJJ-MM-TT).
Alle Zugriffe prüfen das Konto über die bestehende Authentifizierung.

**Übersicht anpassen** verschiebt Aktivität, Kennzahlen, Schnellaktionen
und Wasser. Die Reihenfolge gilt je Konto und Gerät (Browser-Speicher
bzw. Android SecureStore). Zurücksetzen betrifft nur diese Reihenfolge.

Für die Browserprüfungen in frontend/tests/routes.cjs und
mobile/tests/navigation.cjs aktiviert FT_LIBRARY_TEST=1 Schreibzugriffe.
Nur mit einem frischen Testkonto in einer isolierten Datenbank verwenden.
Für heute genau eine Mahlzeit namens „Haferflocken“ anlegen.
FT_WATER_TEST=1 testet zusätzlich das Wasserprotokoll.

### FitTrack 4 – Phase 2 · Wasser

Die Dashboard-Karte zeigt manuell eingetragene Mengen. Ein Ziel wird nicht
vorgegeben. Der Fortschrittsbalken endet bei 100 %, die tatsächliche Summe
bleibt sichtbar. Die Woche umfasst den gewählten Kalendertag und sechs
Vortage. Der Durchschnitt teilt die protokollierte Gesamtmenge durch sieben.
Tage ohne Eintrag zählen mit 0 ml. Die Balken vergleichen die Einträge mit
dem höchsten Tageswert dieser sieben Tage.

Die folgenden Endpunkte unter /api/v1 verwenden die vorhandene Anmeldung.
Die Konto-ID kommt ausschließlich aus der Sitzung.

- GET /daily/{day}/water liefert Einträge, Tagesmenge, Wochenwerte und Einstellungen.
- POST /daily/{day}/water speichert ml als ganze Zahl von 1 bis 5000.
- DELETE /daily/{day}/water/{entry_id} entfernt einen eigenen Eintrag für diesen Tag.
- PUT /daily/water/settings setzt goal_ml (1 bis 10000) und reminder_hour (0 bis 23). Beide Felder erlauben null.

Diese Grenzen dienen der Eingabeprüfung und sind keine Trinkempfehlungen.
Die Tageszuordnung folgt dem lokalen Datum im Format JJJJ-MM-TT, der
Erfassungszeitpunkt wird separat mit Zeitzone gespeichert. Auf Android
sind bereits geladene Daten bei Netzverlust lesbar. Änderungen benötigen
eine Verbindung.

### FitTrack 4 – Phase 2 · Muskelübersicht und Erholung

Unter **Fortschritt** lassen sich Brust, Rücken, Schultern, Rumpf, Beine,
Bizeps und Trizeps auf der Körpergrafik oder über beschriftete Schaltflächen
auswählen. Eigene Gruppen bleiben in der Liste verfügbar. Die orange Markierung
zeigt die gewählte Region. Sie sagt nichts über den Erholungsgrad aus.

Für 7, 30, 90 oder 365 Tage werden die Sätze der Hauptmuskelgruppe, das
Volumen aus Gewicht × Wiederholungen und die Übungen angezeigt. Ein Satz
ohne Gewicht trägt zum Satzzähler bei, zum Volumen mit 0 kg. Die Tagesleiste
zeigt immer die letzten sieben Kalendertage bis zum angezeigten Datenstand.
Die Pause ist die Differenz zwischen dem jüngsten erfassten Trainingstag
im Zeitraum und dem Serverdatum. Fehlende Einträge erlauben keine Aussage
über die Erholung.

Die bestehende authentifizierte Route `GET /api/v1/progress/analysis?days=30`
liefert zusätzlich `as_of` und je Muskelgruppe `daily_sets` mit Datum und
Satzanzahl. Sie nutzt dieselben nutzerbezogenen, abgeschlossenen Sätze mit
positiven Wiederholungen wie die Kraftauswertung. Gelöschte oder zukünftige
Trainings zählen nicht mit. Die Erweiterung benötigt keine Migration.

### FitTrack 4 – Phase 2 · Trainingsassistent

Im Trainingsprotokoll zeigen Web und Android pro Übung die bestehende
Steigerungsempfehlung aus den gespeicherten Sätzen. Für die Orientierung
vergleicht FitTrack die beste Last und die Wiederholungen bei dieser Last
an den letzten beiden Trainingstagen. Es ändert keine Eingaben automatisch.

Nach Auswahl eines Satzes und Eingabe der Wiederholungen kann der
Pausenvorschlag gestartet werden. Mit RPE nutzt FitTrack die bestehende
Belastungsregel für Mehrgelenksübungen als Standard, sonst Wiederholungen
und Zusatzgewicht. Alternativ sind 60, 90 oder 120 Sekunden wählbar.
Der Timer lässt sich um 15 Sekunden verlängern oder beenden. Er gilt für
das geöffnete Formular und benötigt keine Hintergrundberechtigung.
Beim Schließen des Formulars endet er. Es gibt keinen Systemalarm.

### FitTrack 4 – Phase 1 · Oberfläche

- [x] Schwarz-orange Gestaltung in Web und Android mit gemeinsamen Farben je Plattform, Karten, Formularen und Navigation
- [x] Tagesübersicht mit animiertem Schrittring, Schnellzugriffen und einblendbarem Wochenbericht
- [x] Coach startet dunkel und lässt sich auf ein helles Farbschema umstellen
- [ ] Native Darstellung auf Android-Smartphone und Tablet prüfen, einschließlich großer Schrift und reduzierter Bewegung

### 2.4.0
- [x] Calorie calculator (MET × weight × time)
- [x] Step distance and kcal estimates
- [x] SPA Calculators page
- [x] Exercise activity hint for calorie mode

### 2.3.0
- [x] Preferences SPA form (unit, language, weekly goal)
- [x] Change password from Settings
- [x] Soft-delete account action from Settings
- [x] Journal create form in SPA

### 2.2.0
- Volume summary, reminders, StatCard

### 2.2.x roadmap polish
- [x] SPA workouts CSV export download
- [x] Export domain header / row helpers
- [x] Soft-delete user-facing copy helpers
- [x] Progress bars & mm:ss on live/coach polish


### 2.1.0
- Intensity zones, week counts, error UX polish

### 2.0.0
- PRs, split suggestions, workout search — major milestone

### 1.9.0
- Set volume, rest timer, volume delta, deadline status

### 1.8.0
- Activity page, weigh-in form, goal form, recovery card

### 1.7.0
- Notes preview, activity labels, SPA document titles

### 1.6.0
- Templates UI, pagination meta, recovery hints

### 1.5.0
- Domain polish: titles, bands, milestones, coach sanitize

### 1.4.0
- SPA workout logging + history-aware AI suggestions

### 1.3.0
- Desktop sidebar + mobile bottom nav (one app, two shells)

### 1.2.0
- PWA + AI coach (rules / optional OpenAI)

# Roadmap

## Status: **Complete (v1.0.0)**

All planned portfolio features are implemented.

## Core

- [x] Auth (register, login, refresh, change password, logout)
- [x] Exercises & workouts CRUD + soft delete
- [x] Progress summary & personal records
- [x] Stats dashboard
- [x] Docker, Alembic, CI, tests

## Platform

- [x] Refresh token rotation stored in DB
- [x] Email verification + SMTP/dev delivery
- [x] Export workouts as CSV
- [x] WebSocket live session tracking
- [x] Optional Redis snapshot backend for live sessions
- [x] Frontend (React + TypeScript + Vite + Tailwind)
- [x] Journal, favorites, streaks, weekly summary
- [x] Notifications, password strength, Goals UI
- [x] Volume trend, week-delta, Streaks UI
- [x] Account soft-delete + audit events
- [x] SPA screens: Journal, Body weight, Exercises, Preferences, Live
- [x] Dashboard volume chart (responsive SVG)

## Releases

### 1.0.0 — Production-ready portfolio release
- SMTP email delivery, Redis live backend, dashboard chart, roadmap complete

### 0.11.0
- Soft-delete, audit, more SPA screens

### 0.10.0
- WebSocket live session

### 0.9.x
- Refresh tokens, email verification tokens, frontend baseline
