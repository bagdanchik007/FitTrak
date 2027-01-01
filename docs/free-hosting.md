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

Mit installierten Python-Abhängigkeiten im Projektverzeichnis einmalig
`python -m scripts.check_deployment` ausführen. Der Test prüft die öffentlichen
FitTrack-Adressen mit GET und OPTIONS, einschließlich Datenbankbereitschaft,
Zugriffsschutz für Benachrichtigungen, CORS und API-Adresse im Web-Bundle.
Er schreibt keine Nutzerdaten. Der erste Aufruf kann Render aufwecken.
Den Test nicht als regelmäßigen Aufweckdienst verwenden.

## Chat und Speicher

Nur im API-Dienst setzen. CLOUDFLARE_ACCOUNT_ID und CLOUDFLARE_AI_TOKEN
aktivieren Workers AI für Text. Den Token auf Workers AI und ein Konto
beschränken. CLOUDFLARE_AI_MODEL ist optional. Bei erschöpftem Freikontingent
gibt es keinen automatischen Wechsel zu einem kostenpflichtigen Anbieter.
Der Fotodienst hat eine eigene Konfiguration. Fitnessdaten werden nur bei
ausgewählter Freigabe angehängt. Frühere Antworten im Kontext können
bereits geteilte Angaben enthalten.

CLEANUP_ENABLED=true aktiviert beim Start und danach alle 24 Stunden
die Bereinigung. Pro Lauf werden bis zu 500 abgelaufene Refresh-Tokens,
500 abgelaufene E-Mail-Bestätigungscodes und 500 Chats ohne gespeicherte
Antwort seit mindestens 90 Tagen entfernt. Öffnen verlängert die Frist
nicht. Bei Ausfall folgt ein neuer Versuch nach einer Stunde. Bei ruhendem
Dienst läuft die Bereinigung erst nach dem Aufwachen. Keine Löschung von
Konten oder Tagebuchdaten. PostgreSQL kann frei gewordenen Platz wiederverwenden.

## Android-Push

PUSH_SCHEDULER_ENABLED=true startet die vorhandene Expo-Zustellung alle
zehn Minuten im laufenden Webprozess. Keinen weiteren Scheduler parallel
betreiben. Im Schlafzustand ist die Zustellung nicht garantiert. Für Android
Firebase-App de.fittrak.fittrack anlegen, GOOGLE_SERVICES_JSON als EAS-Datei
und EXPO_PUBLIC_EAS_PROJECT_ID setzen, FCM-v1-Dienstkonto in Expo hinterlegen
und eine neue Android-App bauen. Keine Firebase-Schlüssel in Git ablegen.

### Lokaler Android-Build mit Push

Für diesen Weg genügen Firebase Spark, der Expo-Push-Dienst und der vorhandene
Render-Webprozess. Kein zusätzlicher Worker und kein Cloud-Build erforderlich.

1. Die Android-Konfiguration aus dem passenden Firebase-Projekt außerhalb von
   Git aufbewahren. Für den Build eine Kopie als `google-services.json` neben
   `app.config.js` im isolierten Build-Verzeichnis ablegen. Dort
   `GOOGLE_SERVICES_JSON=./google-services.json` und die öffentliche
   `EXPO_PUBLIC_EAS_PROJECT_ID` setzen. Beide Werte bei Prebuild und Gradle
   beibehalten, damit keine persönlichen Verzeichnispfade eingebettet werden.
2. Die private Dienstkonto-JSON ausschließlich zur Konfiguration von
   [Expo FCM v1](https://docs.expo.dev/push-notifications/fcm-credentials/)
   verwenden. Im verknüpften Projekt `eas credentials -p android` öffnen und
   unter Google Service Account den Eintrag für Push Notifications (FCM V1)
   wählen. Zuordnung zum Android-Paket prüfen. Der APK-Signaturschlüssel bleibt
   lokal. Weder Dienstkonto noch Signaturdateien ins Build-Verzeichnis kopieren.
3. Bei [eigenem Zertifikat](https://docs.cloud.google.com/iam/docs/keys-upload)
   rechtzeitig vor Ablauf ein neues Schlüsselpaar erstellen, in Expo zuweisen
   und testen. Den alten Schlüssel erst nach erfolgreichem Wechsel sperren.
   Das für rc.6 verwendete Zertifikat läuft am 31.12.2027 ab.
4. Eine [FCM-Prüfung mit validate_only](https://firebase.google.com/docs/reference/fcm/rest/v1/projects.messages/send)
   prüft die Sendeberechtigung ohne Auslieferung. Anschließend den
   [Empfang auf Android](android-abnahme.md) separat testen.
