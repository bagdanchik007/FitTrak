# Fitnessfunktionen

## Tagesprotokoll

Migration 007 baut auf der lokalen Revision 006 auf. Vor dem Upgrade eine Sicherung
erstellen. Die neuen Tabellen sind zunächst leer. GET /api/v1/daily/{YYYY-MM-DD}
liefert die Daten des angemeldeten Kontos. PUT steps ersetzt die Tagessumme,
PUT profile die für alle Tage angezeigten Ziele. POST meals ergänzt eine Mahlzeit.
Fehler lassen sich durch Entfernen und Neueintragen korrigieren. Kalorien und Gramm
werden unabhängig summiert. Balken enden bei 100 %, der Text zeigt Überschreitungen.
Der gewählte Tag ist ein lokales Kalenderdatum. Die Schrittlänge gilt pro Eintrag.
Schritte × cm / 100000 ergibt geschätzte Kilometer. 75 cm sind ein editierbarer Vorschlag.

[Mifflin-St Jeor](https://pubmed.ncbi.nlm.nih.gov/2305711/) für Erwachsene
schätzt kcal/Tag als 10 × kg + 6,25 × cm − 5 × Jahre + 5 (m) bzw. − 161 (w).
Für den Erhaltungsbedarf multiplizieren wir mit einem pauschalen Aktivitätsfaktor
(gering 1,2, mittel 1,5, hoch 1,75). Schritte und Trainings sind darin enthalten.
Profilgewicht ist die manuelle Rechengrundlage, unabhängig vom Gewichtsverlauf.
Ein eigenes Kalorienziel überschreibt die Schätzung. Keine medizinische Empfehlung.
