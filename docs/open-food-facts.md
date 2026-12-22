# Lebensmittelsuche in FitTrack

## Einrichtung und Nutzung

Vor dem Upgrade PostgreSQL mit pg_dump sichern und die Wiederherstellung
separat testen. Im Projektstamm mit der vorhandenen Backend-Umgebung
`alembic upgrade head` ausführen und FastAPI neu starten. Revision 009
ergänzt foods sowie optionale Spalten an meals. Ein Downgrade auf 008
entfernt die Produktzuordnung, Portion und Kategorie, lässt die gespeicherten
Kalorien und Makros aber bestehen. Für Leseabfragen ist kein OFF-Schlüssel nötig.

Unter **Ernährung** einen Tag wählen, Produktname oder Barcode eingeben und
**Suchen** drücken. Die Barcode-Eingabe erwartet 8 oder 12 bis 14 Ziffern,
einschließlich führender Nullen. Über **Barcode scannen** lässt sich die
Rückkamera öffnen oder ein Barcode-Foto auswählen. Bei einer
Namenssuche öffnet ein Treffer die aktuellen Detaildaten. Abweichungen zwischen
Suchindex und Produktdaten sind möglich. Entscheidend ist die Detailansicht.
Menge und Kategorie wählen und die Portion übernehmen. Manuelle Eingaben
einschließlich optionaler Kategorie bleiben möglich. Zum Korrigieren einen
Eintrag entfernen und neu anlegen.

## Kamera auf dem Smartphone

Unter Ernährung auf **Barcode scannen** tippen und Kamerazugriff erlauben.
EAN-8, EAN-13 und UPC-A waagerecht mit etwas freiem Rand in der Mitte halten.
Der erste Treffer beendet die Kamera und öffnet die Produktsuche. Erst nach
Prüfen von Produkt, Menge und Kategorie die Portion bestätigen. ZXing liest
das Bild im Browser. Die Anwendung lädt weder Videobilder noch Fotos hoch.
Beim Wechsel in den Hintergrund pausiert der Scanner.

