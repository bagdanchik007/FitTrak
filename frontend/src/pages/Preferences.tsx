import { codes, languages, validLanguage } from "../api/languages";
import { useLanguage } from "../components/Language";
import { Account } from "../components/Account";
import { Link } from "react-router-dom";
import { fetchInsights, type Insights } from "../api/ai";
import { FormEvent, useEffect, useState } from "react";
import { useDocumentTitle } from "../hooks/useDocumentTitle";
import { useNavigate } from "react-router-dom";
import {
  fetchPreferences,
  resetPreferences,
  updatePreferences,
} from "../api/preferences";
import { changePassword, softDeleteAccount } from "../api/account";
import { isAuthenticated } from "../lib/auth";
import { ErrorBanner } from "../components/ErrorBanner";
import {
  softDeleteConfirmLabel,
  softDeleteWarning,
} from "../lib/softDeleteCopy";

export function Preferences() {
  const { t: tr, lang, change } = useLanguage();

  useDocumentTitle(tr("Einstellungen"));
  const navigate = useNavigate();
  const [insights, show] = useState<Insights>();
  const [status, notify] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);
  const [loaded, ready] = useState(false);
  const [unit, setUnit] = useState("kg");

  const [weeklyGoal, setWeeklyGoal] = useState(3);
  const [reminders, setReminders] = useState(false);
  const [currentPw, setCurrentPw] = useState("");
  const [newPw, setNewPw] = useState("");
  const [pwMsg, setPwMsg] = useState<string | null>(null);

  function load() {
    fetchInsights()
      .then(show)
      .catch(() => setError("Verbindungsstatus nicht verfügbar."));
    fetchPreferences()
      .then((p) => {
        ready(true);
        setUnit(String(p.weight_unit ?? "kg"));

        setWeeklyGoal(Number(p.weekly_goal_workouts ?? 3));
        setReminders(Boolean(p.email_reminders));
      })
      .catch((err) =>
        setError(err instanceof Error ? err.message : "Laden fehlgeschlagen"),
      );
  }

  useEffect(() => {
    if (!isAuthenticated()) {
      navigate("/login");
      return;
    }
    load();
  }, [navigate]);

  async function onSave(e: FormEvent) {
    e.preventDefault();
    setError(null);
    setSaving(true);
    notify("");
    try {
      await updatePreferences({
        weight_unit: unit,

        weekly_goal_workouts: weeklyGoal,
        email_reminders: reminders,
      });
      load();
      notify("Einstellungen aktualisiert.");
    } catch (err) {
      setError(err instanceof Error ? err.message : "Speichern fehlgeschlagen");
    } finally {
      setSaving(false);
    }
  }

  async function onReset() {
    if (!confirm(tr("Einstellungen zurücksetzen?"))) return;
    setError(null);
    setSaving(true);
    notify("");
    try {
      await resetPreferences();
      load();
      notify("Einstellungen aktualisiert.");
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "Zurücksetzen fehlgeschlagen",
      );
    } finally {
      setSaving(false);
    }
  }

  async function onChangePassword(e: FormEvent) {
    e.preventDefault();
    setPwMsg(null);
    setError(null);
    try {
      await changePassword(currentPw, newPw);
      setCurrentPw("");
      setNewPw("");
      setPwMsg("Passwort geändert.");
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : "Passwort konnte nicht geändert werden",
      );
    }
  }

  async function onSoftDelete() {
    if (!window.confirm(`${tr(softDeleteWarning())}\n\n${tr("Fortfahren?")}`))
      return;
    setError(null);
    try {
      await softDeleteAccount();
      navigate("/login");
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : "Konto konnte nicht deaktiviert werden",
      );
    }
  }

  return (
    <div className="space-y-6">
      <h1 className="text-2xl font-bold">{tr("Profil & Einstellungen")}</h1>
      {error && (
        <ErrorBanner message={tr(error)} onDismiss={() => setError(null)} />
      )}

      <Account />
      <Link to="/nutrition" className="block text-brand-700">
        {tr("Körperdaten & Tagesziele bearbeiten →")}
      </Link>
      <p role="status">{tr(status)}</p>
      {!loaded ? (
        <p role="status">{tr("Einstellungen werden geladen …")}</p>
      ) : (
        <form
          onSubmit={onSave}
          className="space-y-3 rounded-xl border border-slate-800 bg-slate-900/50 p-4"
        >
          <h2 className="text-sm font-medium text-slate-300">
            {tr("Trainingseinstellungen")}
          </h2>
          <p className="muted">
            {tr(
              "Sprache und Einheit sind gespeicherte Präferenzen. Diese Oberfläche verwendet Deutsch und Kilogramm.",
            )}
          </p>
          <label className="block text-sm">
            <span className="text-slate-400">{tr("Gewichtseinheit")}</span>
            <select
              className="mt-1 w-full rounded-lg border border-slate-700 bg-slate-950 px-3 py-2"
              value={unit}
              onChange={(e) => setUnit(e.target.value)}
            >
              <option value="kg">kg</option>
              <option value="lbs">lbs</option>
            </select>
          </label>
          <label className="block text-sm">
            <span className="text-slate-400">{tr("Sprache")}</span>
            <select
              className="mt-1 w-full rounded-lg border border-slate-700 bg-slate-950 px-3 py-2"
              value={lang}
              onChange={(e) => change(validLanguage(e.target.value))}
            >
              {codes.map((c) => (
                <option key={c} value={c} lang={c}>
                  {languages[c]}
                </option>
              ))}
            </select>
          </label>
          <label className="block text-sm">
            <span className="text-slate-400">
              {tr("Trainingsziel pro Woche")}
            </span>
            <input
              type="number"
              min={1}
              max={14}
              className="mt-1 w-full rounded-lg border border-slate-700 bg-slate-950 px-3 py-2"
              value={weeklyGoal}
              onChange={(e) => setWeeklyGoal(Number(e.target.value))}
            />
          </label>
          <label className="flex items-center gap-2 text-sm text-slate-300">
            <input
              type="checkbox"
              checked={reminders}
              onChange={(e) => setReminders(e.target.checked)}
            />
            {tr("Erinnerungen per E-Mail (Wunsch speichern)")}
          </label>
          <div className="flex flex-wrap gap-2">
            <button
              type="submit"
              disabled={saving}
              className="rounded-lg bg-brand-600 px-4 py-2 text-sm font-medium hover:bg-brand-700 disabled:opacity-50"
            >
              {saving ? tr("Speichern …") : tr("Einstellungen speichern")}
            </button>
            <button
              type="button"
              onClick={onReset}
              disabled={saving}
              className="rounded-lg border border-slate-700 px-4 py-2 text-sm hover:bg-slate-800 disabled:opacity-50"
            >
              {tr("Zurücksetzen")}
            </button>
          </div>
        </form>
      )}

      <form
        onSubmit={onChangePassword}
        className="space-y-3 rounded-xl border border-slate-800 bg-slate-900/50 p-4"
      >
        <h2 className="text-sm font-medium text-slate-300">
          {tr("Passwort ändern")}
        </h2>
        {pwMsg && <p className="text-sm text-brand-700">{tr(pwMsg)}</p>}
        <input
          type="password"
          required
          minLength={8}
          placeholder={tr("Aktuelles Passwort")}
          className="w-full rounded-lg border border-slate-700 bg-slate-950 px-3 py-2 text-sm"
          value={currentPw}
          onChange={(e) => setCurrentPw(e.target.value)}
        />
        <input
          type="password"
          required
          minLength={8}
          placeholder={tr("Neues Passwort")}
          className="w-full rounded-lg border border-slate-700 bg-slate-950 px-3 py-2 text-sm"
          value={newPw}
          onChange={(e) => setNewPw(e.target.value)}
        />
        <button
          type="submit"
          className="rounded-lg bg-brand-600 px-4 py-2 text-sm font-medium hover:bg-brand-700"
        >
          {tr("Passwort aktualisieren")}
        </button>
      </form>

      <section className="panel">
        <h2>{tr("Fitnessuhren & Sensoren")}</h2>
        <p>
          {!insights
            ? tr("Status nicht verfügbar")
            : insights.wearable.connected
              ? "" + tr("Verbunden mit") + " " + insights.wearable.provider
              : insights.wearable.provider
                ? "" +
                  tr("Letzte Datenquelle ·") +
                  " " +
                  insights.wearable.provider +
                  (" " + tr("· Berechtigungen am Handy prüfen.") + "")
                : tr(
                    "Noch kein Plattformimport. Unter Schritte auf dem Handy einrichten.",
                  )}
        </p>
        <Link to="/steps" className="block text-brand-700">
          {tr("Schritte manuell erfassen →")}
        </Link>
      </section>

      <section className="rounded-xl border border-red-900/40 bg-red-950/20 p-4 text-sm">
        <p className="font-medium text-red-300">
          {tr(softDeleteConfirmLabel())}
        </p>
        <p className="mt-1 text-slate-400">{tr(softDeleteWarning())}</p>
        <button
          type="button"
          onClick={onSoftDelete}
          className="mt-3 rounded-lg border border-red-800 px-3 py-1.5 text-sm text-red-300 hover:bg-red-950"
        >
          {tr(softDeleteConfirmLabel())}
        </button>
      </section>
    </div>
  );
}
