# FitTrack 4.0 – Android-Abnahme

## FitTrack 4.0.0 (40006) · 01.01.2027

`FitTrack-4.0.0-arm.apk` · 61 505 303 Bytes · SHA-256
`f32678ce5245a8231864dbb56966fc70680d761e487361dee1585e34f7fc5f83`

- Galaxy A13, Android 14, ARM32. Update von rc.6 ohne Deinstallation bestanden. Kaltstart in 1,96 s, Anmeldung erhalten. Übersicht, Training und Ernährung geöffnet.
- Einmalige Trainingserinnerung unter rc.6 über Expo und Firebase empfangen und am Gerät bestätigt. Danach abgemeldet. Unter 4.0.0 erneut geprüft, dass die App „Deaktiviert“ anzeigt. Kein zweiter Versand.
- Health Connect verbunden, Leserecht für Schritte vorhanden. Beide Abrufe lieferten keine Messwerte. Daher kein Beleg für die Deduplizierung mit echten Tageswerten. Separater API-Test mit Health Connect und archivierter Apple-Quelle bestätigt, dass identische und ältere Messungen ignoriert werden und manuelle Werte Vorrang haben.
- Keine neuen Trainings oder Ernährungseinträge angelegt. Offline-Speichern, Kamera und ein physischer ARM64-Test bleiben für diesen Build offen.

## Lokaler Release-Build rc.6 vom 01.01.2027

FitTrack-4.0.0-rc.6-arm.apk (40005), 61 505 303 Bytes, SHA-256
`b74b3347002037739a37f0d4e588e877fa26dbabc8c3a9d37febc55859f8236c`.
Signatur v2/v3 geprüft, Zertifikat identisch mit rc.5. Beide ARM-Varianten
enthalten je 24 native Bibliotheken. HTTPS-API, eingebettete 3D-Modelle,
WorkManager-Konstruktor, Firebase-App-ID, Android-Berechtigung und Expo-Konfiguration
geprüft. FCM hat die reine Validierungsanfrage mit HTTP 200 beantwortet.
Das Gerät war beim Abschluss nicht verbunden. Update, Start und Zustellung
auf dem Gerät stehen für diesen Kandidaten aus.

## Starttest am 31.12.2026

Auf dem Galaxy A13 SM-A135F unter Android 14 (armeabi-v7a) startete der lokale Kandidat rc.5 mit Versionscode 40004 nach einem Update über rc.4. Die Oberfläche zeigte Anmelden und Konto erstellen. Die frühere NoSuchMethodException bei der WorkManager-Initialisierung trat beim geprüften Start nicht mehr auf. Die anschließende Prüfung der veröffentlichten rc.5 erfolgte in einer vom Nutzer angemeldeten Sitzung.

- Am Gerät geprüft wurden die Übersicht, das Trainingsformular, der Plangenerator, die Live-Verbindung, der Brustfilter, die Liegestütz-Vorschau mit Pause und Phasenwahl, die Muskelwahl und die 90-Tage-Rückansicht. Die Bereiche Schritte, Fortschritt, Ernährung und der Barcode-Scanner ließen sich öffnen. Der Coach beantwortete eine freigegebene neutrale Testfrage ohne Freigabe der Tagesdaten. Das Absturzprotokoll des geprüften Prozesses war anschließend leer.
- Der Nutzer meldete nach eigenem Test, dass alles funktioniert. Eine unabhängige Einzelprüfung von Speicherung, Kameraaufnahme, Barcode-Ergebnis, Offline-Synchronisierung, Health Connect und Push-Zustellung ist damit nicht belegt.

Für die Release-Prüfung benötigt scripts/check_android_release.py den APK Analyzer der Android SDK Command-line Tools unter ANDROID_HOME/cmdline-tools/latest/bin oder im Suchpfad, wenn kein SDK-Pfad gesetzt ist.

## Kurztest ohne neue Tagebucheinträge

