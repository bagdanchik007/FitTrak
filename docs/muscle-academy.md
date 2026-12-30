# FitTrack · Muscle Lab und Übungsakademie

Der Web-Client lädt die 3D-Ansicht im Dashboard und im Fortschrittsbericht erst nach dem Öffnen. Die Übungsseite verwendet denselben Viewer. In Training, Übersicht und Fortschritt ersetzt der gemeinsame 3D-Viewer die 2D-Karte. Trainingstage, letzte Einheit und Satzverlauf beziehen sich auf die ausgewählte Muskelgruppe und denselben Zeitraum. Die Pause wird in Kalendertagen ab dem letzten erfassten Training im Zeitraum angezeigt. Es gibt keine Messung der Erholung. Für den Web-Client ist WebGL 2 erforderlich. Ohne WebGL bleiben die Schaltflächen, Kennzahlen und Texte verfügbar.

## Bedienung

Im Training öffnet „Belastung & Erholung“ die 3D-Analyse. Auf das Modell tippen oder „Muskelgruppe auswählen“ öffnen. Unter Fortschritt übernimmt die Analyse den dort gewählten Zeitraum. Bei „Gesamtzeitraum“ zählt der Zeitraum je Muskel vom ersten erfassten Satz bis zum Stichtag. Unter sieben Beobachtungstagen entfällt der Wochendurchschnitt. Die sieben Werte in recent_sets sind vom ältesten Tag bis zum Stichtag sortiert. Bei fehlenden Daten zeigt die Ansicht keine Erholungsprognose.

Über „Übungsvorschau“ lassen sich Übungen vor und während der Eingabe eines Trainings ansehen. Im Web öffnet sich die Vorschau über dem Entwurf, auf Android über die Übungsdetails. Zurückkehren mit Schließen beziehungsweise der Android-Zurückfunktion. Im Web liegen Suche, Datumsfilter und CSV-Export beim Trainingsverlauf.

## Betrieb und Daten

Vor dem Einsatz Datenbank sichern und in einer getrennten Umgebung `alembic upgrade head` ausführen. Revision 016 ergänzt optionale Felder für die eigene Muskelzuordnung, für die tatsächlich bewegte Körperlast und für Unterstützung. Bestehende Werte bleiben erhalten. Ein Downgrade würde diese neuen Felder verwerfen. Backend vor dem Web-Build aktualisieren. Über „Standardübungen ergänzen“ können bestehende Konten fehlende Katalogeinträge hinzufügen. Eigene gleichnamige Einträge werden nicht überschrieben.

* GET /api/v1/progress/muscle-load?days=7, 30, 90, 365 oder all. Nur abgeschlossene Sätze mit positiven Wiederholungen, sichtbarer Übung und eigenem, nicht gelöschtem Training bis einschließlich des Serverdatums. Sets ohne Zuordnung werden ausgewiesen.
* POST /api/v1/workouts/{id}/sets ergänzt genau einen Satz mit der nächsten Satznummer. Bei konkurrierenden Änderungen neu laden.
* POST /api/v1/templates/{id}/items ergänzt eine Übung am Ende des Plans. Bereits vorhandene Übungen werden abgewiesen.
* POST und PATCH /api/v1/exercises akzeptieren target_map mit primary und secondary. Nur bekannte, eindeutige Schlüssel sind zulässig. Eigene Ziele entfernen die Zuordnung zur Standardtechnik. Ohne Zuordnung und ohne guide_key wird nur die grobe Muskelregion verwendet. Unbekannte Gruppen erhalten keine erfundene Bewegung.

## Lastmodell

