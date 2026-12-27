import { apiFetch } from "../api/client";
import { FormEvent, useState } from "react";
import { useDocumentTitle } from "../hooks/useDocumentTitle";
import { Link, useNavigate } from "react-router-dom";
import { login, register } from "../api/auth";
import { passwordHints } from "../lib/passwordHints";
import { ErrorBanner } from "../components/ErrorBanner";

export function Register() {
  useDocumentTitle("Registrieren");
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
      show("Passwortstärke nach Serverregeln · " + r.score + " von 4 Punkten");
    } catch {
      show("Prüfung derzeit nicht verfügbar.");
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
        "Registrierung oder Anmeldung fehlgeschlagen. Prüfe deine Angaben.",
      );
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="panel mx-auto max-w-md mt-8">
      <div className="flex items-center gap-2 text-xl font-black italic"><img src="/icon.svg" width="48" height="48" alt=""/>FitTrack</div>
      <h1 className="text-2xl font-bold">Konto erstellen</h1>
      <p className="mt-1 text-sm text-slate-400">
        Schon registriert?{" "}
        <Link className="text-brand-500 hover:underline" to="/login">
          Anmelden
        </Link>
      </p>
      <form onSubmit={onSubmit} className="mt-6 space-y-4">
        <label className="block text-sm">
          <span className="text-slate-400">Vollständiger Name</span>
          <input
            className="mt-1 w-full rounded-lg border border-slate-700 bg-slate-900 px-3 py-2"
            value={fullName}
            onChange={(e) => setFullName(e.target.value)}
          />
        </label>
        <label className="block text-sm">
          <span className="text-slate-400">E-Mail</span>
          <input
            type="email"
            required
            className="mt-1 w-full rounded-lg border border-slate-700 bg-slate-900 px-3 py-2"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
          />
        </label>
        <label className="block text-sm">
          <span className="text-slate-400">Passwort</span>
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
              <li key={h}>{h}</li>
            ))}
          </ul>
        )}
        <button
          type="button"
          className="secondary"
          onClick={check}
          disabled={!password || testing || loading}
        >
          Passwort auf FitTrack-Server prüfen
        </button>
        <p role="status" className="muted">
          {testing ? "Wird geprüft …" : score}
        </p>
        {error && (
          <ErrorBanner message={error} onDismiss={() => setError(null)} />
        )}
        <button
          type="submit"
          disabled={loading || testing}
          className="w-full rounded-lg bg-brand-600 py-2 text-sm font-semibold hover:bg-brand-700 disabled:opacity-50"
        >
          {loading ? "Konto wird erstellt …" : "Registrieren"}
        </button>
      </form>
    </div>
  );
}