Die [Live-Kamera](https://developer.mozilla.org/en-US/docs/Web/API/MediaDevices/getUserMedia)
benötigt einen sicheren Browserkontext. localhost gilt nur auf dem Gerät
selbst. Über eine HTTP-WLAN-Adresse bleiben Fotoauswahl und Zahleneingabe
verfügbar. Je nach Browser kann im Dateidialog ein Foto aufgenommen werden.
Zum Test im privaten WLAN ein auf dem Handy vertrauenswürdiges Zertifikat
mit der aktuellen WLAN-IP im Subject Alternative Name verwenden. Zertifikat
und privaten Schlüssel als PEM außerhalb des Projekts auf dem PC belassen.
Im Ordner frontend eine zusätzliche Vite-Instanz mit der aktuellen IP starten.

```powershell
$env:FITTRACK_TLS_CERT = 'C:\Zertifikate\fittrack.pem'
$env:FITTRACK_TLS_KEY = 'C:\Zertifikate\fittrack-key.pem'
$ip = (Get-NetIPAddress -InterfaceAlias WLAN -AddressFamily IPv4).IPAddress
npm run dev -- --host $ip --port 5174 --strictPort
```

Auf dem Handy die angezeigte HTTPS-Adresse mit /nutrition öffnen.
Die Zertifikatsprüfung muss ohne Warnung bestehen. Der private Schlüssel
bleibt auf dem PC. Das Backend bleibt auf localhost und wird über Vite
erreicht. Den Entwicklungsserver nur im eigenen vertrauenswürdigen Netz
verwenden. Für öffentlichen Betrieb den Produktionsbuild über HTTPS ausliefern.

Bei laufendem Vite auf localhost:5173 startet im Ordner frontend
`node tests/scanner.cjs` einen Browsertest mit Edge, simuliertem
Kamerastream, generiertem Barcode und abgefangenen API-Aufrufen.

## Daten und Berechnung

- [Search-a-licious](https://search.openfoodfacts.org/docs) liefert bis zu
  16 Treffer pro Suche. Die App fragt nach explizitem Absenden mit 350 ms
  Verzögerung an. Nach Möglichkeit wird der deutsche Produktname angezeigt.
- [Open Food Facts API](https://openfoodfacts.github.io/openfoodfacts-server/api/)
  liefert das Produkt über GET /api/v3.6/product/{barcode}. Die Detailansicht
  verwendet die aggregierten Nährwerte, bei älteren Antworten die 100er-Felder.
  Der Name, die Marke, der Bildlink, die Basis und acht Nährwerte werden im
  validierten JSON-Feld foods.product abgelegt. Der eindeutige Barcode ist
  die externe Produkt-ID. Die interne UUID verbindet den Eintrag mit meals.
- Menge × Wert je 100 / 100. Eine reine kJ-Angabe wird durch 4,184 geteilt.
  Das Backend rundet je Eintrag kaufmännisch auf ganze kcal und zwei
  Dezimalstellen für Makros. Die Detailansicht rechnet die vier Zusatzwerte
  ebenfalls um. Im Tagebuch werden wie bisher kcal, Eiweiß, Kohlenhydrate
  und Fett als feste Werte gespeichert. Eine spätere Produktänderung
  verändert diese Summen nicht. Die Version der Vorschau wird beim Speichern
  geprüft. Nur der bestehende Tagesbericht bildet die Summe und den Rest
  zum gewählten oder geschätzten Ziel. Ein negativer Rest zeigt eine Überschreitung.
- Keine automatische Portionsannahme aus Packungsgröße oder Herstellerportion.
  Keine Dichteumrechnung zwischen g und ml. Wenn OFF die Standardbasis 100 g
  bei einer ml-Packung meldet, muss der Nutzer 100 ml auf dem Etikett bestätigen.
  Bei abweichendem Etikett die manuelle Eingabe verwenden. Bei unbekannter
  Basis, fehlenden Pflichtwerten oder erkannten Widersprüchen bleibt der Import
  gesperrt. Fehlende Zusatzangaben erscheinen als „k. A.“. Die Plausibilitätsprüfung
  kann Fehler in gemeinschaftlich gepflegten Daten nicht vollständig erkennen.
- Das Backend sendet nur Anbieterabfragen mit dem FitTrack-User-Agent.
  Der Browser lädt verfügbare Produktbilder direkt von images.openfoodfacts.org.
  Open Food Facts erhält dabei die IP-Adresse des Browsers. Suchbegriffe und
  Barcodes in HTTP-Zugriffsprotokollen vor öffentlichem Betrieb berücksichtigen.

## Zwischenspeicherung und Betrieb

Bis zu 256 Ergebnisse bleiben 15 Minuten im Prozess. Produktdetails werden
bei Barcode-Abruf 24 Stunden aus PostgreSQL bedient. Der UUID-Endpunkt liest
den gespeicherten Stand. Ausfälle verhindern neue Abfragen, die manuelle
Eingabe bleibt verfügbar. Pro Backendprozess werden in einem gleitenden
60-Sekunden-Fenster höchstens 10 Suchanfragen und 15 Produktabrufe an OFF
gesendet. HTTP 429 signalisiert eine Pause. Bei mehreren Prozessen hinter
einer IP vor dem Einsatz die Limits zentral koordinieren. Die lokale
Einrichtung verwendet einen Prozess.

## Herkunft und Weiterverwendung

Die Daten stammen von [Open Food Facts und seinen Mitwirkenden](https://world.openfoodfacts.org/).
Die Datenbank unterliegt der [ODbL 1.0](https://opendatacommons.org/licenses/odbl/1-0/),
einzelne Inhalte der [DbCL](https://opendatacommons.org/licenses/dbcl/1-0/).
Für die Produktbilder gilt CC BY-SA. Weitere Rechte an Verpackungsgrafiken
können bestehen. Siehe die [Lizenzhinweise](https://openfoodfacts.github.io/documentation/docs/Product-Opener/api/tutorials/license-be-on-the-legal-side/)
und die [Hinweise zum lokalen Cache](https://openfoodfacts.github.io/openfoodfacts-server/api/tutorials/creating-a-local-cache-of-open-food-facts-data/).

Die Lizenzpflichten gelten auch für zwischengespeicherte Produktdaten.
Der OFF-Bestand bleibt von privaten Einträgen und fremden Produktkatalogen
getrennt. Quellen- und Lizenzhinweise bei Weitergabe erhalten. Vor öffentlicher
Nutzung einer abgeleiteten Datenbank die Share-Alike- und Zugangsbedingungen
aus Abschnitten 4.4 und 4.6 erfüllen. Dazu den abgeleiteten Produktbestand
unter ODbL oder kompatibler Lizenz und maschinenlesbar anbieten oder die
nach Abschnitt 4.6 zulässigen Änderungsdaten und Verfahren bereitstellen.
Korrekturen am öffentlichen Bestand an OFF zurückgeben. Keine Kontodaten,
Tagebucheinträge, Datenbankbackups oder Nutzungsverläufe veröffentlichen.
FitTrack führt keine automatischen Schreibzugriffe auf OFF aus.

## Tests

Backendtests ausschließlich mit separater PostgreSQL-Testinstanz ausführen.
Die Testdatenbank fittrack_test wird von den Fixtures geleert.

- `python -m pytest tests/integration/test_foods.py tests/integration/test_daily.py`
  prüft mit simulierten Anbieterantworten die Integration.
- Im Ordner frontend mit Node 24 `npm test` und `npm run build` ausführen.
- Manueller Systemtest in einer Datenbankkopie mit einem Testkonto. Eine
  manuelle Mahlzeit anlegen, nach Haferflocken suchen, Barcode aufrufen,
  Menge ändern und buchen. Werte nach dem Neuladen und in der Übersicht
  vergleichen. Auch ein Getränk und ein Produkt ohne vollständige Angaben prüfen.
