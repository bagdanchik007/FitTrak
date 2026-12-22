# FitTrack für dein iPhone

Dieses Paket enthält den Quellcode für einen internen iOS-Build. Es enthält keine signierte IPA. Der Code lässt sich unter Windows vorbereiten. Apple-Signierung und Kompilierung erfolgen später über Expo EAS auf macOS. Weder ein Login noch ein Upload wird beim Entpacken ausgelöst.

## Jetzt lokal prüfen

Das gesamte ZIP in einen eigenen Ordner entpacken. Die Unterordner mobile und frontend müssen nebeneinander liegen. Metro nutzt das Chat-Modul und die Bilder aus frontend. Node.js 24 mit npm und Git müssen verfügbar sein. Im entpackten Hauptordner PowerShell öffnen.

```powershell
Set-Location mobile
npm.cmd ci
npm.cmd run typecheck
npm.cmd run lint
npm.cmd test
$env:EXPO_PUBLIC_IPHONE_SETUP = "1"
$env:EAS_BUILD_PROFILE = "iphone"
npx.cmd expo export --platform ios --output-dir dist/iphone-preview
Remove-Item Env:EXPO_PUBLIC_IPHONE_SETUP, Env:EAS_BUILD_PROFILE
```

Der Export prüft JavaScript und Assets. Zum Öffnen auf dem iPhone wird zusätzlich ein auf das Gerät signierter Build benötigt. Expo Go enthält die nativen Gesundheitsmodule dieser App nicht.

## Später signieren und installieren

Erst nach eigener Freigabe ausführen. EAS lädt Build-Dateien zu Expo hoch. Voraussetzung sind ein Expo-Konto, eine aktive Apple-Developer-Mitgliedschaft mit passenden Teamrechten sowie ein registriertes iPhone. Vor dem Start verfügbare EAS-Kapazität und mögliche Kosten prüfen.

1. Für das entpackte Paket den **Hauptordner** zur Git-Wurzel machen, damit beide Unterordner im Build enthalten sind. Im bestehenden FitTrack-Repository entfällt dieser Schritt. Im separat entpackten Hauptordner dafür `git init`, `git add .` und `git commit -m "build: prepare FitTrack iPhone sources"` ausführen. Keinen Remote einrichten. Keine privaten Dateien in diesen Ordner legen.
2. Im Unterordner mobile mit `npx.cmd eas-cli@latest login` anmelden. Mit `npx.cmd eas-cli@latest init` ein bestehendes Expo-Projekt verbinden oder ein neues Projekt mit dem Slug fittrack-mobile anlegen. Falls EAS die dynamische Konfiguration nicht bearbeiten kann, die echte Projekt-ID in mobile/app.json unter expo.extra.eas.projectId setzen. Bestehende Felder erhalten. Mit `npx.cmd eas-cli@latest project:info` überprüfen. Keine Passwörter, Schlüssel oder Apple-Codes in Dateien eintragen.
3. Die Bundle-ID de.fittrak.fittrack muss dem eigenen Apple-Team zur Verfügung stehen. Bei Bedarf vor der Signierung in mobile/app.config.js anpassen. HealthKit und bei Verwendung von Push die zugehörigen Apple-Berechtigungen freigeben.
4. Mit `npx.cmd eas-cli@latest device:create` das iPhone über den angebotenen Registrierungslink in Safari registrieren. Nur das erwartete Registrierungsprofil bestätigen. Vor dem Build mit `npx.cmd eas-cli@latest device:list` die Registrierung prüfen.
5. Mit `npx.cmd eas-cli@latest build --platform ios --profile iphone` den internen Release-Build starten. Apple-Anmeldung und Zwei-Faktor-Bestätigung persönlich abschließen. Beim Erstellen des Ad-hoc-Profils das registrierte iPhone auswählen. Es ist kein App-Store-Upload vorgesehen.
6. Nach erfolgreicher Signierung den privaten Installationslink auf dem registrierten iPhone öffnen und FitTrack installieren. Falls iOS den Entwicklermodus verlangt, den Anweisungen auf dem Gerät folgen. Den Link privat halten.

## Erster Start

Das Profil iphone enthält den App-Code und öffnet die Servereinrichtung ohne Metro. Die App akzeptiert eine vertrauenswürdige HTTPS-Adresse mit oder ohne /api/v1. Ohne Adresse bleibt die Einrichtung offen. Eine Anmeldung oder die Anzeige persönlicher Daten braucht eine erreichbare FitTrack-API mit Datenbankmigration 013. localhost auf dem iPhone bezeichnet das iPhone selbst.

Bei „Verbindung prüfen“ fragt die App /api/v1/health/ready ohne Anmeldedaten ab. Die Adresse wird nach erfolgreicher Prüfung im iOS-Schlüsselbund gespeichert. Unter „Server wechseln“ auf der Anmeldeseite lässt sie sich entfernen. Vor dem Abmelden offene Aktivitätsdaten synchronisieren.

Die normalen Profile preview und production benötigen weiterhin eine fest konfigurierte HTTPS-API. Das Profil simulator ist ausschließlich für den Mac-Simulator gedacht. HealthKit, Kamera, Push, Hintergrundaufgaben und die Installation müssen noch auf echten Geräten geprüft werden. Bildquellen stehen in docs/exercise-images.md.

[Expo zur internen Verteilung](https://docs.expo.dev/build/internal-distribution/) · [EAS in Projekten mit mehreren Ordnern](https://docs.expo.dev/build-reference/monorepos/)
