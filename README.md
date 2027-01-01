# FitTrack

**[FitTrack im Browser öffnen](https://fittrak-bagdanchik007.pages.dev/)** · [KI-Coach ausprobieren](https://fittrak-bagdanchik007.pages.dev/coach)

Der Web-Chat nutzt Cloudflare Workers AI. [Serverkonfiguration und Speicherfristen](docs/free-hosting.md) · [Weitere KI-Anbieter](docs/ai-coach.md)


**Web, API und Android 4.0.0-rc.6** · [APK und Prüfsumme auf GitHub](https://github.com/bagdanchik007/FitTrak/releases/tag/v4.0.0-rc.6) · [Freigabeplan 4.0.0](docs/freigabe-4.md) · [Fotoanalyse und Projektplan](docs/fittrack-4.md) · [Betrieb](docs/operations.md)

## Android

Die Expo-App liegt in [mobile/](mobile/) und nutzt das bestehende Backend.
Mit Node.js 24 dort `npm ci` ausführen und einen Development-Build installieren.
[Einrichtung, WLAN, Tests und EAS-Profile](docs/mobile-app.md) erklären die weiteren Schritte.
Die signierte [Android-APK rc.4 für 32- und 64-Bit-ARM](https://github.com/bagdanchik007/FitTrak/releases/tag/v4.0.0-rc.4) funktioniert ohne Expo-Server. Die [Abnahme auf echten Geräten](docs/android-abnahme.md) und die Store-Freigabe stehen aus.

[Änderungen und Upgrade](CHANGELOG.md)

Backend: **FastAPI** · **Clean Architecture** · **SQLAlchemy 2.0** · **PostgreSQL** · **Docker**  
Frontend: **React** · **TypeScript** · **Vite** · **Tailwind CSS**

![Python](https://img.shields.io/badge/Python-3.12+-blue?logo=python)
![FastAPI](https://img.shields.io/badge/FastAPI-0.115+-009688?logo=fastapi)
![PostgreSQL](https://img.shields.io/badge/PostgreSQL-16-336791?logo=postgresql)
![React](https://img.shields.io/badge/React-18-61DAFB?logo=react)
![Docker](https://img.shields.io/badge/Docker-ready-2496ED?logo=docker)
![License](https://img.shields.io/badge/License-MIT-green)

---

## Features

- Clean Architecture (domain / application / infrastructure / API)
- Async FastAPI + SQLAlchemy 2.0 + Alembic
- JWT access + refresh tokens (rotation in DB)
- Email verification (SMTP or dev log)
- Exercises, workouts, goals, body weight, journal, favorites
- Streaks, weekly summary, volume trends, personal records
- WebSocket live session tracking (optional Redis snapshots)
- CSV export, soft deletes, feature flags
- React SPA with dashboard chart, live session UI, and more

---

## Quick start

### Prerequisites

- Python 3.12+ 
- Docker (for PostgreSQL) **or** local Postgres
- Node.js 20+ (for the frontend)

### 1. Environment

```bash
git clone https://github.com/YOUR_USERNAME/fittrack.git
cd fittrack
cp .env.example .env
```

Edit `.env`: set a strong `SECRET_KEY` (32+ chars). For local Postgres:

```env
DATABASE_URL=postgresql+asyncpg://fittrack_app:fittrack_app_secret@localhost:5432/fittrack
```

### 2. Database

```bash
docker compose up -d db
```

The Compose setup creates a restricted `fittrack_app` role for the API and
migrations. `POSTGRES_ADMIN_USER` is only used by PostgreSQL during initial
database creation; the API does not connect with that account. The init script
runs only for a new Docker data volume. For an existing volume, create the app
role once and set `DATABASE_URL` to that role before starting the API.

### 3. Backend

```bash
python -m venv .venv
# Windows Git Bash: source .venv/Scripts/activate
# Windows: py -m venv .venv && source .venv/Scripts/activate
pip install -e ".[dev]"
alembic upgrade head
uvicorn app.main:app --reload --host 0.0.0.0 --port 8000
```

- API: http://localhost:8000  
- OpenAPI: http://localhost:8000/docs  
- Health: http://localhost:8000/api/v1/health  

### 4. Frontend

```bash
cd frontend
npm install
npm run dev
```

- UI: http://localhost:5173  

### Full stack with Docker

```bash
docker compose up --build
```

---

## Project structure

```
app/
  api/v1/          # HTTP & WebSocket routers
  application/     # Services & DTOs
  domain/          # Pure domain logic
  infrastructure/  # DB models, repositories, Redis
  core/            # Config, security, feature flags
frontend/          # React + TypeScript + Tailwind SPA
migrations/        # Alembic
tests/             # Unit & integration
docs/              # Architecture & feature docs
```

---

## Documentation

- [Roadmap](docs/roadmap.md) — completed (v1.0.0)
- [Features](docs/features.md)
- [Architecture](docs/architecture-layers.md)
- [Live session](docs/live-session.md)
- [Deployment](docs/deployment.md)
- [Contributing](docs/contributing.md)

---

## License

MIT — see [LICENSE](LICENSE).


## Release ladder

See [docs/releases.md](docs/releases.md): **1.0.0** → **1.1.0** (responsive) → **1.1.1** (PWA) → **1.3.0** (AI coach).


Die API, Web-App und Expo-App werden gemeinsam versioniert. Vor dem Upgrade PostgreSQL sichern und mit `alembic upgrade head` auf dem Testbranch bis 013 migrieren. Für den Chat müssen die Clients NDJSON verarbeiten.

## FitTrack auf Deutsch

Nach der Einrichtung im Backend `alembic upgrade head` ausführen. Die neuen Seiten
benötigen PostgreSQL und ein angemeldetes Konto. Unter **Ernährung** Tagesziele
einrichten und Mahlzeiten erfassen, unter **Aktivität** die Schrittzahl speichern.
[Bedienung, Berechnungen und Grenzen](docs/fitness.md)

Unter **Ernährung → Lebensmittel suchen** Produkte nach Name oder Barcode
aus [Open Food Facts](https://world.openfoodfacts.org/) auswählen und als
Portion speichern. Benötigt Migration 009. [Einrichtung, Berechnung und Lizenz](docs/open-food-facts.md).

## Übungskatalog und mobile Bedienung

Vor dem Upgrade die bestehende PostgreSQL-Datenbank mit pg_dump sichern und
die Wiederherstellung in einer separaten Datenbank prüfen. Nach dem Upgrade
auf Revision 008 im gewünschten Konto unter **Trainingsplanung → Übungssuche**
einmal **Standardübungen ergänzen** wählen. Eigene Übungen bleiben erhalten.
Die Migration ordnet passenden vorhandenen Standards einen Katalogschlüssel zu.
Neue Übungen werden erst über die Schaltfläche ergänzt.

- [Einrichtung und Tests des Frontends](docs/frontend.md)
- [Bedienung und mobile Navigation](docs/app-shell.md)
- [API und zugehörige Nutzeraktionen](docs/api-views.md)
- [Übungsbilder und Lizenzen](docs/exercise-images.md)
- [Status der Web-App und Voraussetzungen für eine Installation](docs/download-app.md)

## Wassertracking

Unter **Übersicht → Wasser** buchen die Schaltflächen 250, 500 oder 750 ml
auf den angezeigten Tag. Unter **Trinkverlauf & Ziel** lassen sich eigene
Mengen eintragen, Einträge nach Bestätigung entfernen und frühere Tage
auswählen. Die Uhrzeit bezeichnet den Zeitpunkt der Eingabe. Beim Schließen
der Details springt die Karte wieder auf heute.

Trinkziel und Erinnerungsstunde sind freiwillig. Leeren und speichern
deaktiviert die jeweilige Einstellung. Der Hinweis erscheint im geöffneten
Dashboard ab der gewählten Stunde in Gerätezeit, bis das Ziel erreicht ist.
Ohne Ziel genügt ein Eintrag. Der Browser versendet keine Systemmeldungen.
Auf Android kann unter **Hinweise → Push-Mitteilungen → Trinkprotokoll** eine
zusätzliche tägliche Nachricht nach dem eigenen Push-Zeitplan aktiviert werden.
Dafür sind ein konfiguriertes Gerät und der [Push-Dienst](docs/operations.md)
erforderlich.

Vor dem Start der neuen Version das Datenbank-Backup prüfen und
`alembic upgrade head` ausführen. Revision 014 ergänzt water_entries und
water_settings. Revision 015 ergänzt meal_templates für Mahlzeitenvorlagen
und Favoriten. Unter „Übersicht anpassen“ lassen sich die vier oberen
Bereiche pro Konto und Gerät umsortieren. [Verhalten und API](docs/roadmap.md).

[Web-Testbetrieb mit Render, Neon und Cloudflare](docs/free-hosting.md)
