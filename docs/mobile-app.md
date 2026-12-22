# FitTrack für iOS und Android

Für den internen [iPhone-Build mit späterer Serverwahl](iphone-build.md) das Profil `iphone` verwenden. Die App öffnet zunächst die HTTPS-Einrichtung. Die Signierung und Registrierung des iPhones sind separate Schritte.

Die Expo-App im Ordner `mobile/` nutzt React Native, TypeScript und React Navigation. Web-App und mobile App verwenden dasselbe Konto und dieselbe FastAPI unter `/api/v1`. Die gemeinsame Datenbank benötigt Migration 013. Die lizenzierten Bilder aus `frontend/public/exercises` müssen beim Build mit im Checkout liegen. Quellen siehe [Übungsbilder](exercise-images.md).

## Testinstallation

Prüfstand des Testbranches vom 22.12.2026

| Prüfung | Ergebnis |
|---|---|
| PostgreSQL 19 | Leere Datenbank bis 013 migriert, Sicherung von 010 separat wiederhergestellt, bestehende Datenbank bis 013 aktualisiert |
| API und Domäne | 259 Tests bestanden, einschließlich Kontotrennung, Tokenablauf, Rate-Limits, Push-Zeitfenstern und Schrittimport |
| Web | 3 Tests und Produktionsbuild bestanden, Chat mit Edge bei 320, 390, 768 und 1280 Pixeln geprüft |
| Mobile | 10 Tests bestanden, Systemzugriffe simuliert. TypeScript, Lint, Android- und iOS-Export erfolgreich. Navigation im Web-Export mit isolierter API bei 320, 390, 768 und 1200 Pixeln geprüft |
| Android | [Development-Build 7a64b08](https://github.com/bagdanchik007/FitTrak/actions/runs/51031148608) erfolgreich. Manifest, DEX und beide Architekturverzeichnisse lokal geprüft |
| Ausstehend | Installation auf Smartphone, reale Sensoren, Uhr, Hintergrundläufe, Push-Zustellung, iOS-Kompilierung, signierte Store-Builds |

Unter GitHub Actions den erfolgreichen Lauf „Android development APK“ öffnen, das Artefakt FitTrack-development innerhalb von sieben Tagen herunterladen und entpacken. Die APK ist für arm64-v8a und x86_64 ab API 26 gebaut. Nur auf einem Testgerät installieren und die Installationsfreigabe für die Dateiverwaltung anschließend zurücknehmen. Eine abweichende Debug-Signatur verhindert Updates über eine vorhandene Installation. Vor dem Entfernen einer Installation alle Offline-Daten synchronisieren. Debug-Builds benötigen Metro und ein vertrauenswürdiges Netz. Das API-Ziel wird beim Metro-Start gesetzt. Ohne EAS- und Firebase-Konfiguration kann die Test-APK keine echten Pushs empfangen.

## Start unter Windows

Vorausgesetzt sind Node.js 24 mit npm, der vollständige Checkout und die laufende API einschließlich PostgreSQL gemäß README. Aus dem Projektverzeichnis in PowerShell starten.

```powershell
cd mobile
npm.cmd ci
npx.cmd expo install --check
$env:EXPO_PUBLIC_API_URL = "https://api.example.org/api/v1" # eigene API einsetzen
npx.cmd expo start --dev-client
```

Der letzte Befehl startet Metro. Er setzt einen installierten Development-Build auf dem Zielgerät voraus. Beim ersten lokalen Android-Start mit Android Studio, Android SDK, passendem JDK, eingerichtetem Emulator oder per USB verbundenem Telefon stattdessen `npx expo run:android --device` verwenden. Auf einem Mac mit Xcode, Simulator und CocoaPods geht das entsprechend mit `npx expo run:ios --device`. Das erzeugt die ignorierten nativen Projektordner. Nach Änderungen an nativen Abhängigkeiten oder Plugins neu bauen. Windows kann iOS weder lokal kompilieren noch simulieren.

### Serveradresse

- Im Entwicklungsmodus verwendet der Android-Studio-Emulator `http://10.0.2.2:8000/api/v1`. Der iOS-Simulator verwendet `http://127.0.0.1:8000/api/v1` auf dem Mac.
- Für ein echtes Handy müssen PC und Handy einander im privaten WLAN erreichen können. Mit `ipconfig` die PC-IPv4 ermitteln. Die bisherige Bindung an 127.0.0.1 ist nur lokal erreichbar. Für isolierte Tests mit Testkonto die API aus dem Repository etwa mit `.venv\Scripts\python -m uvicorn app.main:app --host 192.168.1.23 --port 8000 --no-access-log` an die eigene LAN-IP binden. Firewall nur für das vertrauenswürdige private Netz und die benötigten Ports öffnen. Keine Portweiterleitung ins Internet.
- In `mobile/.env.local` etwa `EXPO_PUBLIC_API_URL=http://192.168.1.23:8000/api/v1` eintragen. Metro neu starten und das Gerät über den QR-Code im Entwicklungsclient verbinden. Die URL gehört zum PC, localhost auf dem Handy verweist auf das Handy selbst. Der QR-Code installiert keine App.
- HTTP ist unverschlüsselt und kann durch iOS oder Android gesperrt sein. Für echte Konten und alle Release-Builds einen HTTPS-Proxy mit vom Gerät akzeptiertem Zertifikat verwenden, z. B. `EXPO_PUBLIC_API_URL=https://api.example.org/api/v1`. Den Proxy auch für WebSocket-Upgrades und Authorization konfigurieren. Der Client leitet WSS aus HTTPS ab. Keine globalen Ausnahmen für TLS einrichten.
- Für Tests eine getrennte API mit separater Datenbank wählen. Native Requests benötigen keine Browser-CORS-Freigabe. Die erlaubten Ursprünge der bestehenden Web-App bleiben eingeschränkt.

## Umgang mit Daten

SecureStore hält die Tokens gerätegebunden für die jeweilige API-Adresse. Bei 401 wird einmal erneuert. Parallele Requests teilen die Erneuerung. Ungültige Sitzungen führen zur Anmeldung. Abmeldung entfernt die lokalen Tokens und versucht den serverseitigen Widerruf. Offline kann der Widerruf ausbleiben. Keine Header, Token oder vollständigen WebSocket-URLs protokollieren.

Bei Netzausfall sind zuletzt geladene Ansichten nur innerhalb der laufenden Sitzung verfügbar (bis 40 Einträge im Arbeitsspeicher, geleert bei erfolgreicher Änderung oder Abmeldung). Änderungen werden nicht zur späteren Übertragung gespeichert. Nach einem Verbindungsabbruch beim Speichern erst neu laden und den Serverstand prüfen.

Unter Ernährung sind manuelle Eingabe, Open Food Facts und Kamerascan möglich. Nur der Barcode wird zur Suche verwendet. Kamera auf einem echten Gerät prüfen. Das Live-Training zählt Sätze während der Verbindung. Dauerhafte Einträge erfolgen im Trainingsprotokoll. [Geräteaktivität](device-activity.md) und [Push-Einrichtung](operations.md) benötigen einen nativen Build. Für den KI-Chat ist ein serverseitiger Anbieter erforderlich. Siehe [Coach](ai-coach.md). Keine geheimen Schlüssel in EXPO_PUBLIC-Variablen.

## Builds vorbereiten

Die Kennung `de.fittrak.fittrack` ist für beide Plattformen vorgesehen. Verfügbarkeit und Eigentum vor Signierung prüfen. Für Cloud-Builds eigenes Expo-Konto, EAS CLI und verknüpftes Projekt einrichten. Bei Verwendung der dynamischen Konfiguration die zugewiesene Projekt-ID in `extra.eas.projectId` ergänzen. Je Profil die API-Adresse in der passenden EAS-Umgebung setzen. Keine produktiven Serverdateien, Backups oder .env-Dateien ins Build-Archiv aufnehmen. Vor dem ersten Cloud-Build das Archiv kontrollieren. Die folgenden Befehle übertragen Quellcode an EAS und wurden hier nicht ausgeführt.

| Profil | Beispiel in mobile/ | Zweck |
| --- | --- | --- |
| development | `npx eas-cli@latest build --profile development --platform android` | APK für Emulator oder Gerät, Metro nötig |
| development | `npx eas-cli@latest build --profile development --platform ios` | registriertes iPhone mit Apple-Signierung, Metro nötig |
| simulator | `npx eas-cli@latest build --profile simulator --platform ios` | nur iOS-Simulator |
| preview | `npx eas-cli@latest build --profile preview --platform all` | interne Testversion mit eingebettetem JS und HTTPS-Testserver |
| production | `npx eas-cli@latest build --profile production --platform all` | signierte Store-Artefakte, Android AAB, HTTPS erforderlich |

Vor Verteilung fehlen abhängig vom Ziel Apple-Developer-Mitgliedschaft, Gerätefreigabe, Zertifikate und Provisioning, Android-Signaturschlüssel, Store-Konten, Datenschutzangaben sowie Tests der signierten Builds. Kein automatischer Store-Upload. [Expo SDK 58](https://docs.expo.dev/versions/v58.0.0/) und [EAS-Profile](https://docs.expo.dev/build/eas-json/).

## Tests

```powershell
npm run typecheck
npm run lint
npm test
npx expo export --platform android --platform ios --output-dir dist
```

Die Exporte prüfen JavaScript und Assets. Auf beiden Systemen zusätzlich SecureStore über einen Neustart, Zurück-Geste, Bildschirmtastatur, große Schrift, VoiceOver/TalkBack, Kamerarechte, WLAN-Wechsel und Live-Verbindung auf echten Geräten testen.

Der Navigationstest benötigt das installierte Frontend mit Playwright Core, Edge und eine isolierte FitTrack-API an 127.0.0.1:8019 mit Demo-Konto. FT_TEST_MAIL und FT_TEST_PASS nur im Prozess für dieses Testkonto setzen. Er führt keine Trainings- oder Ernährungsänderungen aus. Der Browser verwendet für diesen Test ausschließlich Arbeitsspeicher. Die Testadresse wird lokal abgefangen.

```powershell
$env:EXPO_PUBLIC_API_URL='https://fittrack.test/api/v1'
npx expo export --platform web --output-dir dist/web
node tests/navigation.cjs
Remove-Item Env:EXPO_PUBLIC_API_URL
```
