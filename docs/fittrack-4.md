# FitTrack 4.0.0-rc.3

Entwicklungskandidat für Web und Android mit Migration 015. Die bisherige Entwicklungshistorie ist in main enthalten. Die vorhandenen 48 Katalogeinträge, Ernährungsberichte und Serverzugänge werden weiterverwendet.

## Installation und Fotoanalyse

Python ab 3.12 mit `python -m pip install -e ".[dev]"` aktualisieren. PostgreSQL vor dem Upgrade [sichern](operations.md). `alembic upgrade head` bis 015 ausführen. 014 ergänzt Wasserprotokoll und Einstellungen, 015 die persönlichen Mahlzeitenvorlagen. Die App schreibt wie bisher in meals. Die historische Quellbezeichnung healthkit bleibt gültig. Web und mobile benötigen jeweils Node 24 und npm ci. Android muss wegen der nativen Module neu gebaut werden.

Im Backend haben CLOUDFLARE_ACCOUNT_ID und CLOUDFLARE_AI_TOKEN gemeinsam Vorrang (CLOUDFLARE_AI_MODEL). Alternativ GEMINI_API_KEY oder OPENAI_API_KEY setzen. Bei Fehlern erfolgt kein Wechsel des Anbieters. Die kcal-Spanne summiert pro Zutat die unteren und oberen Portionsmengen × kcal je 100 g / 100. Eine manuelle Portionskorrektur ersetzt beide Grenzen. Unsicherheiten der Nährstoffdichte sind darin nicht enthalten. VISION_MODEL überschreibt nur für Fotos den Modellnamen. Als Standard gelten GEMINI_MODEL beziehungsweise gpt-4o-mini. Das Modell muss Bildinhalte und JSON-Ausgabe über die konfigurierte Chat-Completions-Schnittstelle unterstützen. Anbieterzugang, Kosten, Datenverarbeitung und regionale Verfügbarkeit vor dem Live-Test prüfen. Nur Testbilder ohne Personen oder private Informationen verwenden.

Unter Ernährung das Bild wählen, optional zuschneiden, Angaben ergänzen und der Verarbeitung zustimmen. Android nutzt den Systemdialog, Web einen mittigen quadratischen Zuschnitt. Der Server erhält JSON über POST /api/v1/ai/meal-photo mit Bearer-Token, consent=true, image (Base64 ohne Präfix) und optional context (400 Zeichen). Maximal 4 MiB Bilddaten und 16 Megapixel als JPEG, PNG oder WebP. Der Server decodiert das Bild, korrigiert die Orientierung und sendet ein neues JPEG mit maximal 1280 Pixeln Kantenlänge ohne Originalmetadaten. Keine serverseitige Bildablage. Kamera, Gerätecache und Anbieter können eigene Aufbewahrungsregeln haben.

Die Antwort enthält submission_id, items und questions. Pro Zutat sind low, grams und high Grammangaben. kcal, protein, carbs und fat beziehen sich auf 100 g. Der Client multipliziert mit Gramm / 100 und rundet erst die Summe. Die Spannweite zeigt nur die Portionsunsicherheit bei unveränderter Nährwertdichte. Eine neue Analyse ersetzt Korrekturen. Falls kein Lebensmittel erkennbar ist, Zutaten manuell ergänzen. Fehlende Zutaten wie Öl und Saucen prüfen. Für verpackte Produkte steht die bestehende Open-Food-Facts-Suche separat zur Verfügung. Keine medizinischen Entscheidungen oder Allergiefreigaben anhand der Bildschätzung.

Erst die Bestätigung übermittelt eine geschätzte Mahlzeit an POST /api/v1/daily/{day}/meals. Die optionale submission_id schützt Wiederholungen derselben Bestätigung pro Konto und Tag durch einen deterministischen Primärschlüssel. Gespeichert werden die Summen und ein auf 120 Zeichen begrenzter Titel. Der vollständige Zutatenentwurf wird verworfen. Die Analyse selbst begrenzt identische Bilder mit gleichem Kontext je Konto für 50 Sekunden über einen kurzlebigen Hash. Sechs Versuche je Minute und IP, drei parallele Analysen, 40 Sekunden Anbieterlimit pro Prozess. Für verteilte Systeme gemeinsame Limits und Body-Limits am Gateway vorsehen.

## Übungen

