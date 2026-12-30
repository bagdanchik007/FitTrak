# FitTrack für Android

Node 24 und npm im Unterordner mobile verwenden. Mit npm.cmd ci installieren. Die gemeinsame Datenbank benötigt Migration 016. Aktuelle Entwicklung und Prüfungen siehe [FitTrack 4](fittrack-4.md).

## Signierte Android-Vorabversion

Die [APK rc.4](https://github.com/bagdanchik007/FitTrak/releases/tag/v4.0.0-rc.4) unterstützt 32-Bit-ARM (armeabi-v7a) und 64-Bit-ARM (arm64-v8a) ab Android 8. Das Telefon wählt automatisch. Für eine Diagnose auf einem bereits verbundenen Gerät zeigt `adb shell getprop ro.product.cpu.abilist` die verfügbaren App-Architekturen. Bei einem Installationsfehler keine vorhandene App deinstallieren. Die separate USB-Testversion ist weiterhin nur für ARM64 vorgesehen.

Der manuell gestartete Workflow android-release.yml erzeugt APK und AAB ohne Signierschlüssel. scripts/check_android_release.py vergleicht vor der Signatur die Bibliotheken beider Architekturen und prüft ELF-Kopf, API-Adresse und eingebettete 3D-Modelle. Windows verwendet beim Expo-Prebuild withWindowsCmake.js für kürzere Objektpfade. Für lokale Builds einen kurzen Projektpfad wählen. [Gerätetests](android-abnahme.md) vor stabiler Freigabe durchführen.

## USB-Test ohne öffentlichen Server

Die separate Variante **FitTrack USB** hat die Paketkennung
`de.fittrak.fittrack.usb`. Sie nutzt eine Testsignatur, enthält das JavaScript
und benötigt keinen Metro-Server. Sie ist für den lokalen Test auf Android
ab API 26 mit arm64-v8a vorgesehen. Für die Verbindung ausschließlich
ein eigenes Testgerät und ein Testkonto verwenden. Nur die Adresse
`http://127.0.0.1:8000/api/v1` wird für die lokale API zugelassen.
ADB leitet den Port über das USB-Kabel zum PC weiter. Die Weiterleitung
endet beim Trennen. Keine Firewall-Regel oder WLAN-Freigabe erforderlich.

**Schnellstart auf dem eingerichteten Windows-PC**
Bei laufendem PostgreSQL das Android-Gerät wie in Schritt 2 verbinden.
Im Projektordner FitTrack-USB.cmd doppelt anklicken. Der Helfer erwartet
die Datei FitTrack-USB-arm64.apk mit einer gleichnamigen .sha256-Datei
unter %LOCALAPPDATA%\FitTrack\APK. Er prüft die Prüfsumme, Paketkennung,
CPU-Architektur und Android-Version. Er verwendet die lokale API oder
startet sie bis zur Eingabetaste. Bei erneuter Nutzung bleiben vorhandene
App-Daten durch das Update mit -r erhalten. Der Helfer deinstalliert nichts.

**Manuelle Alternative**

1. Backend am PC auf 127.0.0.1:8000 starten. Die Bereitschaft unter
   http://127.0.0.1:8000/api/v1/health/ready prüfen.
2. USB-Debugging in den Android-Entwickleroptionen einschalten, per Datenkabel
   verbinden und den Fingerabdruck des eigenen PCs bestätigen.
3. In einer neuen PowerShell im Verzeichnis der geprüften APK ausführen.

```powershell
adb.exe devices
adb.exe install -r .\FitTrack-USB-arm64.apk
adb.exe reverse tcp:8000 tcp:8000
```

4. FitTrack USB starten. Bei erneuter Verbindung die Portweiterleitung
   wiederholen. Nach dem Test `adb.exe reverse --remove tcp:8000` ausführen,
   USB-Debugging ausschalten und bei Bedarf den PC auf dem Gerät widerrufen.
   Bei einem Signaturkonflikt zunächst ausstehende Daten synchronisieren.
   Eine Neuinstallation kann lokale Daten entfernen.

### Lokale APK reproduzieren

Einen frischen, kurzen Checkout mit mobile und den gemeinsamen Assets in
frontend verwenden. Die USB-Konfiguration darf nicht in einem generierten
Android-Projekt für andere Profile verbleiben. JDK 17, Android SDK 37,
Build-Tools 36.0.0 und 37.0.0, Plattformwerkzeuge, NDK 27.1.12297006 und CMake
3.22.1 sowie 3.30.5 bereitstellen. JAVA_HOME und ANDROID_HOME setzen.
Ohne EAS-Buildprofil, GOOGLE_SERVICES_JSON oder EXPO_PUBLIC_API_URL
in einer eigenen PowerShell starten.

```powershell
cd mobile
npm.cmd ci
$env:EXPO_NO_DOTENV = "1"
$env:EXPO_PUBLIC_FITTRACK_USB = "1"
npx.cmd expo prebuild --platform android --no-install
cd android
$env:NODE_ENV = "production"
.\gradlew.bat :app:assembleRelease --max-workers=1 --no-daemon --init-script ..\lowmem.gradle "-PreactNativeArchitectures=arm64-v8a" "-Pandroid.enableMinifyInReleaseBuilds=false" "-Pkotlin.compiler.execution.strategy=in-process"
```

Unter Windows verkürzt lowmem.gradle die generierten App-Objektpfade auf maximal 240 Zeichen. Die Datei begrenzt zusätzlich die parallelen C++-Compiler pro CMake-Projekt. Auf Rechnern mit wenig RAM verhindert das, dass Ninja trotz eines einzelnen Gradle-Workers viele Compiler gleichzeitig startet.

Das Ergebnis in app/build/outputs/apk/release vor der Weitergabe mit
`apksigner verify --verbose` und `aapt dump badging` prüfen. Nur die
USB-Testversion in FitTrack-USB-arm64.apk umbenennen. Keine Store-Signatur.
Die lokal bereitgestellte APK erhält eine eigene Testsignatur außerhalb des
Repositories. Zum Aktualisieren einer Installation denselben Schlüssel
verwenden. Der Gradle-Standardtestschlüssel hat eine andere Signatur.
Die Prüfsumme im Helfer erkennt Übertragungsfehler. APK und Prüfsumme
nur aus dem eigenen Build verwenden.
Gesundheitsfreigaben, Kamera, Trennen, erneute Anmeldung, Netzverlust,
Ruhezustand und große Schrift auf einem echten Gerät prüfen. Push benötigt
einen separaten Build mit Firebase und einer Expo-Projekt-ID.

## Testinstallation über GitHub Actions

Unter GitHub Actions den erfolgreichen Lauf „Android development APK“ öffnen, das Artefakt FitTrack-development innerhalb von sieben Tagen herunterladen und entpacken. Die nächste Debug-APK ist für armeabi-v7a, arm64-v8a und x86_64 ab API 26 gebaut. Nur auf einem Testgerät installieren und die Installationsfreigabe für die Dateiverwaltung anschließend zurücknehmen. Eine abweichende Debug-Signatur verhindert Updates über eine vorhandene Installation. Vor dem Entfernen einer Installation alle Offline-Daten synchronisieren. Debug-Builds benötigen Metro und ein vertrauenswürdiges Netz. Das API-Ziel wird beim Metro-Start gesetzt. Ohne EAS- und Firebase-Konfiguration kann die Test-APK keine echten Pushs empfangen.

## Start unter Windows

Vorausgesetzt sind Node.js 24 mit npm, der vollständige Checkout und die laufende API einschließlich PostgreSQL gemäß README. Aus dem Projektverzeichnis in PowerShell starten.

```powershell
cd mobile
npm.cmd ci
npx.cmd expo install --check
$env:EXPO_PUBLIC_API_URL = "https://api.example.org/api/v1" # eigene API einsetzen
npx.cmd expo start --dev-client
```

Der letzte Befehl startet Metro. Er setzt einen installierten Development-Build auf dem Zielgerät voraus. Beim ersten lokalen Android-Start mit Android Studio, Android SDK, passendem JDK, eingerichtetem Emulator oder per USB verbundenem Telefon stattdessen `npx expo run:android --device` verwenden. Das erzeugt die ignorierten nativen Projektordner. Nach Änderungen an nativen Abhängigkeiten oder Plugins neu bauen.

### Serveradresse

- Im Entwicklungsmodus verwendet der Android-Studio-Emulator `http://10.0.2.2:8000/api/v1`.
- Für ein echtes Handy müssen PC und Handy einander im privaten WLAN erreichen können. Mit `ipconfig` die PC-IPv4 ermitteln. Die bisherige Bindung an 127.0.0.1 ist nur lokal erreichbar. Für isolierte Tests mit Testkonto die API aus dem Repository etwa mit `.venv\Scripts\python -m uvicorn app.main:app --host 192.168.1.23 --port 8000 --no-access-log` an die eigene LAN-IP binden. Firewall nur für das vertrauenswürdige private Netz und die benötigten Ports öffnen. Keine Portweiterleitung ins Internet.
- In `mobile/.env.local` etwa `EXPO_PUBLIC_API_URL=http://192.168.1.23:8000/api/v1` eintragen. Metro neu starten und das Gerät über den QR-Code im Entwicklungsclient verbinden. Die URL gehört zum PC, localhost auf dem Handy verweist auf das Handy selbst. Der QR-Code installiert keine App.
- HTTP ist unverschlüsselt und kann durch Android gesperrt sein. Für echte Konten und alle Release-Builds einen HTTPS-Proxy mit vom Gerät akzeptiertem Zertifikat verwenden, z. B. `EXPO_PUBLIC_API_URL=https://api.example.org/api/v1`. Den Proxy auch für WebSocket-Upgrades und Authorization konfigurieren. Der Client leitet WSS aus HTTPS ab. Keine globalen Ausnahmen für TLS einrichten.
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
| preview | `npx eas-cli@latest build --profile preview --platform android` | interne Testversion mit eingebettetem JS und HTTPS-Testserver |
| production | `npx eas-cli@latest build --profile production --platform android` | signierte Store-Artefakte, Android AAB, HTTPS erforderlich |

Vor Verteilung fehlen abhängig vom Ziel Android-Signaturschlüssel, Store-Konten, Datenschutzangaben sowie Tests der signierten Builds. Kein automatischer Store-Upload. [Expo SDK 58](https://docs.expo.dev/versions/v58.0.0/) und [EAS-Profile](https://docs.expo.dev/build/eas-json/).

## Tests

```powershell
npm run typecheck
npm run lint
npm test
npx expo export --platform android  --output-dir dist
```

Die Exporte prüfen JavaScript und Assets. Auf Android zusätzlich SecureStore über einen Neustart, Zurück-Geste, Bildschirmtastatur, große Schrift, TalkBack, Kamerarechte, WLAN-Wechsel und Live-Verbindung auf echten Geräten testen.

Der Navigationstest benötigt das installierte Frontend mit Playwright Core, Edge und eine isolierte FitTrack-API an 127.0.0.1:8019 mit Demo-Konto. FT_TEST_MAIL und FT_TEST_PASS nur im Prozess für dieses Testkonto setzen. Er führt keine Trainings- oder Ernährungsänderungen aus. Der Browser verwendet für diesen Test ausschließlich Arbeitsspeicher. Die Testadresse wird lokal abgefangen.

```powershell
$env:EXPO_PUBLIC_API_URL='https://fittrack.test/api/v1'
npx expo export --platform web --output-dir dist/web
node tests/navigation.cjs
Remove-Item Env:EXPO_PUBLIC_API_URL
```
