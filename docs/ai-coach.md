# Persönlicher Coach

GET /api/v1/ai/insights berechnet Hinweise für das angemeldete Konto. Die letzten
sieben Kalendertage einschließlich heute werden mit dem Wochenziel aus den
Einstellungen verglichen (Standard drei Einheiten). Ab sechs unterschiedlichen
Trainingstagen greift die vorhandene Pausenregel. Heutige Schritte und Mahlzeiten
kommen nur aus dem eigenen Tagesprotokoll. Fehlende Einträge sind unbekannt.

POST /api/v1/ai/coach mit `{"message":"Wie steht es um mein Wochenziel?"}`
verwendet standardmäßig deutsche Schlüsselwortregeln. Beispiele sind Schritte,
Kalorien, Pause, Einstieg und Kraft. Kein Sprachmodell läuft lokal.
POST /api/v1/ai/suggest-workout berücksichtigt standardmäßig frühere
Trainingstitel. Ohne erkennbaren Schwerpunkt dient die Rotation als Vorschlag.
Die Ausrüstung wird im separaten Plangenerator berücksichtigt.

Optional OPENAI_API_KEY in der Backend-.env setzen und API neu starten.
Nur mit aktivierter Option im Formular (external=true) wird der eingegebene
Fragetext an OpenAI gesendet. Keine automatische Übermittlung der Trainingshistorie.
Bei Fehlern antworten die lokalen Regeln. Die Antwort enthält das verwendete
Verfahren in engine. Keine medizinischen Diagnosen.

## Wearables

Derzeit kein Anbieter und keine Synchronisierung. Die Schnittstelle WearableProvider
in app/application/interfaces/wearable.py trennt Verbindung pro Konto und
gemessene Schritte pro Datum. None steht für fehlende Daten, null Schritte sind
ein Messwert. Vor einem Import fehlen Plattformwahl, Anbieteradapter, registrierte
Anwendung mit Weiterleitungsadresse, Zugangs- und Leserechte, Einwilligung,
sichere Tokenverwaltung und Regeln für Überschneidungen mit manuellen Einträgen.
Ein API-Schlüssel allein aktiviert keinen Import.
