## [4.0.0] – Web, API und Android

- Erste stabile Version der 4er-Reihe. Gegenüber rc.6 bleiben die Funktionen und das Datenbankschema (016) unverändert.
- Signiertes Update für 32- und 64-Bit-ARM (40006) und neuer Web-Cache. Die APK enthält die App und benötigt keinen Expo-Entwicklungsserver.
- [Gerätetests](docs/android-abnahme.md) und [bekannte Einschränkungen](docs/freigabe-4.md).

## [4.0.0-rc.6] – Web, API und Android

- Android-Versionscode 40005. Der Build prüft die Firebase-Clientdatei auf Paketnamen und Projektangaben und lehnt Dienstkontoschlüssel ab. Der Empfang auf einem Gerät ist noch zu prüfen.
- Web-Cache für rc.6 erneuert und lesende Deployment-Prüfung ergänzt.
- Web-Sitzungen gegen verspätete Token-Antworten nach Abmeldung oder Kontowechsel abgesichert.
- Android wartet nach längerer Pause beim ersten API-Aufruf länger. Mobile Abhängigkeiten aktualisiert.
- Push-Konfiguration sichtbar gemacht und verspätete Expo-Fehler im Worker berücksichtigt.
- PostgreSQL-Sicherungen übernehmen TLS-Parameter und werden vor dem Umbenennen geprüft.
- [Prüfstand und Freigabeschritte](docs/freigabe-4.md)

## [4.0.0-rc.5] – Android-Startkorrektur

- Die Release-Optimierung erhält den von Room aufgerufenen Konstruktor von WorkDatabase_Impl. Ohne diesen Konstruktor konnte WorkManager in rc.4 vor dem Laden der Oberfläche abstürzen.
- Die Paketprüfung nutzt den Android SDK APK Analyzer, um den öffentlichen parameterlosen Konstruktor direkt im DEX-Code zu prüfen.
- Signiertes Update von rc.4 auf rc.5 (40004) auf einem Galaxy A13 mit Android 14 und 32-Bit-ARM geprüft. Startseite und Zugang sichtbar. Weitere Funktionstests siehe [Gerätecheckliste](docs/android-abnahme.md).

## [4.0.0-rc.4] – Android

- Eine gemeinsame APK für 32- und 64-Bit-ARM mit Versionscode 40003. Web und API bleiben auf rc.3.
- Android verkleinert Mahlzeitenfotos nach Zustimmung und verwirft die zusätzliche temporäre JPEG-Datei.
- Trennen unterbricht ausstehende Berechtigungsabfragen und Synchronisierungsschritte.
- Die Build-Pipeline erzeugt APK und AAB und prüft native Bibliotheken, API-Adresse und 3D-Modelle. Kürzere native Objektpfade auf Windows.

## [4.0.0-rc.3] – Fotoanalyse und Training

- Die Fotoanalyse unterstützt Cloudflare Workers AI. Web und Android berechnen Kalorien und Schätzspannen nach Portionskorrekturen neu.

- Training bündelt Übungsvorschau, Live-Training, Pläne, Verlauf und die 3D-Ansicht für Belastung und Erholung. Die 2D-Muskelkarten entfallen auf Web und Android.
- Die Web-Navigation bietet direkte Bereichslinks und eine Suche. Auf Android stehen die wichtigsten Bereiche oben in der Übersicht.
- Die Muskelanalyse unterstützt 365 Tage und liefert pro Muskel die Länge des Beobachtungszeitraums sowie die Satzzahlen der letzten sieben Tage. Keine Schemaänderung erforderlich.

## [4.0.0-rc.2] – Muskelanalyse und Android

- Interaktive 3D-Muskelanalyse mit Gewicht, Wiederholungen und Trainingshäufigkeit für vier Zeiträume.
- 56 animierte Standardübungen mit lokaler Anatomieansicht und passenden Übungsvorschlägen.
- Release-APK mit integrierter App und lokaler Signierung. Backend benötigt Alembic 016.