Das externe Gewicht ist die gesamte gleichzeitig bewegte Last in kg. Die Option für zwei gleich schwere Kurzhanteln verdoppelt beim Hinzufügen eines Satzes die Eingabe pro Hand. Einseitige Sätze pro Seite separat erfassen. Bei Maschinen und Kabeln den angezeigten Widerstand notieren. Keine Schätzung von Übersetzungsverhältnissen. Keine automatische Annahme eines Körpergewichts aus aktuellen Profilwerten. Nur einen bekannten bewegten Körperanteil eintragen. Das übliche Trainingsvolumen und die Bestleistungen verwenden weiter externe Last.

Pro Satz gilt für die Muskelanalyse L = externe Last + bekannter Körperanteil − Unterstützung. Trainingsvolumen = Summe aus L × Wiederholungen × Muskelanteil. Die primäre Gruppe erhält zusammen 75 % (bei drei Hauptmuskeln 80 %), die sekundäre Gruppe den Rest. Innerhalb der Gruppe wird gleich geteilt. Ohne Nebenmuskeln erhalten die Hauptmuskeln gemeinsam 100 %. Satz- und Wiederholungszahlen sind Beteiligungen und dürfen nicht über Muskeln summiert werden. Durchschnitt und Maximum beziehen sich pro Übung auf positive externe Lasten.

Relative Last r = L / höchste bekannte Last derselben Übung im Zeitraum, getrennt nach erfasster Körperlast. Die Anzeige mittelt nach Muskelanteil und schließt fehlende Lasten aus. Das ist kein 1RM. Bei nur einem Satz mit bekanntem Gewicht beträgt r daher 100 %. Unbekannte Gewichte liefern keine kg, zählen aber bei Sätzen, Wiederholungen und Frequenz mit.

Für n = min(30, Wiederholungen) summieren wir pro Muskel Anteil × (0,6 + 0,04 × n + 0,05 × n × r) × RPE-Faktor. Ohne bekannte Last entfällt der letzte Summand. Der Faktor beträgt 0,5 + 0,05 × RPE, ohne RPE 1. Für w = mindestens eine Woche des Zeitraums (bei all ab erstem beteiligten Training) steigt der Frequenzfaktor je zusätzlichem aktivem Tag pro Woche um 0,1 bis maximal 1,3. Score = 100 × (1 − exp(−Summe × Frequenzfaktor / (10 × w))), ganzzahlig gerundet, mindestens 1 bei Aktivität. Schwellen bei 25, 50 und 75. Redaktionelle Gewichtungen ohne wissenschaftliche Kalibrierung. Keine Messung von Muskelwachstum, Regeneration oder Verletzungsrisiko. Bei isometrischen Übungen sind Haltezeiten derzeit keine Wiederholungen.

Empfehlungen priorisieren Hauptmuskeln, berücksichtigen Favoriten, Häufigkeit und bei Gleichstand länger zurückliegende Übungen. Geräte lassen sich filtern. Die Liste bietet weitere Alternativen in Dreiergruppen.

## Quellen, Grenzen und Erweiterungen

