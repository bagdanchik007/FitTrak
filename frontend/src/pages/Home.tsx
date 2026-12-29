import { useLanguage } from "../components/Language";
import { Link, Navigate } from "react-router-dom";
import {
  ArrowRight,
  Dumbbell,
  Utensils,
  ChartNoAxesCombined,
  Sparkles,
} from "lucide-react";
import { useDocumentTitle } from "../hooks/useDocumentTitle";
import { InstallAppButton } from "../components/InstallAppButton";
import { isAuthenticated } from "../lib/auth";
import { features, intro, teamAlt } from "../welcome/content";
import team from "../welcome/team.png";
import "./welcome.css";

const icons = [Dumbbell, Utensils, ChartNoAxesCombined, Sparkles];

export function Home() {
  const { t: tr } = useLanguage();

  useDocumentTitle(tr("Willkommen bei FitTrack"));
  if (isAuthenticated()) return <Navigate to="/dashboard" replace />;
  return (
    <div className="welcome">
      <section className="welcome-hero">
        <div>
          <h1>
            {tr("Dein Training.")}
            <br />
            <span>{tr("Dein Tempo.")}</span>
          </h1>
          <p>{tr(intro)}</p>
          <div className="flex flex-wrap gap-3">
            <Link to="/register" className="action">
              {tr("Konto erstellen")} <ArrowRight size={18} />
            </Link>
            <Link to="/login" className="secondary">
              {tr("Anmelden")}
            </Link>
          </div>
        </div>
        <img src={team} width="512" height="512" alt={teamAlt} />
      </section>
      <section className="welcome-tools" aria-label={tr("Was FitTrack bietet")}>
        {features.map(([title, description], i) => {
          const Icon = icons[i];
          return (
            <article key={tr(title)}>
              <Icon size={24} aria-hidden />
              <h2>{tr(title)}</h2>
              <p>{tr(description)}</p>
            </article>
          );
        })}
      </section>
      <details className="mt-8 border-t border-slate-800 pt-3">
        <summary className="text-sm text-slate-300">
          {tr("Web-App installieren und Projektversionen ansehen")}
        </summary>
        <InstallAppButton />
      </details>
    </div>
  );
}
