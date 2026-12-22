# Live session (WebSocket)

## Endpoint

Die native App verwendet `WS /api/v1/ws/live-session` mit
`Authorization: Bearer <access_jwt>` im Handshake. Die Web-App sendet
`Sec-WebSocket-Protocol: fittrack, <access_jwt>`. Der Server bestätigt nur
`fittrack` und schließt bei Tokenablauf mit 4401. Für ältere Clients
bleibt der Parameter `token` verfügbar. In Produktion WSS einsetzen,
Header weiterleiten und Zugangsdaten sowie Querystrings aus Logs entfernen.

## Client events (JSON)

- `{ "event": "set_logged", "exercise_name": "Bench Press" }`
- `{ "event": "exercise_changed", "exercise_name": "Squat" }`
- `{ "event": "ended" }`
- `{ "event": "ping" }`

## HTTP

`GET /api/v1/live-session/status` — snapshot of active session for the authenticated user.

## Notes

In-memory hub is process-local (demo / single instance). Horizontal scale would use Redis pub/sub.
