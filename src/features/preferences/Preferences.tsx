"use client";

import {
  createContext,
  type ReactNode,
  useContext,
  useEffect,
  useState,
} from "react";
import { copy, isLocale, type Locale, languages, type Theme } from "./copy";

type Preferences = {
  locale: Locale;
  theme: Theme;
  setLocale: (locale: Locale) => void;
  setTheme: (theme: Theme) => void;
};
const Context = createContext<Preferences | null>(null);

function remember(key: string, value: string) {
  try {
    localStorage.setItem(key, value);
  } catch {}
  // biome-ignore lint/suspicious/noDocumentCookie: next SSR reads only these two non-sensitive preferences.
  document.cookie = `${key}=${value}; Path=/; Max-Age=31536000; SameSite=Lax${location.protocol === "https:" ? "; Secure" : ""}`;
}

export function PreferencesProvider({
  initialLocale,
  initialTheme,
  children,
}: {
  initialLocale: Locale;
  initialTheme: Theme;
  children: ReactNode;
}) {
  const [locale, changeLocale] = useState(initialLocale);
  const [theme, changeTheme] = useState(initialTheme);
  function setLocale(next: Locale) {
    changeLocale(next);
    document.documentElement.lang = next;
    remember("arca-language", next);
    const url = new URL(location.href);
    if (url.searchParams.has("lang")) {
      url.searchParams.set("lang", next);
      history.replaceState(history.state, "", url);
    }
  }
  function setTheme(next: Theme) {
    changeTheme(next);
    document.documentElement.dataset.theme = next;
    remember("arca-theme", next);
  }
  useEffect(() => {
    function restore() {
      const query = new URLSearchParams(location.search).get("lang");
      let storedLocale: string | null = null;
      let storedTheme: string | null = null;
      try {
        storedLocale = localStorage.getItem("arca-language");
        storedTheme = localStorage.getItem("arca-theme");
      } catch {}
      const next = isLocale(query)
        ? query
        : isLocale(storedLocale)
          ? storedLocale
          : initialLocale;
      changeLocale(next);
      document.documentElement.lang = next;
      if (isLocale(query)) remember("arca-language", next);
      if (storedTheme === "dark" || storedTheme === "light") {
        changeTheme(storedTheme);
        document.documentElement.dataset.theme = storedTheme;
      }
    }
    restore();
    window.addEventListener("storage", restore);
    window.addEventListener("popstate", restore);
    return () => {
      window.removeEventListener("storage", restore);
      window.removeEventListener("popstate", restore);
    };
  }, [initialLocale]);
  return (
    <Context.Provider value={{ locale, theme, setLocale, setTheme }}>
      {children}
    </Context.Provider>
  );
}

export function usePreferences() {
  const prefs = useContext(Context);
  if (!prefs) throw new Error("PreferencesProvider is required.");
  return { ...prefs, t: copy[prefs.locale] };
}

export function PreferenceControls() {
  const { locale, theme, setLocale, setTheme, t } = usePreferences();
  return (
    <fieldset className="preferences" aria-label={t.preferences}>
      <label className="language-control" title={t.language}>
        <span aria-hidden="true">{locale.toUpperCase()} ⌄</span>
        <select
          aria-label={t.language}
          value={locale}
          onChange={(e) => {
            if (isLocale(e.target.value)) setLocale(e.target.value);
          }}
        >
          {Object.entries(languages).map(([key, name]) => (
            <option key={key} value={key}>
              {name}
            </option>
          ))}
        </select>
      </label>
      <button
        type="button"
        className="icon-control"
        aria-label={t.theme}
        title={t.theme}
        onClick={() => setTheme(theme === "dark" ? "light" : "dark")}
      >
        <svg
          aria-hidden="true"
          width="19"
          height="19"
          viewBox="0 0 24 24"
          fill="none"
          stroke="currentColor"
          strokeWidth="1.6"
        >
          {theme === "dark" ? (
            <>
              <circle cx="12" cy="12" r="4" />
              <path d="M12 2v3m0 14v3M2 12h3m14 0h3M4.9 4.9 7 7m10 10 2.1 2.1M4.9 19.1 7 17M17 7l2.1-2.1" />
            </>
          ) : (
            <path d="M19.5 16.5A9 9 0 0 1 7.5 4.5 9 9 0 1 0 19.5 16.5Z" />
          )}
        </svg>
      </button>
    </fieldset>
  );
}