Die bestehenden Detailansichten zeigen Start, Bewegung, Abschluss, Schwierigkeit und Fehlerkorrektur. Die Texte sind redaktionelle Entwürfe nach Bewegungsmuster. Eine unabhängige Prüfung durch qualifizierte Trainer steht aus. Allgemeine [Technikhinweise der Mayo Clinic](https://www.mayoclinic.org/healthy-lifestyle/fitness/in-depth/weight-training/art-20045842) ersetzen keine Prüfung einzelner Übungen. [Bildnachweise](exercise-images.md) für 22 Katalogeinträge. Für die übrigen 26 fehlen bestätigte Bewegungsbilder. Die Regionskarten zeigen nur den Bereich. Eigene Übungen erhalten keine automatische Technikzuordnung.

## Freigabeplan

1. Lokal pytest nur mit isolierter fittrack_test ausführen. Ruff, npm test in beiden Clients, Web-Build, mobile TypeScript- und Lint-Prüfung sowie Expo-Export für Android durchführen. frontend/tests/photo.cjs und coach.cjs mit Node und Edge gegen den gebauten Client testen. Für mobile/tests/navigation.cjs siehe [Android](mobile-app.md). FT_TEST_CATALOG=1 prüft zusätzlich die Detailansicht im vorbefüllten Testkonto.
2. [Android-Profile](mobile-app.md) und [Betrieb](operations.md) prüfen. EXPO_PUBLIC_API_URL auf die eigene HTTPS-Adresse mit /api/v1 setzen. Für Preview und Production die EAS-Umgebung separat konfigurieren. Vor Google Play die Versionsnummer 40002 mit dem letzten hochgeladenen versionCode abgleichen. Signierung, Firebase, Datenschutzformular und Health-Connect-Berechtigungen prüfen.
3. Auf echten kleinen und großen Android-Geräten Kamera, Galerie, Abbruch, Berechtigungsentzug, App-Neustart, Tokenablauf, Flugmodus, Tageswechsel, Hintergrundjobs und gleichzeitige Schritte von Uhr und Telefon prüfen. Expo-Webtests decken die nativen Dialoge nicht ab. Push-Empfang im Vorder- und Hintergrund samt Zustellbelegen testen.
4. Vor einer stabilen Veröffentlichung Bildvarianten und Übungen fachlich abnehmen, echte Anbietertests freigeben, APK und AAB signieren und auf Geräten validieren. Keine automatische Veröffentlichung oder Zusammenführung.

## Prüfprotokoll vom 27.12.2026

- Lokale PostgreSQL-Testinstanz mit frischer Datenbank bis 013 migriert. 260 Backend-Tests einschließlich Nutzertrennung, Zeitüberschreitung, fehlender Einwilligung, ungültigem Bild, Metadatenentfernung, Ratenlimit und doppelter Bestätigung bestanden. Der Anbieter wurde simuliert. Ruff und pip check erfolgreich.
- Web-Build und vier Tests bestanden. Foto- und Coach-Browsertests mit Edge bei 320, 390, 768 und 1280 Pixeln bestanden. Die Fotoansicht wurde mit einer simulierten Antwort geprüft.
- Mobile TypeScript, Lint, acht Tests, Android-Prebuild und Expo-Export bestanden. Navigation einschließlich Übungsdetails im Web-Export mit isolierter API bei 320, 390, 768 und 1200 Pixeln bestanden. Diese Prüfungen decken weder Android-Laufzeit noch echte Kamera oder Health Connect ab.
- Die lokalen Programme Java, adb und Docker waren nicht im Suchpfad. Keine native Kompilierung und kein Containerstart getestet. Weder Cloud-Build noch Upload beauftragt. Die ältere APK ist keine 4.0-Version.

## Sprachwahl und Trainingshäufigkeit

Die Sprachtaste in der Kopfzeile oder der Desktop-Seitenleiste wechselt zwischen Deutsch, Englisch, Russisch, Italienisch, Französisch, Spanisch und Portugiesisch. Web und Android speichern die Auswahl auf dem Gerät. Die Übersetzungen in frontend/src/api/languages.ts betreffen Navigation, Einstieg, zentrale Beschriftungen und die Muskelübersicht. Einige Detailformulare, Übungstexte und Servermeldungen bleiben deutsch. Eigene Inhalte werden nicht übersetzt.

Unter Fortschritt zählt jeder Kalendertag mit mindestens einem Arbeitssatz für die jeweilige Hauptmuskelgruppe einmal. Der Wochendurchschnitt ist die Anzahl dieser Tage mal sieben geteilt durch die Länge des ausgewählten Zeitraums (7, 30, 90 oder 365 Tage). Die Balken vergleichen die Gruppen mit der häufigsten Gruppe. Fehlende Tagesdaten älterer API-Versionen erscheinen als Strich. Die Pause gibt keine gemessene Muskelregeneration an.

Die Webtests laufen in frontend mit npm test und nach npm run build zusätzlich mit node tests/languages-ui.mjs (Microsoft Edge). Der Oberflächentest nutzt isolierte Testdaten und prüft beide Ansichten in vier Breiten.
