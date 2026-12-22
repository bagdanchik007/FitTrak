export type Tokens = { access_token: string; refresh_token: string };
export type Vault = {
  device?: () => Promise<string | undefined>;
  get: () => Promise<string | null>;
  store: (s: string) => Promise<void>;
  clear: () => Promise<void>;
};
export function endpoint(raw: string, development: boolean) {
  const url = new URL(raw);
  if (
    url.username ||
    url.password ||
    url.search ||
    url.hash ||
    !(url.protocol === "https:" || (development && url.protocol === "http:"))
  )
    throw new Error("Ungültige API-Adresse. HTTPS erforderlich.");
  return url.toString().replace(/\/+$/, "");
}
export function iphoneEndpoint(input: string) {
  const raw = input.trim();
  if (!/^https:\/\//i.test(raw) || /[\s\\?#@]/.test(raw))
    throw Error("Bitte eine HTTPS-Adresse ohne Zugangsdaten eingeben.");
  let base;
  try {
    base = endpoint(raw, false);
  } catch {
    throw Error("Bitte eine gültige HTTPS-Adresse eingeben.");
  }
  const url = new URL(base);
  if (url.pathname !== "/" && url.pathname !== "/api/v1")
    throw Error("Nur die Serveradresse oder den Pfad /api/v1 eingeben.");
  return url.origin + "/api/v1";
}

export async function checkIphoneServer(input: string) {
  const base = iphoneEndpoint(input);
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), 12000);
  try {
    const response = await fetch(base + "/health/ready", {
      signal: controller.signal,
      credentials: "omit",
      redirect: "error",
    });
    if (!response.ok || response.redirected) throw Error();
    const data = await response.json();
    if (data.status !== "ready" || data.database !== "ok") throw Error();
    return base;
  } catch {
    throw Error(
      "FitTrack ist nicht erreichbar. Prüfe Adresse, Netzwerk und Server.",
    );
  } finally {
    clearTimeout(timer);
  }
}

