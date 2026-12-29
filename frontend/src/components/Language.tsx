import {
  createContext,
  useContext,
  useState,
  useEffect,
  type ReactNode,
} from "react";
import { Globe } from "lucide-react";
import {
  languages,
  codes,
  languageKey,
  validLanguage,
  translator,
  type Language,
} from "../api/languages";
const LanguageContext = createContext<{
  lang: Language;
  change: (lang: Language) => void;
}>({ lang: "de", change: () => {} });
export function LanguageProvider({ children }: { children: ReactNode }) {
  const [lang, change] = useState<Language>(() => {
    try {
      return validLanguage(localStorage.getItem(languageKey));
    } catch {
      return "de";
    }
  });
  useEffect(() => {
    document.documentElement.lang = lang;
    try {
      localStorage.setItem(languageKey, lang);
    } catch {
      /* Storage blocked */
    }
  }, [lang]);
  return (
    <LanguageContext.Provider value={{ lang, change }}>
      {children}
    </LanguageContext.Provider>
  );
}
export function useLanguage() {
  const { lang, change } = useContext(LanguageContext);
  return { lang, change, t: translator(lang) };
}
export function LanguageButton() {
  const { lang, change, t } = useLanguage();
  return (
    <label className="relative inline-flex shrink-0 items-center justify-center gap-1 min-h-11 rounded-xl border border-slate-700 px-2 text-sm text-brand-500 focus-within:ring-2">
      <Globe size={16} />
      {lang.toUpperCase()}
      <select
        aria-label={t("Sprache")}
        style={{
          position: "absolute",
          inset: 0,
          width: "100%",
          height: "100%",
          opacity: 0,
          cursor: "pointer",
        }}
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
  );
}