* Die anatomische Datei und der separate Viewer stehen unter CC BY-SA 4.0. [Angaben zu Quelle und Bearbeitung](../frontend/public/anatomy-license.txt). Das Modell wird mit der eigenen Website ausgeliefert. Keine Laufzeitabfrage bei fremden Modellseiten. Vor kommerzieller Auslieferung die Weitergabepflichten für die konkrete Einbindung prüfen.
* [KinemIQ CC0 Mannequin, Release 1.0](https://github.com/Kinemiq/free-game-animations/releases/tag/v1.0) auf dem Quaternius-Skelett. Für FitTrack erstellte illustrative Bewegungszyklen für die 56 Standardübungen einschließlich vereinfachter Geräte. Keine Motion-Capture-Aufnahmen. Kein Einsatz von Spielanimationen als Trainingsanleitung. Die Animationen wurden nicht von Trainern abgenommen.
* Quellen der acht ergänzten Übungen bei StrengthLog unter https://www.strengthlog.com/ gefolgt vom jeweiligen source-Wert in app/domain/exercise/academy.py und einem abschließenden Schrägstrich. Hinweise sind redaktionelle Entwürfe. Fachprüfung, muttersprachliche Prüfung, Gerätetests und visuelle Fehlerkorrekturen stehen aus.
* Neue Übungen über den Katalog oder eigene Zuordnungen anbinden. Bewegungsschlüssel des Backends in frontend/src/api/motions.json registrieren, Bewegungsablauf in frontend/scripts/movement-poses.cjs ergänzen, Phasen in motions.ts prüfen und movements.glb neu erzeugen. Ohne passenden Schlüssel bleiben Bild und Anleitung als Ersatz erhalten. Keine automatische Zuordnung aufgrund des Anzeigenamens.
* Tests im Backend per pytest ausschließlich in einer isolierten Datenbank. Im frontend npm ci, npm test, npm run build, node tests/academy-ui.mjs und node tests/languages-ui.mjs. Die Browserprüfungen verwenden Edge und simulierte API-Antworten. Die Backendtests verwenden PostgreSQL. Vor Freigabe auf mobilen GPUs testen.

Die Bewegungszyklen lassen sich in frontend mit `node scripts/academy-clips.cjs <Pfad-zur-KinemIQ_Mannequin.glb>` reproduzieren. Die Quelldatei stammt aus dem GLB-Archiv des verlinkten CC0-Releases. Das Skript prüft den Hash des verwendeten Rigs.

Der optionale Test `tests/academy-live.mjs` schreibt in eine Wegwerf-Datenbank. Nur in einer isolierten Umgebung mit einer über Revision 016 migrierten leeren Testdatenbank ausführen. Dafür muss FastAPI auf 127.0.0.1 Port 55684 mit dieser Datenbank laufen. Das Web-Bundle mit relativem API-Pfad /api/v1 bauen. Erst dann FITTRACK_ISOLATED_TEST=yes für den Testprozess setzen. Der Test erzeugt einen temporären Nutzer, ergänzt den Katalog und kontrolliert nach der Eingabe eines Satzes die API und die Anzeige im Browser.

## Android und lokale Modelle

Die 3D-Muskelbelastung lässt sich in Übersicht und Fortschritt aufklappen. Einen Muskel am Modell antippen oder eine Schaltfläche wählen. Der Zeitraum gilt für die Belastung und die Reihenfolge der Vorschläge. Eine Empfehlung öffnet die Übung mit Bewegung, Anatomie und Technik. Daten liefert derselbe FastAPI-Stand wie im Web, einschließlich Revision 016. Bei älteren Servern fehlen die Zuordnungen und der Belastungsendpunkt.

Unter mobile zuerst npm ci und dann npx expo prebuild --platform android --no-install ausführen. Das Expo-Plugin withAcademy bündelt den gemeinsamen Viewer und die lokalen GLBs als zwei eigenständige HTML-Dateien in den Android-Assets. Bei Modell- oder Vieweränderungen node withAcademy.js ausführen und die APK neu bauen. Expo Go enthält diese Dateien nicht. Die WebView erhält nur Darstellungsparameter und lokale Beschriftungen. Für 3D ist WebGL 2 erforderlich. Quell- und Lizenzhinweise lassen sich unter dem Anatomiemodell aufklappen. Der Android-Adapter mobile/academy/viewer.jsx gehört zum separat lizenzierten Viewer.

Nach dem Prebuild in frontend mit node tests/academy-android.mjs beide Android-Dateien in Edge prüfen. Der Test vergleicht Start- und Zwischenbild aller Bewegungen und prüft auf externe Requests. Die Übersicht fittrack-poses.png landet im temporären Verzeichnis. Native Touch-Gesten, Zurücknavigation, Speicherdruck und Hintergrundwechsel auf Android separat testen. Die Bewegungen sind schematisch, Griffe, Kontaktpunkte und individuelle Bewegungsradien können abweichen. Vor einem Einsatz als Technikreferenz ist eine fachliche Sichtprüfung erforderlich.
