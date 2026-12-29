import {
  CircleUserRound,
  LayoutDashboard,
  Footprints,
  Utensils,
  Dumbbell,
  ChartNoAxesCombined,
  Sparkles,
  UserRound,
  Menu,
  ChevronDown,
  Bell,
} from "lucide-react";
import { useRef, useEffect, useState } from "react";
import {
  Link,
  NavLink,
  Outlet,
  useLocation,
  useNavigate,
} from "react-router-dom";
import { useLanguage, LanguageButton } from "./Language";
import { logout } from "../api/auth";
import { isAuthenticated } from "../lib/auth";

const RELEASES_URL =
  import.meta.env.VITE_APP_DOWNLOAD_URL ||
  "https://github.com/bagdanchik007/FitTrak/releases/latest";

const groups = [
  [
    "Übersicht",
    ["dashboard", "Wochenbericht"],
    ["goals", "Ziele"],
    ["notifications", "Hinweise"],
  ],
  [
    "Aktivität",
    ["steps", "Schritte & Distanz"],
    ["workouts", "Trainings"],
    ["live", "Live-Training"],
    ["activity", "Verlauf"],
    ["calculators", "Rechner"],
  ],
  ["Ernährung", ["nutrition", "Mahlzeiten & Tagesziele"]],
  [
    "Trainingsplanung",
    ["exercises", "Übungssuche"],
    ["templates", "Trainingspläne"],
  ],
  [
    "Fortschritt",
    ["progress", "Kraft & Muskelgruppen"],
    ["streaks", "Trainingsserie"],
    ["body-weight", "Körpergewicht"],
    ["journal", "Tagebuch"],
  ],
  ["Coach", ["coach", "Persönlicher Coach"]],
  ["Profil", ["preferences", "Einstellungen"]],
] as const;

const icons = [
  LayoutDashboard,
  Footprints,
  Utensils,
  Dumbbell,
  ChartNoAxesCombined,
  Sparkles,
  UserRound,
];
const primaryNav = [
  { to: "/dashboard", short: "Übersicht", icon: LayoutDashboard },
  { to: "/workouts", short: "Training", icon: Dumbbell },
  { to: "/nutrition", short: "Ernährung", icon: Utensils },
  { to: "/coach", short: "Coach", icon: Sparkles },
];
function Brand() {
  return (
    <span className="inline-flex items-center gap-2 text-xl font-extrabold tracking-tight text-white">
      <Dumbbell
        className="-rotate-45 text-brand-500"
        strokeWidth={2.2}
        size={27}
      />
      <span>
        FIT<span className="text-brand-500">TRACK</span>
      </span>
    </span>
  );
}
function Sections({ close }: { close?: () => void }) {
  const { t: tr } = useLanguage();

  const { pathname } = useLocation();
  return (
    <>
      {groups.map(([label, ...links], i) => {
        const Icon = icons[i];
        const active = links.some(([path]) => pathname === "/" + path);
        const style =
          "flex min-h-12 cursor-pointer items-center gap-3 rounded-xl px-3 text-sm font-bold hover:bg-slate-800 " +
          (active ? "bg-brand-500/10 text-brand-500" : "text-slate-300");
        const title = (
          <>
            <Icon size={20} />
            {tr(label)}
          </>
        );
        return links.length === 1 ? (
          <NavLink
            key={label}
            to={"/" + links[0][0]}
            onClick={close}
            className={style}
          >
            {title}
          </NavLink>
        ) : (
          <details key={label} open={active} className="group">
            <summary className={style}>
              {title}
              <ChevronDown
                size={16}
                className="ml-auto group-open:rotate-180"
              />
            </summary>
            <div className="ml-5 border-l border-slate-700 pl-2">
              {links.map(([path, text]) => (
                <NavLink
                  key={path}
                  to={"/" + path}
                  onClick={close}
                  className={sideLink}
                >
                  {tr(text)}
                </NavLink>
              ))}
            </div>
          </details>
        );
      })}
    </>
  );
}
const sideLink = ({ isActive }: { isActive: boolean }) =>
  `flex items-center gap-2 rounded-lg px-3 min-h-11 py-2.5 text-sm font-medium transition ${
    isActive ? "text-brand-500" : "text-slate-300 hover:bg-slate-800"
  }`;

const bottomLink = ({ isActive }: { isActive: boolean }) =>
  `flex min-w-0 flex-1 flex-col items-center justify-center gap-0.5 break-words py-3 text-[10px] font-bold transition ${
    isActive ? "text-brand-500" : "text-slate-400"
  }`;