- Mahlzeitenvorlagen mit Suche, Favoriten und Übernahme ganzer Portionen ins Tagebuch auf Web und Android. Migration 015 erforderlich.
- Aktivität, Kennzahlen, Schnellaktionen und Wasser lassen sich pro Gerät und Konto umsortieren und zurücksetzen.

- Wasserprotokoll in der Übersicht für Web und Android mit optionalem Ziel, Wochenstatistik, Dashboard-Hinweis und optionaler Android-Push-Kategorie. Alembic 014 vor dem Backend-Start anwenden.

- Interaktive Muskelübersicht unter Fortschritt auf Web und Android. Die Auswahl auf der Vorder- und Rückansicht zeigt die letzte Einheit, Satzanzahl, Volumen und den Wochenverlauf.
- Die Fortschritts-API liefert den Auswertungsstichtag und Sätze je Muskelgruppe und Kalendertag. Keine Datenbankmigration erforderlich.

## [4.0.0-rc.1] – Web und Android

- Fotovorschläge mit Zutaten, Grammspannen, Rückfragen und expliziter Bestätigung. Neue Serverabhängigkeit Pillow. Modell optional über VISION_MODEL wählen.
- Übungsdetails mit Bewegungsphasen, Korrekturhinweisen und sieben schematischen Muskelregionen. Fachliche Abnahme offen.
- Schwarze Oberflächen mit orangefarbenen Aktionen, neue Icons, haptische Tasten und Zielringe auf Android.
- Apple-Client, Buildprofile und HealthKit-Module entfernt. Bestehende Datensätze bleiben lesbar. Datenbankstand 013 und API v1 bleiben erhalten.
- [Prüfplan und offene Freigaben](docs/fittrack-4.md).

### Enthaltene Vorarbeiten aus mobile/device-test

- 011 und 012 ergänzen optionale Plattformdaten an bestehenden Schritttagen. Die mobile App kann Apple Health, Health Connect und Bewegungssensoren lesen, offline puffern und importierte Tage löschen.
- 013 ergänzt verschlüsselte Expo-Push-Abonnements. Zeitsteuerung und Einrichtung siehe [Betrieb](docs/operations.md).
- Android ab API 26, Development-APK über GitHub Actions. Geräteprüfung und Store-Freigabe stehen aus.
- PyJWT, Kontoprüfung bei API- und WebSocket-Zugriff, weniger sensible Logdaten und aktualisierte Web- und Expo-Abhängigkeiten. Neue CI-Prüfungen für Migrationen und Clients.

## [3.0.0] - 2026-12-22

- Die Coach-API ersetzt Einzelantworten durch einen NDJSON-Stream mit kontogebundenem Verlauf. Web und mobile Clients gemeinsam aktualisieren.
- Ernährungstagebuch mit Open Food Facts und Barcode-Scanner, Training, Fortschrittsberichte und Expo-Client für Android und iOS.
- PostgreSQL sichern und `alembic upgrade head` bis 010 ausführen. Für KI-Antworten einen serverseitigen Anbieter konfigurieren. Keine signierten Geräte-Builds enthalten.

## [2.4.0] - 2026-11-19

### Added
- MET-based calorie estimator API (`/health-calc/calories`)
- Steps distance and kcal helpers (`/health-calc/steps`)
- Activity list and exercise→activity hint
- SPA Calculators page

## [2.3.0] - 2026-11-18

### Added
- Preferences form (unit, language, weekly goal, reminders)
- Change password and soft-delete actions in Settings
- Journal create form in SPA

## [2.2.0] - 2026-11-17

### Added
- Volume summary stats (avg/max/min)
- Training reminder gap helper
- Safe export filename builder
- StatCard component on streaks page

## [2.1.0] - 2026-11-16

### Added
- Intensity zones from RPE
- ISO week keys and workout counts by week
- User-facing error copy helpers
- ErrorBanner, friendly errors, copyText utility
- Badge on goals status

## [2.0.0] - 2026-11-15

### Added
- Personal record detection helpers and meta endpoint
- Weekly split suggestion (next training focus)
- Workout list client-side search
- LoadingBlock and Badge UI components
- Search query normalization domain helper

### Changed
- Application major version 2.0.0 portfolio milestone

