"use client";

import Link from "next/link";
import { useEffect, useSyncExternalStore } from "react";
import { type DeckLanguage, deckCopy } from "./copy";
import styles from "./deck.module.css";

const slides: readonly string[] = [
  "catalogue",
  "dimensions",
  "review",
  "benchmark",
  "augmentation",
  "pilot",
];
const languages: Record<DeckLanguage, string> = {
  en: "English",
  es: "Español",
  de: "Deutsch",
  fr: "Français",
};

function validLanguage(value: string | null): value is DeckLanguage {
  return value !== null && Object.hasOwn(languages, value);
}

function readLocation() {
  const url = new URL(window.location.href);
  let language = url.searchParams.get("lang");
  if (!validLanguage(language)) {
    try {
      language = window.localStorage.getItem("arca-language");
    } catch {
      language = null;
    }
  }
  if (!validLanguage(language)) {
    language = navigator.language.slice(0, 2);
  }
  const index = slides.indexOf(url.hash.slice(1));
  return `${validLanguage(language) ? language : "en"}/${Math.max(index, 0)}/${url.searchParams.get("print") === "1" ? "print" : "single"}`;
}

function subscribe(onUpdate: () => void) {
  window.addEventListener("hashchange", onUpdate);
  window.addEventListener("popstate", onUpdate);
  window.addEventListener("storage", onUpdate);
  return () => {
    window.removeEventListener("hashchange", onUpdate);
    window.removeEventListener("popstate", onUpdate);
    window.removeEventListener("storage", onUpdate);
  };
}

function switchLanguage(language: DeckLanguage) {
  const url = new URL(window.location.href);
  url.searchParams.set("lang", language);
  window.history.replaceState(window.history.state, "", url);
  try {
    window.localStorage.setItem("arca-language", language);
  } catch {
    // The URL retains the selection when browser storage is unavailable.
  }
  window.dispatchEvent(new PopStateEvent("popstate"));
}

function moveTo(index: number) {
  const slug = slides[index];
  if (slug) window.location.hash = slug;
}

function GalleryImage({ index }: { index: number }) {
  return (
    <span aria-hidden="true" className={styles.thumbnail} data-view={index}>
      <span className={styles.camera}>
        <i />
      </span>
      <span className={styles.carton} />
    </span>
  );
}

function Slide({
  index,
  language,
  active,
}: {
  index: number;
  language: DeckLanguage;
  active: boolean;
}) {
  const text = deckCopy[language];
  const current = text.slides[index];
  const scored =
    slides[index] === "benchmark" || slides[index] === "augmentation";
  return (
    <article
      aria-live={active ? "polite" : undefined}
      aria-atomic={active ? true : undefined}
      className={styles.frame}
      data-slide={slides[index]}
      data-active={active}
    >
      <div className={styles.printHeader}>
        <b>
          ARCA <span>×</span> Galaxus
        </b>
        <span>
          {current.nav} · {index + 1} / {slides.length}
        </span>
      </div>
      <div className={styles.story}>
        <p className={styles.event}>
          Hack Apertus <span aria-hidden="true">/</span> Zürich
        </p>
        <h1>{current.title}</h1>
        <p className={styles.lead}>{current.body}</p>
        {index === 0 && (
          <p className={styles.note}>
            {text.team} · <b>ARCA ( Oblique Model )</b>
          </p>
        )}
        {index === slides.length - 1 && (
          <Link className={styles.cta} href={`/?lang=${language}`}>
            {text.back} <span aria-hidden="true">↗</span>
          </Link>
        )}
      </div>
      <section
        className={styles.panel}
        aria-labelledby={`deck-panel-${slides[index]}`}
        data-panel={slides[index]}
      >
        <h2 id={`deck-panel-${slides[index]}`}>{current.panelTitle}</h2>
        <dl className={styles.rows}>
          {current.rows.map((row, i) => (
            <div className={styles.row} key={row.label}>
              <dt>
                {index === 0 && <GalleryImage index={i} />}
                <span>{row.label}</span>
              </dt>
              <dd>
                {scored ? (
                  <span className={styles.score}>
                    {new Intl.NumberFormat(language, {
                      minimumFractionDigits:
                        row.value.split(".")[1]?.length ?? 0,
                    }).format(Number(row.value))}
                  </span>
                ) : (
                  row.value
                )}
              </dd>
              {scored && (
                <meter
                  aria-label={row.label}
                  min={0}
                  max={1}
                  value={Number(row.value)}
                />
              )}
            </div>
          ))}
        </dl>
        <p className={styles.note}>
          {current.note}
          {slides[index] === "benchmark" && (
            <>
              {" "}
              <a href="https://www.kaggle.com/competitions/hackapertus-galaxus/leaderboard">
                {text.leaderboardLink} ↗
              </a>
            </>
          )}
          {scored && (
            <>
              {" "}
              <Link href={`/workspace/benchmark?lang=${language}`}>
                {text.benchmarkLink} ↗
              </Link>
            </>
          )}
        </p>
      </section>
    </article>
  );
}

