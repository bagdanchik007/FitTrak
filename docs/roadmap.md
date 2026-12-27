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
