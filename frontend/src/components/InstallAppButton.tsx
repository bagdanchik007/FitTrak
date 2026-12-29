import { useLanguage } from "./Language";
import { useEffect, useState } from "react";

/** Chromium beforeinstallprompt event (not in standard TS lib). */
interface BeforeInstallPromptEvent extends Event {
  prompt: () => Promise<void>;
  userChoice: Promise<{ outcome: "accepted" | "dismissed" }>;
}

type Props = {
  className?: string;
  /** GitHub release or zip URL for “download source / desktop package” */
  downloadUrl?: string;
};

const DEFAULT_DOWNLOAD =
  import.meta.env.VITE_APP_DOWNLOAD_URL ||
  "https://github.com/bagdanchik007/FitTrak/releases/latest";

export function InstallAppButton({
  className = "",
  downloadUrl = DEFAULT_DOWNLOAD,
}: Props) {
  const { t: tr } = useLanguage();

  const [deferred, setDeferred] = useState<BeforeInstallPromptEvent | null>(
    null,
  );
  const [installed, setInstalled] = useState(false);
  const [hint, setHint] = useState<string | null>(null);

  useEffect(() => {
    const isStandalone = window.matchMedia(
      "(display-mode: standalone)",
    ).matches;
    if (isStandalone) {
      setInstalled(true);
      return;
    }

    const onBip = (e: Event) => {
      e.preventDefault();
      setDeferred(e as BeforeInstallPromptEvent);
    };
    window.addEventListener("beforeinstallprompt", onBip);
    const onInstalled = () => {
      setInstalled(true);
      setDeferred(null);
    };
    window.addEventListener("appinstalled", onInstalled);
    return () => {
      window.removeEventListener("beforeinstallprompt", onBip);
      window.removeEventListener("appinstalled", onInstalled);
    };
  }, []);

  async function handleInstall() {
    if (deferred) {
      await deferred.prompt();
      const { outcome } = await deferred.userChoice;
      if (outcome === "accepted") {
        setHint("Anfrage angenommen. Bitte prüfe den Status im Browser.");
      }
      setDeferred(null);
      return;
    }
    // Browsers without beforeinstallprompt
    const ua = navigator.userAgent;
    if (/Android/i.test(ua)) {
      setHint(
        "Im Browser-Menü „App installieren“ oder „Zum Startbildschirm“ wählen.",
      );
    } else {
      setHint(
        "Im Browser-Menü nach „App installieren“ suchen, sofern verfügbar.",
      );
    }
  }

  if (installed) {
    return (
      <p className={`text-sm text-slate-400 ${className}`}>
        {tr("Web-App im eigenständigen Fenster")}
      </p>
    );
  }

  return (
    <div
      className={`flex flex-col gap-2 sm:flex-row sm:flex-wrap sm:items-center ${className}`}
    >
      <button
        type="button"
        onClick={handleInstall}
        className="rounded-lg bg-brand-600 px-4 py-2.5 text-sm font-semibold text-white hover:bg-brand-700 touch-target"
      >
        {deferred ? tr("Web-App installieren") : tr("Hinweise zur Web-App")}
      </button>
      <a
        href={downloadUrl}
        target="_blank"
        rel="noopener noreferrer"
        className="rounded-lg border border-slate-600 px-4 py-2.5 text-center text-sm text-slate-200 hover:bg-slate-800"
      >
        {tr("Projektversionen")}
      </a>
      {hint && <p className="w-full text-xs text-slate-400">{tr(hint)}</p>}
    </div>
  );
}