1. **Update** – ARM-Gerät mit Android ab 8 verwenden. Die APK rc.5 enthält armeabi-v7a und arm64-v8a. Die APK rc.3 unterstützt nur arm64-v8a. Offene Eingaben vorher sichern. APK über die bisherige Release-Version installieren, ohne diese zu deinstallieren. Bei einer Signaturwarnung abbrechen. Die App muss ohne Expo-Server starten. Nach der Anmeldung müssen frühere Einträge weiterhin sichtbar sein.
2. **Navigation** – Training, Übungsvorschau, Live-Training, Pläne, Ernährung, Profil und Coach öffnen. Systemschrift vergrößern, Bildschirm drehen, Tastatur öffnen und Android-Zurück testen. Keine verdeckten Aktionen. Sprache wechseln und App neu starten. Die Auswahl muss erhalten bleiben.
3. **Foto** – Kamera zunächst verweigern, dann in Android erlauben. Aufnahme abbrechen und ein großes Hochformatfoto aus der Galerie testen. Für die externe Analyse nur ein neutrales Foto ohne Personen oder private Informationen verwenden. Vorschau, Zuschnitt und Orientierung prüfen. Bei 100 g und anschließend 200 g derselben Zutat muss sich der ungerundete Kalorienwert verdoppeln. Die alte Portionsspanne muss nach Korrektur verschwinden. Verwerfen und prüfen, dass das Original in der Galerie bleibt und keine neue Mahlzeit erscheint.
4. **Barcode** – Ein verpacktes Produkt scannen. EAN und Angaben pro 100 g oder 100 ml mit der Verpackung vergleichen. Abbrechen und erneut öffnen. Die Kamera darf nicht blockiert bleiben.
5. **3D** – In Training mindestens zwei Übungen mit verschiedenen Muskelgruppen öffnen. Abspielen, Anhalten, Kamerawinkel, Muskelwahl und Wechsel der Zeitspanne testen. Keine leere oder eingefrorene Ansicht. Die technische Qualität der Bewegungen wird separat fachlich geprüft.
6. **Netz und Sitzung** – Bereits geladene Ansicht im Flugmodus erneut öffnen. Die App soll zwischengespeicherte Daten kennzeichnen oder einen verständlichen Verbindungsfehler zeigen. Nach Wiederverbindung neu laden. Nach Abmeldung dürfen keine Kontodaten sichtbar sein.

## Tests mit echten Daten und Berechtigungen

- **Speichern** – Nur eine tatsächlich gegessene Mahlzeit oder ein eigenes Testkonto verwenden. Einmal bestätigen, neu laden und Tageswerte mit dem Web vergleichen. Gleiches für einen echten Trainingssatz und Wasser prüfen. Kein doppelter Eintrag.
- **Health Connect** – Nur bei gewünschtem Import aktivieren. Die App kann bis zu 30 Tage ins Konto übertragen. Erst verweigern, dann Schritte erlauben. Distanz und Kalorien sind optional. Tageswert mit Health Connect vergleichen. Zweimal synchronisieren und prüfen, dass keine Verdopplung auftritt. Manuell erfasste Tage behalten Vorrang. Mit Uhr und Telefon zählt der Plattformgesamtwert.
- **Offline und Trennen** – Im Flugmodus synchronisieren, wieder online gehen und erneut synchronisieren. Anschließend während einer Offline-Synchronisierung trennen. Dabei wird der lokale Puffer gelöscht. Nach dem Neustart darf ohne neue Zustimmung keine Verbindung entstehen. Android-Leserechte bei Bedarf zusätzlich in den Systemeinstellungen entziehen. „Importierte Tage löschen“ entfernt die früheren Importe und gehört nicht zu diesem Test.
- **Sensor und Tageswechsel** – Ohne Health Connect alternativ den Sensor erlauben und mit geöffneter App gehen. Die Zahl soll steigen. Bei Health Connect nach einem Tageswechsel sowie nach längerem Standby vergleichen. Hintergrundarbeit hängt von Android und den erteilten Rechten ab.
- **Push** – Auf der Übersicht unten „Hinweise“ öffnen. Unter „Push-Mitteilungen“ zunächst eine Kategorie wählen, Ortszeit prüfen, eine passende Stunde außerhalb der Ruhezeit wählen und „Auswahl speichern“ antippen. Android-Berechtigung erteilen und die Bestätigung „Auf diesem Gerät aktiviert“ prüfen. Eine Ablehnung muss ohne Registrierung möglich sein.
- **Empfang** – Für „Training“ einen Tag ohne protokolliertes Training verwenden. Die App in den Hintergrund legen. Der laufende Server prüft alle zehn Minuten. Bei schlafendem Gratisdienst ist die Zustellung verzögert oder entfällt. Empfang, Ruhezeiten und Ausbleiben einer zweiten Erinnerung derselben Kategorie am gleichen Tag prüfen. Danach alle Kategorien abwählen, „Push deaktivieren“ antippen und prüfen, dass die Einstellung nach erneutem Öffnen bestehen bleibt. Eine erfolgreiche FCM-Prüfanfrage allein belegt keinen Geräteempfang.
- **Build ohne Push** – Ohne Firebase oder EAS-Projekt soll die App die fehlende Konfiguration anzeigen.

Bei Fehlern genügen Schritt, erwartetes und tatsächliches Verhalten sowie Gerät und Version. Keine Passwörter, Tokens, persönlichen Gesundheitsdaten oder unbearbeiteten Kontoscreenshots versenden.