## [1.9.0] - 2026-11-14

### Added
- Set volume helper and meta endpoint
- Rest timer suggestions by RPE
- Weekly volume delta percent
- CSV escape helper, goal deadline status
- EmptyState component and more document titles

## [1.8.0] - 2026-11-13

### Added
- Activity feed labels plus SPA activity page
- Weigh-in and goal create forms
- Password hints on registration
- Recovery hint card on the dashboard

### Fixed
- Goals page again loads `/goals/with-progress`

## [1.7.0] - 2026-11-12

### Added
- Notes preview, activity labels, password hints, notification priority
- Document titles on Goals/Coach/Streaks, shared date helper

## [1.6.0] - 2026-11-11

### Added
- Exercise name normalize, pagination meta, recovery hints
- Journal mood score, theme normalize
- Templates SPA page

## [1.5.0] - 2026-11-10

### Added
- Workout title normalize, duration bands, goal labels
- Streak milestones, BW trend helpers, coach sanitize
- SPA format helpers and document title hook

## [1.4.0] - 2026-11-09

### Added
- Create workout form in the SPA
- AI workout suggestions use recent workout title history

## [1.3.1] - 2026-11-08

### Added
- Download / install GUI buttons on home page (PWA prompt + GitHub releases link)

## [1.3.0] - 2026-11-08

### Added
- Dual app shell: desktop sidebar + mobile bottom navigation
- Shared features and API for laptop and phone

## [1.2.0] - 2026-11-07

### Added
- AI coach API (`/ai/suggest-workout`, `/ai/coach`)
- Rule engine by default; optional OpenAI via `OPENAI_API_KEY`
- SPA Coach page (`/coach`)

## [1.1.1] - 2026-11-06

### Added
- PWA manifest, service worker, installable icons
- Theme color and Apple web-app meta tags

## [1.1.0] - 2026-11-06

### Added
- Responsive layout: mobile drawer + desktop nav
- Safe-area insets and touch-friendly CSS

## [1.0.0] - 2026-11-05

### Added
- Public portfolio baseline (API + SPA + Docker)
- SMTP/dev email, optional Redis live backend
- Dashboard volume chart, MIT license

## [0.11.0] - 2026-11-04

### Added
- Account soft-delete endpoint
- Audit event helper and meta example
- Frontend Journal, Body weight, Exercises, Preferences pages

## [0.10.0] - 2026-11-03

### Added
- WebSocket live workout session tracking
- Live session HTTP status endpoint
- Live session domain event normalization
- Frontend Live session page

## [0.9.2] - 2026-11-02

### Added
- Volume trend endpoint (7d vs prior 7d)
- Body-weight week-delta endpoint
- Workout notes truncation helper
- Theme normalization helper
- Common timezones meta list
- Frontend Streaks page

## [0.9.1] - 2026-11-01

### Added
- Password strength scoring endpoint
- In-app notifications derived from workouts and goals
- Frontend Goals and Notifications pages

## [0.9.0] - 2026-10-31

### Added
- Refresh token model, rotation service and migration
- Email verification request/verify endpoints
- CSV export Content-Disposition attachment header
- Frontend: React + TypeScript + Vite + Tailwind (login, register, dashboard, workouts)

## [0.8.1] - 2026-10-30

### Added
- Rest interval suggestion endpoint for sets
- Muscle group normalization helpers
- Streak milestone labels
- Days until deadline on goals with-progress

## [0.8.0] - 2026-10-29

### Added
- Session duration band on workout metrics
- Goal on-track helper against schedule
- Journal mood polarity breakdown endpoint
- CSV export helpers
- Pagination clamp utilities and meta endpoint
- User display-name helper
- Empty dashboard defaults

## [0.7.2] - 2026-10-28

### Added
- Training frequency band on training-days endpoint
- PR improvement percentage versus previous best
- Favorites capacity hint on count endpoint
- Effective preferences snapshot endpoint
- Build channel metadata on meta/build
- Longest rest-gap domain helper

## [0.7.1] - 2026-10-27

