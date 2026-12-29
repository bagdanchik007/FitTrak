import { useLanguage } from "../components/Language";
import { apiFetch } from "../api/client";
import { FormEvent, useState } from "react";
import { useDocumentTitle } from "../hooks/useDocumentTitle";
import { Link, useNavigate } from "react-router-dom";
import { login, register } from "../api/auth";
import { passwordHints } from "../lib/passwordHints";
import { ErrorBanner } from "../components/ErrorBanner";

export function Register() {
  const { t: tr } = useLanguage();

  useDocumentTitle(tr("Registrieren"));
  const navigate = useNavigate();
  const [fullName, setFullName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [score, show] = useState("");
  const [testing, wait] = useState(false);
  async function check() {
    wait(true);
    try {
      const r = await apiFetch<{ score: number }>(
        "/meta/password-strength",
        { method: "POST", body: JSON.stringify({ password }) },
        false,
      );
      show(tr("Passwortstärke") + " · " + r.score + "/4");
    } catch {
      show(tr("Prüfung derzeit nicht verfügbar."));
    } finally {
      wait(false);
    }
  }
  const [loading, setLoading] = useState(false);

  async function onSubmit(e: FormEvent) {
    e.preventDefault();
    setError(null);
    setLoading(true);
    try {
      await register(email, password, fullName);
      await login(email, password);
      navigate("/dashboard");
    } catch (err) {
      setError(
        tr("Registrierung oder Anmeldung fehlgeschlagen. Prüfe deine Angaben."),
      );
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="panel mx-auto max-w-md mt-8">
      <h1 className="text-2xl font-bold">{tr("Konto erstellen")}</h1>
      <p className="mt-1 text-sm text-slate-400">
        {tr("Schon registriert?")}{" "}
        <Link className="text-brand-500 hover:underline" to="/login">
          {tr("Anmelden")}
        </Link>
      </p>
      <form onSubmit={onSubmit} className="mt-6 space-y-4">
        <label className="block text-sm">
          <span className="text-slate-400">{tr("Vollständiger Name")}</span>
          <input
            className="mt-1 w-full rounded-lg border border-slate-700 bg-slate-900 px-3 py-2"
            value={fullName}
            onChange={(e) => setFullName(e.target.value)}
          />
        </label>
        <label className="block text-sm">
          <span className="text-slate-400">{tr("E-Mail")}</span>
          <input
            type="email"
            required
            className="mt-1 w-full rounded-lg border border-slate-700 bg-slate-900 px-3 py-2"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
          />
        </label>
        <label className="block text-sm">
          <span className="text-slate-400">{tr("Passwort")}</span>
          <input
            type="password"
            required
            minLength={8}
            className="mt-1 w-full rounded-lg border border-slate-700 bg-slate-900 px-3 py-2"
            value={password}
            disabled={testing}
            onChange={(e) => {
              show("");
              setPassword(e.target.value);
            }}
          />
        </label>
        {passwordHints(password).length > 0 && (
          <ul className="list-disc pl-5 text-xs text-slate-400">
            {passwordHints(password).map((h) => (
              <li key={h}>{tr(h)}</li>
            ))}
          </ul>
        )}
        <button
          type="button"
          className="secondary"
          onClick={check}
          disabled={!password || testing || loading}
        >
          {tr("Passwort auf FitTrack-Server prüfen")}
        </button>
        <p role="status" className="muted">
          {testing ? tr("Bitte warten …") : score}
        </p>
        {error && (
          <ErrorBanner message={tr(error)} onDismiss={() => setError(null)} />
        )}
        <button
          type="submit"
          disabled={loading || testing}
          className="w-full rounded-lg bg-brand-600 py-2 text-sm font-semibold hover:bg-brand-700 disabled:opacity-50"
        >
          {tr(loading ? "Bitte warten …" : "Registrieren")}
        </button>
      </form>
    </div>
  );
}