export function Layout() {
  const { t: tr } = useLanguage();

  const navigate = useNavigate();
  const location = useLocation();
  const section = ["/templates", "/exercises", "/live"].includes(
    location.pathname,
  )
    ? "/workouts"
    : location.pathname;
  const sheet = useRef<HTMLDialogElement>(null);
  const authed = isAuthenticated();
  const [moreOpen, setMoreOpen] = useState(false);

  useEffect(() => {
    window.scrollTo(0, 0);
    setMoreOpen(false);
  }, [location.pathname]);

  useEffect(() => {
    if (moreOpen) sheet.current?.showModal();
    document.body.style.overflow = moreOpen ? "hidden" : "";
    return () => {
      document.body.style.overflow = "";
    };
  }, [moreOpen]);

  async function handleLogout() {
    await logout();
    setMoreOpen(false);
    navigate("/login");
  }

  const isAuthPage =
    location.pathname === "/login" || location.pathname === "/register";

  return (
    <div className="min-h-screen min-h-[100dvh] flex bg-slate-950 text-slate-100">
      {/* ——— Desktop sidebar (laptop / computer) ——— */}
      {authed && (
        <aside className="sticky top-0 h-screen hidden lg:flex lg:w-60 xl:w-64 shrink-0 flex-col border-r border-slate-800 bg-slate-950">
          <div className="px-4 py-5">
            <Link
              to="/dashboard"
              className="text-xl font-semibold text-brand-500"
            >
              <Brand />
            </Link>
            <p className="mt-1 text-xs text-slate-500">
              {tr("Dein Training im Blick")}
            </p>
          </div>
          <nav className="flex-1 overflow-y-auto px-2 space-y-0.5">
            <Sections />
          </nav>
          <div className="border-t border-slate-800 p-3">
            <LanguageButton />
            <a
              href={RELEASES_URL}
              target="_blank"
              rel="noopener noreferrer"
              className="mb-2 block w-full rounded-lg px-3 py-2 text-left text-sm text-brand-500 hover:bg-slate-800"
            >
              {tr("Projektversionen")}
            </a>
            <button
              type="button"
              onClick={handleLogout}
              className="w-full rounded-lg px-3 py-2.5 text-left text-sm text-slate-400 hover:bg-slate-800 hover:text-white"
            >
              {tr("Abmelden")}
            </button>
          </div>
        </aside>
      )}

      <div className="flex min-w-0 flex-1 flex-col">
        {/* Top bar — mobile / tablet always; desktop only when guest */}
        <header
          className={`sticky top-0 z-30 border-b border-slate-800 bg-slate-950 backdrop-blur safe-top ${
            authed ? "lg:hidden" : ""
          }`}
        >
          <div className="mx-auto flex max-w-5xl items-center flex-wrap justify-between gap-1 px-3 py-2">
            <Link
              to={authed ? "/dashboard" : "/"}
              className="text-lg font-semibold text-brand-500"
            >
              <Brand />
            </Link>
            <LanguageButton />
            {!authed && (
              <nav className="flex flex-wrap justify-end max-sm:w-full">
                <NavLink to="/login" className={sideLink}>
                  {tr("Anmelden")}
                </NavLink>
                <NavLink to="/register" className={sideLink}>
                  {tr("Registrieren")}
                </NavLink>
              </nav>
            )}
            {authed && (
              <div className="flex items-center">
                <Link
                  to="/notifications"
                  className="p-3"
                  aria-label={tr("Hinweise")}
                >
                  <Bell size={20} />
                </Link>
                <Link
                  className="p-3"
                  to="/preferences"
                  aria-label={tr("Profil und Einstellungen")}
                >
                  <CircleUserRound size={20} />
                </Link>
              </div>
            )}
          </div>
        </header>

        <main
          className={`mx-auto w-full max-w-5xl flex-1 px-4 pt-5 sm:px-7 sm:pt-8 ${
            authed && !isAuthPage ? "pb-28 lg:pb-8" : "pb-8"
          }`}
        >
          <Outlet />
        </main>

        {/* ——— Mobile bottom navigation ——— */}
        {authed && (
          <nav
            className="fixed inset-x-0 bottom-0 z-30 flex border-t border-slate-800 bg-slate-900/95 backdrop-blur safe-bottom lg:hidden"
            aria-label={tr("Hauptnavigation")}
          >
            {primaryNav.map((item) => (
              <NavLink
                key={item.to}
                to={item.to}
                className={bottomLink({ isActive: section === item.to })}
              >
                <item.icon size={21} />
                {tr(item.short)}
              </NavLink>
            ))}
            <button
              type="button"
              className={`flex min-w-0 flex-1 flex-col items-center justify-center gap-0.5 break-words py-3 text-[10px] font-bold ${
                moreOpen || !primaryNav.some((item) => item.to === section)
                  ? "text-brand-500"
                  : "text-slate-400"
              }`}
              aria-expanded={moreOpen}
              onClick={() => setMoreOpen(true)}
            >
              <Menu size={21} />
              {tr("Mehr")}
            </button>
          </nav>
        )}

        {/* Mobile “More” sheet */}
        {moreOpen && authed && (
          <dialog
            ref={sheet}
            onCancel={() => setMoreOpen(false)}
            aria-label={tr("Alle Bereiche")}
            className="fixed inset-x-0 bottom-0 top-auto mx-auto mb-0 max-h-[85dvh] w-full max-w-lg rounded-t-3xl border border-slate-700 bg-slate-900 p-4 text-slate-100 backdrop:bg-black/70"
          >
            <div className="mb-3 flex items-center justify-between">
              <p className="text-sm font-medium text-slate-200">
                {tr("Alle Bereiche")}
              </p>
              <button
                type="button"
                className="rounded-lg px-2 py-1 text-sm text-slate-400"
                onClick={() => setMoreOpen(false)}
              >
                {tr("Schließen")}
              </button>
            </div>
            <nav className="space-y-0.5">
              <Sections close={() => setMoreOpen(false)} />
              <button
                type="button"
                onClick={handleLogout}
                className="mt-2 w-full rounded-lg px-3 py-2.5 text-left text-sm text-red-400 hover:bg-slate-800"
              >
                {tr("Abmelden")}
              </button>
            </nav>
          </dialog>
        )}

        <footer className="hidden border-t border-slate-800 py-3 text-center text-xs text-slate-500 lg:block">
          FitTrack
        </footer>
      </div>
    </div>
  );
}
