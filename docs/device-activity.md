# Geräteaktivität

Migration 011 erweitert step_logs. Bestehende Tage gelten als manuell. Ein automatischer Import überschreibt keine manuelle Tagessumme. Mit POST /api/v1/daily/sync/steps werden bis zu 31 unterschiedliche Kalendertage des angemeldeten Kontos übertragen. Pro Tag ersetzt eine jüngere Messung die ältere. Einzelne Geräte werden nie summiert. Messungen aus den Gesundheitsplattformen haben Vorrang vor dem direkten Sensor. Clientwerte sind vom Nutzer gemeldete Daten, kein verifizierter Beleg für körperliche Aktivität.

Unter Schritte die Schrittlänge prüfen und Apple Health, Health Connect oder den Bewegungssensor erlauben. Die App fragt lokale Kalendertage von Mitternacht bis Mitternacht ab. Beim Verbinden und manuellen Abgleich werden bis zu 30 Tage gelesen. Automatisch sind es heute und gestern beim Start, bei Rückkehr und alle 15 Minuten im laufenden Client. Das Betriebssystem entscheidet über zusätzliche Hintergrundläufe mit angefordertem Mindestabstand von einer Stunde. Zugriff bei Gerätesperre, Energiesparmodus oder fehlender Hintergrundberechtigung kann ausfallen. Kein GPS.

Das Gerät hält bis zu 30 Tagessummen im SecureStore bis zur erfolgreichen Übertragung. Beim Trennen oder Abmelden werden lokale Messdaten entfernt. Die Systemberechtigungen separat widerrufen. Auf dem Server gespeicherte Tage bleiben bestehen. Die Sensoralternative unter Android erfasst nur Schritte während der Nutzung ab Aktivierung. Unter iOS hängt die rückwirkende Abfrage vom verfügbaren Sensorverlauf ab.

Strecke ohne Plattformmessung in km = Schritte × Schrittlänge in cm / 100000. Aktivitätsenergie als grobe Orientierung in kcal = Schritte × 0,04 × Gewicht in kg / 70. Keine automatische Addition zum Kalorienziel. GET /api/v1/daily/{day}/activity liefert Summen und erfasste Tage seit Tages-, Wochen-, Monats- und Jahresbeginn bis zum gewählten Tag. Wochen beginnen montags.

Geräteprüfung ausstehend. In einem neuen Development-Build Leserechte zulassen und ablehnen, manuelle Korrektur testen, Flugmodus und Netzrückkehr prüfen, Tageswechsel und Sommerzeitwechsel sowie gleichzeitige Aufzeichnung durch Uhr und Telefon vergleichen.
