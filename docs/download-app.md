# Mobile Web-App

Die separate [Expo-App für iOS und Android](mobile-app.md) hat einen eigenen Build-Ablauf.

Geprüft ist die responsive Website im Desktopbrowser mit verschiedenen
Fensterbreiten. Eine native iOS- oder Android-Version und eine Installation
auf physischen Geräten wurden nicht geprüft.

Die Startseite bietet eine Installation nur bei einem Browserereignis
für diesen Vorgang an. Sonst zeigt sie Browserhinweise. **Projektversionen**
verweist auf die konfigurierbare Release-Seite. Der Link ist keine Zusage
eines verfügbaren Installationspakets.

In frontend/.env lässt sich das Ziel ändern.

```env
VITE_APP_DOWNLOAD_URL=https://github.com/bagdanchik007/FitTrak/releases/latest
```

## Vor einer Freigabe auf Mobilgeräten

1. Produktionsbuild unter einer eigenen HTTPS-Adresse bereitstellen. localhost
   auf dem Smartphone bezeichnet das Smartphone selbst. API und WebSocket
   über denselben Host weiterleiten. Zugangstoken in WebSocket-URLs aus
   Proxy- und Serverprotokollen heraushalten.
2. Manifest, Startadresse, Icons, sichere Bildschirmränder, Tastatur und
   Berechtigungen auf echten Geräten prüfen. In Safari auf iOS das Hinzufügen
   zum Home-Bildschirm und in Chrome auf Android das Installationsangebot testen.
3. Start im eigenen Fenster, Aktualisierung, erneute Anmeldung, Abmeldung und
   Verbindungsabbrüche kontrollieren. Für die Veröffentlichung in einem Store
   wären zusätzlich geeignete Pakete, Signaturen und Plattformtests nötig.

Nur der Produktionsbuild registriert den Service Worker. Er puffert öffentliche
Dateien und eine Startseite. API-Aufrufe sind ausgeschlossen. Persönliche
Einträge, Live-Training und Speichern benötigen weiterhin eine Serververbindung.
Es gibt keine Warteschlange für Offline-Änderungen.