export class Offline extends Error {
  constructor() {
    super("Keine Verbindung. Bitte prüfe Netzwerk und Serveradresse.");
  }
}
const messages: Record<number, string> = {
  400: "Bitte überprüfe deine Angaben.",
  401: "Sitzung abgelaufen. Bitte erneut anmelden.",
  403: "Zugriff verweigert.",
  404: "Eintrag nicht gefunden.",
  409: "Eintrag vorhanden oder inzwischen geändert.",
  422: "Eingaben prüfen. Beachte Wertebereiche und Pflichtfelder.",
  429: "Zu viele Anfragen. Bitte kurz warten.",
  503: "Dienst derzeit nicht erreichbar.",
};
export class Client {
  private streamFetch: typeof fetch;
  private pair?: Tokens;
  private refreshing?: Promise<void>;
  private generation = 0;
  private cache = new Map<string, unknown>();
  private writes = Promise.resolve();
  private vault: Vault;
  private base: string;
  private changed: (signed: boolean) => void;
  constructor(
    base: string,
    vault: Vault,
    changed: (signed: boolean) => void,
    privateStream: typeof fetch = fetch,
  ) {
    this.streamFetch = privateStream;
    this.base = base;
    this.vault = vault;
    this.changed = changed;
  }
  private persist(value?: Tokens) {
    const job = this.writes.then(() =>
      value
        ? this.vault.store(JSON.stringify({ base: this.base, ...value }))
        : this.vault.clear(),
    );
    this.writes = job.catch(() => {});
    return job;
  }
  async restore() {
    const raw = await this.vault.get();
    if (!raw) return;
    const data = JSON.parse(raw);
    if (data.base === this.base && data.access_token && data.refresh_token) {
      this.pair = data;
      this.changed(true);
    } else await this.persist();
  }
  private async request(
    path: string,
    method: string,
    body?: unknown,
    token?: string,
  ) {
    const form = typeof body === "string";
    const controller = new AbortController();
    const timer = setTimeout(
      () => controller.abort(),
      path === "/ai/coach" ? 40000 : 15000,
    );
    try {
      const send = path === "/ai/coach" ? this.streamFetch : fetch;
      return await send(this.base + path, {
        method,
        signal: controller.signal,
        headers: {
          ...(token ? { Authorization: "Bearer " + token } : {}),
          ...(body
            ? {
                "Content-Type": form
                  ? "application/x-www-form-urlencoded"
                  : "application/json",
              }
            : {}),
        },
        body: form ? body : JSON.stringify(body),
      });
    } catch {
      throw new Offline();
    } finally {
      clearTimeout(timer);
    }
  }
  async login(email: string, password: string, name?: string) {
    if (name !== undefined) {
      const res = await this.request("/auth/register", "POST", {
        email,
        password,
        full_name: name,
      });
      if (!res.ok)
        throw new Error(
          res.status === 409
            ? "Diese E-Mail ist bereits registriert."
            : "Registrierung fehlgeschlagen. Prüfe E-Mail und Passwort.",
        );
    }
    const res = await this.request(
      "/auth/login",
      "POST",
      "username=" +
        encodeURIComponent(email) +
        "&password=" +
        encodeURIComponent(password),
    );
    if (!res.ok)
      throw new Error(
        res.status === 401
          ? "E-Mail oder Passwort falsch."
          : (messages[res.status] ?? "Anmeldung fehlgeschlagen."),
      );
    const pair: Tokens = await res.json();
    await this.persist(pair);
    this.generation++;
    this.cache.clear();
    this.pair = pair;
    this.changed(true);
  }
  async logout() {
    const pair = this.pair;
    if (pair && this.vault.device) {
      const id = await this.vault.device().catch(() => undefined);
      if (id)
        await this.request(
          "/notifications/device/" + id,
          "DELETE",
          undefined,
          pair.access_token,
        ).catch(() => {});
    }
    this.generation++;
    this.pair = undefined;
    this.refreshing = undefined;
    this.cache.clear();
    try {
      await this.persist();
    } finally {
      this.changed(false);
    }
    if (pair)
      void this.request("/auth/logout", "POST", {
        refresh_token: pair.refresh_token,
      }).catch(() => {});
  }
  private async renew(current: Tokens) {
    const res = await this.request("/auth/refresh", "POST", {
      refresh_token: current.refresh_token,
    });
    if (this.pair !== current) throw new Error(messages[401]);
    if (!res.ok) {
      if ([400, 401, 403, 422].includes(res.status)) {
        await this.logout();
        throw new Error(messages[401]);
      }
      throw new Error(
        messages[res.status] ?? "Sitzung konnte nicht erneuert werden.",
      );
    }
    const next: Tokens = await res.json();
    if (this.pair !== current) throw new Error(messages[401]);
    await this.persist(next);
    if (this.pair === current) this.pair = next;
  }
  async api<T>(path: string, method = "GET", body?: unknown): Promise<T> {
    const current = this.pair,
      session = this.generation;
    if (!current) throw new Error(messages[401]);
    let response = await this.request(path, method, body, current.access_token);
    if (response.status === 401 && session === this.generation) {
      if (current === this.pair) {
        const pending = (this.refreshing ??= this.renew(current));
        try {
          await pending;
        } finally {
          if (this.refreshing === pending) this.refreshing = undefined;
        }
      }
      if (!this.pair || session !== this.generation)
        throw new Error(messages[401]);
      response = await this.request(path, method, body, this.pair.access_token);
    }
    if (session !== this.generation) throw new Error(messages[401]);
    if (response.status === 401) await this.logout();
    if (!response.ok)
      throw new Error(
        messages[response.status] ??
          "Anfrage fehlgeschlagen. Bitte erneut versuchen.",
      );
    if (method !== "GET") this.cache.clear();
    if (path === "/ai/coach") return response as T;
    return response.status === 204
      ? (undefined as T)
      : ((await response.json()) as T);
  }
  async read<T>(key: string, loader: () => Promise<T>) {
    const session = this.generation;
    try {
      const data = await loader();
      if (session !== this.generation) throw new Error(messages[401]);
      if (this.cache.size >= 40)
        this.cache.delete(this.cache.keys().next().value!);
      this.cache.set(key, data);
      return { data, offline: false };
    } catch (e) {
      if (
        e instanceof Offline &&
        session === this.generation &&
        this.cache.has(key)
      )
        return { data: this.cache.get(key) as T, offline: true };
      throw e;
    }
  }
  async live() {
    await this.api("/live-session/status");
    if (!this.pair) throw new Error(messages[401]);
    return {
      url: this.base.replace(/^http/, "ws") + "/ws/live-session",
      headers: { Authorization: "Bearer " + this.pair.access_token },
    };
  }
}
