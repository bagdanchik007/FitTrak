import {
  clearTokens,
  getAccessToken,
  getRefreshToken,
  rotateTokens,
  sessionGeneration,
} from "../lib/auth.ts";
import type { TokenResponse } from "../types/api";

const API_BASE = import.meta.env?.VITE_API_BASE ?? "/api/v1";

async function request(url: string, options: RequestInit) {
  try {
    return await fetch(url, options);
  } catch {
    throw new Error(
      "Keine Verbindung zum Server. Bitte prüfe deine Internetverbindung.",
    );
  }
}

let refreshing: { session: string; done: Promise<boolean> } | undefined;
async function tryRefresh(): Promise<boolean> {
  const refresh = getRefreshToken();
  if (!refresh) return false;
  const res = await request(`${API_BASE}/auth/refresh`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ refresh_token: refresh }),
  });
  if (getRefreshToken() !== refresh) return false;
  if (!res.ok) {
    if (![400, 401, 403, 422].includes(res.status))
      throw new Error("Dienst derzeit nicht erreichbar.");
    clearTokens();
    return false;
  }
  const data = (await res.json()) as TokenResponse;
  if (getRefreshToken() !== refresh) return false;
  rotateTokens(data.access_token, data.refresh_token);
  return true;
}

export async function apiFetch<T>(
  path: string,
  options: RequestInit = {},
  auth = true,
): Promise<T> {
  const session = sessionGeneration();
  function checkSession() {
    if (auth && session !== sessionGeneration())
      throw new Error("Sitzung abgelaufen. Bitte erneut anmelden.");
  }
  const headers = new Headers(options.headers);
  if (!headers.has("Content-Type") && options.body) {
    headers.set("Content-Type", "application/json");
  }
  if (auth) {
    const token = getAccessToken();
    if (token) headers.set("Authorization", `Bearer ${token}`);
  }
  let res = await request(`${API_BASE}${path}`, { ...options, headers });
  checkSession();
  if (res.status === 401 && auth) {
    const current = getAccessToken();
    const newer =
      current && headers.get("Authorization") !== "Bearer " + current;
    if (!newer && refreshing?.session !== session) {
      const done = tryRefresh().finally(() => {
        if (refreshing?.done === done) refreshing = undefined;
      });
      refreshing = { session, done };
    }
    const ok = newer || (await refreshing?.done);
    checkSession();
    if (ok) {
      headers.set("Authorization", `Bearer ${getAccessToken()}`);
      res = await request(`${API_BASE}${path}`, { ...options, headers });
      checkSession();
    }
  }
  if (!res.ok) {
    const errors: Record<number, string> = {
      400: "Bitte überprüfe deine Angaben.",
      401: "Sitzung abgelaufen. Bitte erneut anmelden.",
      403: "Zugriff nicht erlaubt.",
      404: "Eintrag nicht gefunden.",
      409: "Dieser Eintrag ist bereits vorhanden oder wird noch verwendet.",
      422: "Bitte überprüfe die Eingaben und zulässigen Werte.",
      429: "Zu viele Anfragen. Bitte warte einen Moment.",
    };
    if (path === "/ai/meal-photo") {
      errors[409] = "Dieses Bild wurde bereits analysiert. Bitte kurz warten.";
      errors[413] = "Bild zu groß. Bitte zuschneiden.";
      errors[422] = "Bildformat oder Angaben prüfen.";
      errors[502] = "Keine verwertbare Schätzung erhalten.";
      errors[503] = "Fotoanalyse nicht eingerichtet oder ausgelastet.";
      errors[504] = "Die Fotoanalyse dauert zu lange.";
    }
    if (path === "/ai/coach") {
      errors[409] = "Verlauf geändert. Bitte neu laden.";
      errors[503] = "KI nicht konfiguriert.";
    }
    if (path.startsWith("/foods/")) {
      errors[404] =
        "Produkt nicht gefunden. Prüfe den Barcode oder suche nach dem Namen.";
      errors[503] =
        "Open Food Facts ist gerade nicht erreichbar oder liefert unvollständige Produktdaten. Bitte versuche es später erneut.";
    }
    if (path.endsWith("/meals")) {
      errors[409] =
        "Die Produktdaten haben sich geändert. Bitte wähle das Produkt erneut aus.";
      errors[422] = "Bitte prüfe die Menge, die Nährwerte und die Einheit.";
    }
    throw new Error(
      errors[res.status] ?? "Anfrage fehlgeschlagen. Bitte versuche es erneut.",
    );
  }
  if (path === "/ai/coach") return res as T;
  if (res.status === 204) return undefined as T;
  const value = (await res.json()) as T;
  checkSession();
  return value;
}
