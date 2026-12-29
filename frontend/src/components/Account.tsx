import { useLanguage } from "./Language";
import { useState } from "react";
import { useNavigate } from "react-router-dom";
import { me } from "../api/auth";
import { apiFetch } from "../api/client";
import { fetchEffectivePreferences } from "../api/preferences";
import { clearTokens } from "../lib/auth";
import { useResource, send } from "../hooks/useResource";
import { Feedback } from "./Feedback";

async function profile() {
  const [user, summary, status, version] = await Promise.all([
    me(),
    apiFetch<{ total_workouts: number; workouts_last_7_days: number }>(
      "/users/me/activity-summary",
    ),
    apiFetch<{ verified: boolean }>("/auth/verification-status"),
    apiFetch<{ version: string }>("/meta/version"),
  ]);
  return { user, summary, status, version };
}
async function downloadProfile(id: string) {
  const user = await apiFetch("/users/" + id);
  const goals: unknown[] = [];
  for (;;) {
    const page = await apiFetch<unknown[]>(
      "/goals?limit=100&skip=" + goals.length,
    );
    goals.push(...page);
    if (page.length < 100) break;
  }
  const url = URL.createObjectURL(
    new Blob([JSON.stringify({ user, goals }, null, 2)], {
      type: "application/json",
    }),
  );
  const link = document.createElement("a");
  link.href = url;
  link.download = "fittrack-profil-ziele.json";
  link.click();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}
function Connection() {
  const { t: tr } = useLanguage();

  const [message, show] = useState("");
  const [busy, wait] = useState(false);
  async function check() {
    wait(true);
    show("");
    try {
      const [health, ready, version, build, features] = await Promise.all([
        apiFetch<{ status: string }>("/health"),
        apiFetch<{ status: string }>("/health/ready"),
        apiFetch<{ version: string }>("/health/version"),
        apiFetch<{ api: string }>("/meta/build"),
        apiFetch<{ live_session: boolean }>("/meta/features"),
      ]);
      show(
        (health.status === "healthy" && ready.status === "ready"
          ? tr("Server und Datenbank erreichbar")
          : tr("Verbindung eingeschränkt")) +
          " · Version " +
          version.version +
          " · API " +
          build.api +
          " · Live-Training " +
          (features.live_session ? tr("unterstützt") : tr("nicht verfügbar")),
      );
    } catch {
      show("Verbindung zu Server und Datenbank konnte nicht bestätigt werden.");
    } finally {
      wait(false);
    }
  }
  return (
    <div>
      <button
        className="secondary"
        disabled={busy}
        onClick={check}
        type="button"
      >
        {tr("Verbindung prüfen")}
      </button>
      <p className="muted" role="status">
        {busy ? tr("Prüfung läuft …") : tr(message)}
      </p>
    </div>
  );
}
export function Account() {
  const { t: tr } = useLanguage();

  const s = useResource(profile);
  const nav = useNavigate();
  const [code, type] = useState("");
  const [info, show] = useState("");
  const [dev, local] = useState(false);
  const d = s.data;
  return (
    <section className="fitness panel">
      <Connection />
      <Feedback state={s} />
      {d && (
        <>
          <h2>{d.user.email}</h2>
          <p className="muted">
            {d.summary.total_workouts} {tr("Trainings ·")}{" "}
            {d.summary.workouts_last_7_days} {tr("in sieben Tagen · FitTrack")}{" "}
            {d.version.version}
          </p>
          <button
            type="button"
            className="secondary"
            disabled={s.saving}
            onClick={() =>
              s.act(() => downloadProfile(d.user.id), "Download gestartet.")
            }
          >
            {tr("Profil und Ziele als JSON laden")}
          </button>
          <form
            className="row"
            onSubmit={(e) => {
              e.preventDefault();
              const form = new FormData(e.currentTarget);
              s.act(
                () =>
                  send("/users/me", "PATCH", {
                    full_name: String(form.get("name")).trim(),
                  }),
                "Name gespeichert.",
              );
            }}
          >
            <label className="flex-1">
              {tr("Anzeigename")}
              <input
                required
                maxLength={150}
                name="name"
                defaultValue={d.user.full_name ?? ""}
              />
            </label>
            <button className="secondary self-end" disabled={s.saving}>
              {tr("Name speichern")}
            </button>
          </form>
          {d.status.verified ? (
            <p className="text-brand-700">{tr("E-Mail bestätigt")}</p>
          ) : (
            <details>
              <summary>{tr("E-Mail bestätigen")}</summary>
              <button
                className="secondary"
                disabled={s.saving}
                onClick={() =>
                  s.act(async () => {
                    const result = await send<{
                      token?: string;
                      delivery?: { status: string };
                    }>("/auth/request-verification", "POST");
                    if (result.delivery?.status !== "sent" && !result.token)
                      throw new Error("Kein E-Mail-Versand möglich.");
                    local(!!result.token);
                    type(result.token ?? "");
                  }, "Bestätigungscode angefordert.")
                }
              >
                {tr("Code anfordern")}
              </button>
              {dev && (
                <p className="muted">
                  {tr(
                    "Lokaler Testcode eingesetzt. Es wurde keine E-Mail verschickt.",
                  )}
                </p>
              )}
              <button
                type="button"
                className="secondary"
                disabled={s.saving}
                onClick={() =>
                  s.act(() => downloadProfile(d.user.id), "Download gestartet.")
                }
              >
                {tr("Profil und Ziele als JSON laden")}
              </button>
              <form
                className="row"
                onSubmit={(e) => {
                  e.preventDefault();
                  s.act(
                    () =>
                      send("/auth/verify-email", "POST", { code: code.trim() }),
                    "E-Mail bestätigt.",
                  );
                }}
              >
                <label>
                  {tr("Bestätigungscode")}
                  <input
                    required
                    value={code}
                    onChange={(e) => type(e.target.value)}
                  />
                </label>
                <button className="action" disabled={s.saving}>
                  {tr("Bestätigen")}
                </button>
              </form>
            </details>
          )}
          <div className="row">
            <button
              className="secondary"
              onClick={async () => {
                try {
                  const p = await fetchEffectivePreferences();
                  show(
                    tr("Gespeichert · ") +
                      p.weekly_goal_workouts +
                      tr(" Trainings pro Woche · ") +
                      p.weight_unit +
                      " · " +
                      String(p.language).toUpperCase(),
                  );
                } catch {
                  show("Einstellungen nicht verfügbar.");
                }
              }}
            >
              {tr("Aktive Vorgaben prüfen")}
            </button>
            <button
              className="secondary"
              onClick={async () => {
                if (
                  !confirm(
                    "Alle Sitzungen abmelden? Bereits ausgestellte Zugriffstoken gelten bis zum Ablauf.",
                  )
                )
                  return;
                try {
                  await send("/auth/logout-all", "POST");
                  clearTokens();
                  nav("/login");
                } catch {
                  s.fail("Abmeldung fehlgeschlagen.");
                }
              }}
            >
              {tr("Überall abmelden")}
            </button>
          </div>
          <p role="status">{tr(info)}</p>
        </>
      )}
    </section>
  );
}
