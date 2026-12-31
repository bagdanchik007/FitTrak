# Betrieb des Teststands

## Prüfung vor der Freigabe

- Für APP_ENV=production oder prod bricht der API-Start bei aktiviertem DEBUG,
  dem Beispielschlüssel oder unsicheren CORS-Ursprüngen ab. Die Liste enthält
  ausschließlich vollständige HTTPS-Ursprünge ohne Pfad oder Platzhalter.
  Bei einer gemeinsamen Origin kann sie leer sein.
- Den Schlüssel unabhängig generieren. Die Startprüfung garantiert keine
  hinreichende Zufälligkeit. Zugangsdaten vor dem Hosting rotieren.
- Diese Web-Fassung verwendet das FitTrack-Symbol. Das private Originalbild bleibt außerhalb der Veröffentlichung.
- Pillow regelmäßig mit pip-audit prüfen. Der [Hinweis zu ImageMath](https://github.com/advisories/GHSA-rr9w-vmjp-9cg9)
  betrifft eine in der Fotoanalyse ungenutzte Funktion. Die Formatauswahl
  bleibt auf JPEG, PNG und WebP beschränkt. Der TIFF-Test deckt die Ablehnung ab.

## API, HTTPS und Überwachung

Die Vorlagen in `deploy/` setzen einen Linux-Host mit Python ab 3.12, einer virtuellen Umgebung in /srv/fittrack/.venv, PostgreSQL-Client passend zum Server, curl und Caddy voraus. Im Checkout mit `python -m pip install .` installieren. Die Produktionsumgebung getrennt vom Testsystem konfigurieren. In einer für den Dienst lesbaren, privaten .env DATABASE_URL, SECRET_KEY (zufällig und mindestens 32 Byte), APP_ENV=production, DEBUG=false und CORS_ORIGINS als JSON-Liste der tatsächlichen HTTPS-Adressen setzen. Gemini bleibt ausschließlich serverseitig. Weder Tokens noch Anmeldeheader, Abfrageparameter oder Gesundheitsdaten an Logdienste übertragen.

1. Vor dem Upgrade `python -m scripts.backup /var/backups/fittrack` ausführen. Das Verzeichnis muss dem Dienst gehören und Modus 0700 haben. Der Dump enthält sensible Daten. Verschlüsselt und getrennt vom Host sichern. Das Skript übernimmt die TLS-Optionen der Datenbankverbindung und benennt die temporäre Datei erst nach erfolgreicher Prüfung mit pg_restore --list in einen fertigen Dump um. Eine Wiederherstellung mit `pg_restore --exit-on-error --no-owner --no-acl -d leere_pruefdatenbank DATEI.dump` regelmäßig auf einem getrennten System testen. Aufbewahrung, Löschfristen und Zugriffe festlegen.
2. `alembic upgrade head` bis 016 ausführen. Mit `uvicorn app.main:app --host 127.0.0.1 --port 8000 --no-access-log` unter einem Dienstkonto starten. Proxies nur auf Loopback vertrauen. IP-Limits für Login, Registrierung, Refresh und Chat gelten je Prozess. Bei mehreren Instanzen am Gateway zusätzlich gemeinsame Limits und Schutz gegen große Anfragen setzen.
3. In frontend mit Node 24 `npm ci` und `npm run build` ausführen. Die API-Adresse im Build auf die eigene HTTPS-Domain mit /api/v1 setzen. Für Caddy FITTRACK_HOST auf den DNS-Namen setzen, 80/443 freigeben, `caddy validate --config deploy/Caddyfile --adapter caddyfile` und den Dienst mit dieser Datei starten. Zertifikat, Stream und WSS von außen testen.
4. Die Vorlage deploy/fittrack.cron erst nach Prüfung der Pfade und des Dienstkontos installieren. Sie prüft die Datenbankbereitschaft alle fünf Minuten, erstellt täglich ein Backup und startet den Push-Worker alle zehn Minuten. Fehlerausgabe über den lokalen Maildienst an die Betriebsverantwortlichen weiterleiten. JSON-Logs auf 5xx und unhandled_error überwachen. Externe Erreichbarkeit, Ablauf der Zertifikate, freien Speicher und Alter des letzten erfolgreichen Backups zusätzlich überwachen. Der Checkout aktiviert keine Dienste.

## Push und Datenschutz

EAS mit dem Projekt de.fittrak.fittrack verbinden und EXPO_PUBLIC_EAS_PROJECT_ID setzen. Für Android die Firebase-Datei google-services.json als EAS-Dateivariable GOOGLE_SERVICES_JSON hinterlegen und FCM-v1-Berechtigungen bei EAS einrichten. Danach den nativen Client neu bauen. Falls Expo Push Security aktiviert ist, EXPO_ACCESS_TOKEN nur im Backend setzen.

Unter Push-Mitteilungen einzelne Kategorien, lokale Stunde und Ruhezeiten wählen und speichern. Auf Reisen die Einstellungen erneut speichern, damit die Zeitzone aktualisiert wird. Bei gleichen Ruhezeitgrenzen entfällt die Pause. Der Worker prüft Training und Mahlzeiten des Tages, offene Ziele, Schrittziel und sonntags den Wochenbericht. Pro Durchlauf wird höchstens eine passende Nachricht pro Gerät gesendet. Expo erhält einen Gerätetoken und den Hinweistext. Ein akzeptierter Push ist keine Zustellbestätigung. Sofortige DeviceNotRegistered-Fehler entfernen das Gerät. Der Worker prüft [Expo-Belege](https://docs.expo.dev/push-notifications/sending-notifications/) frühestens nach 15 Minuten, entfernt auch nachträglich ungültige Geräte und verwirft offene Tickets nach 24 Stunden beim nächsten Lauf. Ein erfolgreicher Beleg bestätigt nur die Übergabe an den Plattformdienst.

PUT /api/v1/notifications/device registriert ein Gerät, DELETE /api/v1/notifications/device/{fingerprint} entfernt es für das eigene Konto. Tokens werden über einen aus SECRET_KEY abgeleiteten Schlüssel verschlüsselt. Vor Schlüsselrotation die Registrierungen neu planen. Zum Widerruf online alle Kategorien abwählen und speichern. Offline-Abmeldung kann den Server nicht erreichen. Systembenachrichtigungen bei Bedarf zusätzlich sperren.

[Gesundheitsdaten](device-activity.md) sind optional. Auf allen verbundenen Geräten trennen und die Systemfreigaben entziehen. Danach unter Schritte die importierten Tage löschen. DELETE /api/v1/daily/sync/steps entfernt automatisch erfasste Tage des eigenen Kontos. Manuelle Daten bleiben erhalten. Die bestehende Kontodeaktivierung anonymisiert die E-Mail und entfernt Push-Geräte. Trainings-, Ernährungs- und weitere Verlaufsdaten können dabei erhalten bleiben. Vor Produktivbetrieb vollständige Löschverfahren einschließlich Backups, Auftragsverarbeitung, Kontakt und Aufbewahrungsfristen verbindlich klären.
