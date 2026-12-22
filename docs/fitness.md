# Fitnessfunktionen

## Tagesprotokoll

Ab Revision 009 ergänzt die [Lebensmittelsuche](open-food-facts.md) die
manuelle Erfassung. Beide Eingabewege verwenden dieselben Mahlzeiten und Tageswerte.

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

## Trainingsplanung

Über Übungssuche die Standardübungen ergänzen oder gleich einen Plan erstellen.
Der Generator nutzt die vorhandenen Vorlagen und ergänzt fehlende Katalogeinträge.
Ein bis sieben Tage, zwei bis vier Sätze je nach Erfahrung, je 5 (Kraft),
10 (Muskelaufbau) oder 15 Wiederholungen (Kraftausdauer) sind grobe Startwerte.
Ab vier Tagen wechseln Beine/Rumpf/Rücken und Brust/Schultern/Arme, soweit verfügbar.
Klimmzüge werden ohne explizite Stangenwahl nicht eingeplant. Die Suche zeigt
Alternativen derselben Muskelgruppe innerhalb des Ausrüstungsfilters.
Training starten übernimmt Sollwerte. Vor dem Speichern tatsächliche Sätze prüfen.

Pro Übung zählt an jedem Tag die höchste Last, bei Gleichstand die höchste
Wiederholungszahl. Fehlende Last zählt hier als null. Erst nach zwei Tagen
mit mindestens einer Wiederholung wird bei stabiler oder besserer Leistung
eine zusätzliche Wiederholung vorgeschlagen, ab zwölf mit Zusatzlast stattdessen
der kleinste Gewichtsschritt. Gelöschte und zukünftige Trainings zählen nicht.

## Fortschritt

Die Auswertung umfasst 7, 30, 90 oder 365 Kalendertage einschließlich heute
(Serverdatum). Balken bündeln ab dem ersten Datum jeweils 1, 3, 7 oder 30 Tage.
Das letzte Intervall kann kürzer sein. Nur positive Wiederholungen zählen als
absolvierte Sätze. Volumen = Summe aus Wiederholungen × erfasstem Gewicht in kg.
Ohne Last bleibt das Volumen null. Jede Übung zählt zur hinterlegten Hauptgruppe.
Erholung ist eine Zeitorientierung (heute, gestern, länger zurück), keine Messung.

Geschätztes Einwiederholungsmaximum nach Epley = kg × (1 + Wiederholungen / 30).
Es zählt der beste einzelne Satz, bei vielen Wiederholungen steigt die Unsicherheit.
Gewichts- und Wiederholungsrekorde werden unabhängig über alle Tage ausgewiesen.
Der historische API-Feldname volume_last_30_days bleibt bestehen, der Parameter
days legt das tatsächliche Zeitfenster fest (Standard 30).

## Übersicht und Coach

Der Wochenbericht in der Übersicht zeigt jeweils die letzten sieben Tage und
das Volumen der vorherigen sieben Tage. Er wird beim Öffnen neu berechnet.
Unter Profil das Wochenziel bearbeiten. [Coach und Wearables](ai-coach.md)
beschreibt die lokalen Regeln und optionale Einrichtung. Keine externen Zugänge
sind für die Grundfunktionen nötig.