export function Deck() {
  const state = useSyncExternalStore(
    subscribe,
    readLocation,
    () => "en/0/single",
  );
  const [locale, position, mode] = state.split("/");
  const language = locale as DeckLanguage;
  const index = Number(position);
  const text = deckCopy[language];
  const printView = mode === "print";

  useEffect(() => {
    document.documentElement.lang = language;
  }, [language]);

  useEffect(() => {
    if (printView) return;
    function onKey(event: KeyboardEvent) {
      if (event.altKey || event.ctrlKey || event.metaKey || event.shiftKey)
        return;
      if (
        event.target instanceof Element &&
        event.target.closest("input,textarea,select,[contenteditable=true]")
      )
        return;
      const target = {
        ArrowRight: index + 1,
        PageDown: index + 1,
        ArrowLeft: index - 1,
        PageUp: index - 1,
        Home: 0,
        End: slides.length - 1,
      }[event.key];
      if (typeof target !== "number" || target < 0 || target >= slides.length)
        return;
      event.preventDefault();
      moveTo(target);
    }
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [index, printView]);

  return (
    <main className={styles.deck} lang={language} data-print-view={printView}>
      <div className={styles.shell}>
        <header className={styles.top}>
          <Link
            className={styles.brand}
            href={`/?lang=${language}`}
            title={text.back}
          >
            <span aria-hidden="true" className={styles.mark} />
            <b>ARCA</b>
            <span className={styles.divider} aria-hidden="true">
              /
            </span>
            <span>Galaxus</span>
          </Link>
          <div className={styles.tools}>
            <button
              className={styles.printAction}
              onClick={() => window.print()}
              type="button"
            >
              {text.print}
            </button>
            <label className={styles.language}>
              <span className={styles.srOnly}>{text.language}</span>
              <select
                value={language}
                onChange={(e) => switchLanguage(e.target.value as DeckLanguage)}
              >
                {Object.entries(languages).map(([code, label]) => (
                  <option key={code} value={code} lang={code}>
                    {label}
                  </option>
                ))}
              </select>
            </label>
          </div>
        </header>

        <nav className={styles.tabs} aria-label={text.deck}>
          {text.slides.map((slide, i) => (
            <a
              href={`#${slides[i]}`}
              key={slides[i]}
              aria-current={index === i ? "step" : undefined}
            >
              {slide.nav}
            </a>
          ))}
        </nav>

        {text.slides.map((_, position) => (
          <Slide
            key={slides[position]}
            index={position}
            language={language}
            active={index === position}
          />
        ))}
        <footer className={styles.controls}>
          <Link className={styles.exit} href={`/?lang=${language}`}>
            ← {text.back}
          </Link>
          <div className={styles.pager}>
            <button
              aria-label={text.previous}
              title={text.previous}
              disabled={index === 0}
              onClick={() => moveTo(index - 1)}
              type="button"
            >
              ←
            </button>
            <output aria-label={text.slide}>
              {index + 1}
              <span aria-hidden="true"> / </span>
              {slides.length}
            </output>
            <button
              aria-label={text.next}
              title={text.next}
              disabled={index === slides.length - 1}
              onClick={() => moveTo(index + 1)}
              type="button"
            >
              →
            </button>
          </div>
        </footer>
      </div>
    </main>
  );
}
