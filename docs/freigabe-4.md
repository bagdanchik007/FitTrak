# Freigabeplan für FitTrack 4.0.0

Android ist auf [rc.5](https://github.com/bagdanchik007/FitTrak/releases/tag/v4.0.0-rc.5), Web und API auf rc.3. Die folgenden Änderungen sind lokal geprüft. Eine stabile Version ist noch nicht veröffentlicht.

## Prüfstand nach rc.5

- 297 Backendtests. PostgreSQL 19 in einer isolierten Testumgebung auf Revision 016 migriert, Dump in eine zweite Datenbank eingespielt und Revision und Kontrollwert geprüft. Keine neue Migration erforderlich.
- 21 Webtests und Produktionsbuild. Fotoanalyse und Coach im Browser bei 320, 390, 768 und 1280 Pixeln geprüft. 77 Layoutprüfungen in sieben Sprachen bestanden.
- 22 mobile Tests, TypeScript, ESLint und Android-Export bestanden. Die Android-Ansichten für Anatomie und alle 56 Bewegungen wurden offline im Browser geprüft. Start und Mitte jeder Animation lieferten unterschiedliche Bilder. Der Export ersetzt keinen Test der signierten APK.
- Beide npm-Audits ohne Treffer. Python-Abhängigkeiten konsistent. Offener [Pillow-Befund](https://github.com/advisories/GHSA-rr9w-vmjp-9cg9) zu ImageMath. FitTrack verwendet diese Funktion nicht. Vor Freigabe erneut prüfen und die Entscheidung dokumentieren.

## Vor dem stabilen Tag

1. Alle 56 Bewegungen fachlich abnehmen oder ungeprüfte Anleitungen zurückstellen. Technische Renderingtests bestätigen keine korrekte Übungstechnik.
2. Push entweder ausdrücklich als nicht verfügbar belassen oder Firebase für de.fittrak.fittrack, GOOGLE_SERVICES_JSON, EXPO_PUBLIC_EAS_PROJECT_ID und FCM-v1-Zugang bei Expo einrichten. PUSH_SCHEDULER_ENABLED erst für den vorgesehenen Worker aktivieren. Auf einem echten Gerät Empfang, Ruhezeiten, Widerruf und Belege prüfen. Schlafende Gratisdienste können Termine verzögern.
3. [Betrieb](operations.md) prüfen. Vor dem Rollout Sicherung, Wiederherstellbarkeit, Alarmierung und Rückkehr zur vorherigen Version absichern. Datenschutzkontakt, Fristen und vollständige Löschung einschließlich Backups klären.
4. Freigegebenen Stand für main und Deployment abgleichen, Versionsangaben vereinheitlichen und mit bisherigem Signaturschlüssel und höherem versionCode als 40004 eine APK für beide ARM-Architekturen bauen. Tests auf dem endgültigen Stand wiederholen.
5. [Gerätecheckliste](android-abnahme.md) mit der neuen APK abarbeiten. Besonders Update über rc.5, Kaltstart, Speichern und Wiederöffnen, Offline-Synchronisation ohne Duplikate, Kamera und Health Connect prüfen. Auch auf ARM64 testen.
6. Web und API gemeinsam aktualisieren, Anmeldung und Kernfunktionen gegen die veröffentlichte API prüfen. Erst nach Abnahme den stabilen Tag und GitHub-Release mit APK und Prüfsumme veröffentlichen. Google Play erfordert separat AAB, Store-Angaben, Gesundheitsdatenerklärung und Freigabe.
