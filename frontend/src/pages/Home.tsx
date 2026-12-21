import { Link } from "react-router-dom";
import { useDocumentTitle } from "../hooks/useDocumentTitle";
import { InstallAppButton } from "../components/InstallAppButton";
import { isAuthenticated } from "../lib/auth";

export function Home() {
  useDocumentTitle("Startseite");
  const authed = isAuthenticated();
  return (
    <div className="space-y-8">
      <section className="rounded-2xl border border-slate-800 bg-gradient-to-br from-slate-900 to-slate-950 p-6 sm:p-8">
        <h1 className="text-3xl font-bold tracking-tight sm:text-4xl">
          Trainiere mit <span className="text-brand-500">FitTrack</span>
        </h1>
        <p className="mt-3 max-w-xl text-slate-400">
          Plane dein Training, erfasse Mahlzeiten und verfolge deine
          Fortschritte auf dem Handy und am Computer.
        </p>
        <div className="mt-6 flex flex-wrap gap-3">
          {authed ? (
            <Link
              to="/dashboard"
              className="rounded-lg bg-slate-100 px-4 py-2 text-sm font-semibold text-slate-900 hover:bg-white"
            >
              Zur Übersicht
            </Link>
          ) : (
            <>
              <Link
                to="/register"
                className="rounded-lg border border-slate-600 px-4 py-2 text-sm text-slate-200 hover:bg-slate-800"
              >
                Registrieren
              </Link>
              <Link
                to="/login"
                className="rounded-lg border border-slate-700 px-4 py-2 text-sm text-slate-200 hover:bg-slate-800"
              >
                Anmelden
              </Link>
            </>
          )}
        </div>
        <div className="mt-6 border-t border-slate-800 pt-6">
          <p className="mb-3 text-xs uppercase tracking-wide text-slate-500">
            Web-App im Browser
          </p>
          <InstallAppButton />
        </div>
      </section>
      <div className="grid gap-4 sm:grid-cols-3">
        {[
          "Trainings & Sätze",
          "Trainingsserien & Coach",
          "Schritte & Ernährung",
        ].map((t) => (
          <div
            key={t}
            className="rounded-xl border border-slate-800 bg-slate-900/50 p-4 text-sm text-slate-300"
          >
            {t}
          </div>
        ))}
      </div>
    </div>
  );
}