### Added
- Average RPE on session metrics
- Goal status labels on with-progress list
- Template and journal counts
- Training-days summary endpoint
- Activity type labels helper

## [0.7.0] - 2026-10-26

### Added
- Session average working weight and volume load bands
- Consistency score endpoint under streaks
- Goal remaining_to_target on with-progress list
- Body-weight trend direction on delta
- Exercise name normalization and compound hints
- Template name normalization helpers
- User activity summary includes last-7-days count

## [0.6.5] - 2026-10-24

### Changed
- Weekly goal status includes window dates and status label
- Recovery snapshot includes actionable recommendation
- Workout metrics include peak estimated 1RM and density band
- PR check reports margin versus previous best
- Preferences language normalized to supported codes
- Goals list-with-progress enrichment endpoint

## [0.6.4] - 2026-10-23

### Added
- Weekly goal progress endpoint
- Workouts and body-weight counts
- Favorite existence check
- Meta build info
- Logout-all placeholder for multi-device sessions

## [0.6.3] - 2026-10-22

### Added
- Recovery status endpoint (rest days since last workout)
- Exercise name search
- Template rename action
- Journal mood statistics
- Active goals count

## [0.6.2] - 2026-10-21

### Added
- Workout session metrics endpoint
- Goal reopen action
- Latest body-weight lookup
- Preferences reset-to-defaults
- User activity summary
- Activity feed type filter

## [0.6.1] - 2026-10-20

### Added
- Stateless personal-record evaluation endpoint
- Journal title search
- Template duplicate action
- Favorites count endpoint

### Fixed
- Progress summary days clamp applied once

## [0.6.0] - 2026-10-19

### Added
- Goal completion endpoint
- Body-weight delta summary
- Composite index on workouts (user_id, performed_at)
- Workout set_number uniqueness validation

### Changed
- Session volume calculated in domain layer
- Workout and exercise repositories expose ownership/active lookups
- OpenAPI tag descriptions for major resource groups

## [0.5.1] - 2026-10-18

### Changed
- Goals list pagination and progress wiring refined
- Journal/exercises/workouts use shared page limits
- Meta version response uses VersionResponse schema
- Auth service uses shared message constants

## [0.5.0] - 2026-10-17

### Changed
- Goals API uses domain progress helpers and auto-complete
- Preferences normalize weight unit and weekly goal on write
- Streaks/summary/activity/journal wired through domain services
- Shared messages and status texts used in API errors

## [0.4.0] - 2026-10-12

### Added
- Journal entries API
- Exercise favorites
- Workout streaks
- Weekly summary
- Migration 003

# Changelog

## [0.2.0] - 2026-09-23

### Added
- Token refresh and change-password endpoints
- Logout endpoint (client-side token discard)
- Token expiry fields in login response
- Profile update and public user profile
- Password strength validation (digit + letter)
- Exercise search, muscle_group and equipment filters
- Workout title search and total volume on read
- Soft-delete for exercises and workouts
- Progress summary and personal-records endpoints
- Rate limiting on login
- Global exception handlers
- Paginated exercise list with total count
- Health and readiness probes

### Changed
- Auth responses include access_expires_in / refresh_expires_in


## [0.2.1] - 2026-10-05
### Added
- Exercise sort/order, seed-defaults, date filters on workouts
- Owner-only delete and reference checks for exercises
- Additional integration and unit tests

## [0.3.0] - 2026-10-10

### Added
- MIT LICENSE
- Workout CSV export (`GET /workouts/export/csv`)
- Stats dashboard & meta features endpoints
- Domain services, security policies, metrics, cache
- UserService wired in users router
- `.dockerignore`, `py.typed`
- Expanded unit/integration tests and docs



## [0.4.1] - 2026-10-14
### Added
- Domain helpers for summary and activity
- StreakService and shared version module
- Error code and HTTP header constants


## [0.4.2] - 2026-10-15
### Added
- Template domain layer, mapper, overview service
- Core limits, enums, and message constants
- Architecture and conventions docs


## [0.4.3] - 2026-10-16
### Added
- Preference domain layer and mappers
- Goal progress helpers and services
- Timezone, status text, path constants
