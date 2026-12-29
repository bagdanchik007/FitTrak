# FitTrack Web im kostenlosen Testbetrieb

Der Branch deploy/free enthält einen separaten Stand für das Web.
Eine lokale Datenbank, Testkonten und das private Begrüßungsbild sind nicht enthalten.
Der Branch main bleibt unverändert. Für eine öffentliche Freigabe mit echten
Gesundheitsdaten müssen die Datenschutz- und Betriebspunkte in operations.md geklärt sein.

## Neon Free

Für den API-Dienst eine leere PostgreSQL-Datenbank in Frankfurt verwenden.
Die direkte Verbindung ohne Pooler im Dienst als DATABASE_URL hinterlegen.
Die Verbindung wird für asyncpg auf ssl=verify-full mit Zertifikatsprüfung
umgestellt. Ein libpq-spezifischer channel_binding-Parameter wird nicht verwendet.
Zugangsdaten ausschließlich in den geschützten Einstellungen hinterlegen.

## Render Free

Für den Web-Service den Branch deploy/free und die Einstellungen aus render.yaml
verwenden. Vor dem Start läuft Alembic. Eine Instanz und einen Worker nutzen.
Der einfache Statuspfad lautet /api/v1/health. /api/v1/health/ready prüft
zusätzlich die Datenbank. Die erste Anfrage nach einer Ruhephase kann länger dauern.
CORS_ORIGINS ist eine JSON-Liste mit genau der HTTPS-Origin der Pages-Website
ohne abschließenden Schrägstrich. Während der Einrichtung ist [] zulässig.
Für KI ist ein eigener, neuer serverseitiger Anbieterzugang erforderlich.
Keine kostenpflichtigen Worker oder Cronjobs aktivieren.

## Cloudflare Pages Free

Als Produktionsbranch deploy/free, als Root frontend und als Ausgabeverzeichnis
dist auswählen. Der Build-Befehl ist npm run build. Bei direktem Upload
lokal npm ci --include=dev und npm run build ausführen und nur dist hochladen.
Node 24 verwenden. VITE_API_BASE muss beim Build die tatsächliche öffentliche
Render-Adresse mit /api/v1 enthalten. Der Live-Client übernimmt deren Host.
Keine Geheimnisse als VITE-Variablen verwenden. Nach jeder Adressänderung
die Origin in Render und die API-Adresse im Pages-Build abgleichen.

Nach dem Start die Bereitschaft der API, den Anmeldebildschirm, die CORS-
Antwort für die Pages-Origin und das Neuladen einer Unterseite prüfen.
