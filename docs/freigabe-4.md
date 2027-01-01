# FitTrack 4.0.0 – Prüfbericht

[Download und Prüfsumme](https://github.com/bagdanchik007/FitTrak/releases/tag/v4.0.0) · [Android-Abnahme](android-abnahme.md) · [Betrieb](operations.md)

## Technische Prüfung

- 303 Backendtests bestanden. Den anschließend erweiterten Test für Geräteschritte separat mit beiden Quellen bestanden. PostgreSQL 19 in einer isolierten Datenbank bis Revision 016 migriert. Für das Update von rc.6 ist keine weitere Migration erforderlich.
- 21 Webtests und Produktionsbuild bestanden. Fotoanalyse und Coach bei vier Breiten, 77 Layoutprüfungen und 3D-Akademie mit Testantworten im Browser bestanden. 22 mobile Tests, TypeScript und ESLint bestanden.
- Beide npm-Audits ohne Treffer. Der [Pillow-Hinweis](https://github.com/advisories/GHSA-rr9w-vmjp-9cg9) zu ImageMath bleibt offen. Der Fotoablauf verwendet diese Funktion nicht. Abhängigkeit weiter beobachten und ein korrigiertes Paket nach Prüfung übernehmen.
- Signierte APK mit Versionscode 40006. Beide ARM-Varianten enthalten je 24 native Bibliotheken. Zertifikat mit rc.5 verglichen. HTTPS-Adresse, WorkManager, Firebase-Konfiguration und Ausrichtung geprüft.

## Grenzen der Freigabe

- Die 56 Bewegungsanimationen bleiben experimentelle Veranschaulichungen. Eine unabhängige fachliche Prüfung der Technik steht aus.
- Push-Termine können sich verzögern, wenn der kostenlose Webdienst schläft. Kamera, Offline-Abgleich, Ruhezeiten und ARM64 auf weiteren Geräten nachtesten.
- Das Datenbankprojekt hat ein Wiederherstellungsfenster von sechs Stunden. Unabhängige Produktionssicherungen, Wiederherstellungsübungen und Alarmierung weiter prüfen. Datenschutzkontakt und Löschfristen einschließlich Sicherungskopien für den öffentlichen Betrieb klären.
- Bei einem Problem mit Web oder API den vorherigen Cloudflare- bzw. Render-Stand wieder aktivieren. Für Android eine korrigierte APK mit höherem Versionscode und gleichem Schlüssel bereitstellen. Keine Deinstallation zum Zurücksetzen erzwingen.
- Die Veröffentlichung erfolgt auf GitHub. Eine Google-Play-Freigabe erfordert separat AAB, Store-Angaben und Gesundheitsdatenerklärung.

## Frühere Prüfungen der Vorabversionen

- 303 Backendtests. PostgreSQL 19 in einer isolierten Testumgebung auf Revision 016 migriert, Dump in eine zweite Datenbank eingespielt und Revision und Kontrollwert geprüft. Keine neue Migration erforderlich.
- 21 Webtests und Produktionsbuild. Fotoanalyse und Coach im Browser bei 320, 390, 768 und 1280 Pixeln geprüft. 77 Layoutprüfungen in sieben Sprachen bestanden.
- 22 mobile Tests, TypeScript, ESLint und Android-Export bestanden. Die Android-Ansichten für Anatomie und alle 56 Bewegungen wurden offline im Browser geprüft. Start und Mitte jeder Animation lieferten unterschiedliche Bilder. Der Export ersetzt keinen Test der signierten APK.
- Beide npm-Audits ohne Treffer. Python-Abhängigkeiten konsistent. Offener [Pillow-Befund](https://github.com/advisories/GHSA-rr9w-vmjp-9cg9) zu ImageMath. FitTrack verwendet diese Funktion nicht. Siehe aktuelle Bewertung oben.
