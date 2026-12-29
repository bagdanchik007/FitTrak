import { useLanguage } from "../components/Language";
import { FormEvent, useState } from "react";
import { useDocumentTitle } from "../hooks/useDocumentTitle";
import { Link, useNavigate } from "react-router-dom";
import { login } from "../api/auth";
import { ErrorBanner } from "../components/ErrorBanner";

export function Login() {
  const { t: tr } = useLanguage();

  useDocumentTitle(tr("Anmelden"));
  const navigate = useNavigate();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  async function onSubmit(e: FormEvent) {
    e.preventDefault();
    setError(null);
    setLoading(true);
    try {
      await login(email, password);
      navigate("/dashboard");
    } catch (err) {
      setError(
        tr("Anmeldung fehlgeschlagen. Prüfe E-Mail-Adresse und Passwort."),
      );
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="panel mx-auto max-w-md mt-8">
      <h1 className="text-2xl font-bold">{tr("Anmelden")}</h1>
      <p className="mt-1 text-sm text-slate-400">
        {tr("Noch kein Konto?")}{" "}
        <Link className="text-brand-500 hover:underline" to="/register">
          {tr("Registrieren")}
        </Link>
      </p>
      <form onSubmit={onSubmit} className="mt-6 space-y-4">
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
            className="mt-1 w-full rounded-lg border border-slate-700 bg-slate-900 px-3 py-2"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
          />
        </label>
        {error && (
          <ErrorBanner message={error} onDismiss={() => setError(null)} />
        )}
        <button
          type="submit"
          disabled={loading}
          className="w-full rounded-lg bg-brand-600 py-2 text-sm font-semibold hover:bg-brand-700 disabled:opacity-50"
        >
          {tr(loading ? "Bitte warten …" : "Anmelden")}
        </button>
      </form>
    </div>
  );
}
