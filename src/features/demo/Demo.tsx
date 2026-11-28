"use client";

import { useEffect, useRef, useState } from "react";
import { Brand } from "@/features/preferences/Brand";
import {
  PreferenceControls,
  usePreferences,
} from "@/features/preferences/Preferences";
import { demoCopy } from "./copy";
import styles from "./demo.module.css";
import {
  type DemoLanguage,
  type DemoMedia,
  type DemoRelease,
  selectDemoAudio,
} from "./media";

const editions = ["en", "es"] as const;
const names = { en: "English", es: "Español" };
type Copy = (typeof demoCopy)[keyof typeof demoCopy];

function Film({
  media,
  audio,
  copy,
}: {
  media: DemoMedia;
  audio: DemoLanguage;
  copy: Copy;
}) {
  const [failed, setFailed] = useState(false);
  const player = useRef<HTMLVideoElement>(null);
  return (
    <figure>
      {/* biome-ignore lint/a11y/useMediaCaption: the release supplies validated caption tracks for this exact film. */}
      <video
        ref={player}
        aria-label={copy.editions[audio]}
        aria-describedby="demo-caption"
        controls
        playsInline
        preload="metadata"
        crossOrigin="anonymous"
        src={media.src}
        onError={() => setFailed(true)}
        onLoadedMetadata={() => setFailed(false)}
      >
        {media.captions.map((track) => (
          <track
            key={track.lang}
            kind="captions"
            srcLang={track.lang}
            label={names[track.lang]}
            src={track.src}
            default={track.lang === audio}
          />
        ))}
      </video>
      {failed && (
        <div className={styles.error}>
          <output>{copy.error}</output>
          <button
            type="button"
            onClick={() => {
              setFailed(false);
              player.current?.load();
            }}
          >
            {copy.retry}
          </button>
        </div>
      )}
      <figcaption id="demo-caption">{copy.editions[audio]}</figcaption>
    </figure>
  );
}

export function Demo({
  media,
  initialAudio,
}: {
  media: DemoRelease;
  initialAudio: DemoLanguage;
}) {
  const { locale, t } = usePreferences();
  const copy = demoCopy[locale];
  const [audio, setAudio] = useState(initialAudio);

  useEffect(() => {
    function restore() {
      const url = new URL(window.location.href);
      let stored: string | null = null;
      try {
        stored = window.localStorage.getItem("arca-language");
      } catch {}
      const audioParams = url.searchParams.getAll("audio");
      const localeParams = url.searchParams.getAll("lang");
      const selected = selectDemoAudio(
        audioParams.length === 1 ? audioParams[0] : undefined,
        localeParams.length === 1 ? localeParams[0] : undefined,
        stored ?? initialAudio,
      );
      // Pin the initial edition to this history entry so subsequent interface changes keep the same film.
      if (audioParams.length !== 1 || audioParams[0] !== selected) {
        url.searchParams.set("audio", selected);
        window.history.replaceState(window.history.state, "", url);
      }
      setAudio(selected);
    }
    restore();
    window.addEventListener("popstate", restore);
    return () => window.removeEventListener("popstate", restore);
  }, [initialAudio]);

  function selectAudio(next: DemoLanguage) {
    if (next === audio) return;
    const url = new URL(window.location.href);
    url.searchParams.set("audio", next);
    window.history.pushState(window.history.state, "", url);
    setAudio(next);
  }

  const selected = media[audio];
  return (
    <div className="landing-shell">
      <a className="skip" href="#demo">
        {t.skip}
      </a>
      <header className="masthead">
        <div className="identity">
          <Brand />
          <span className="identity-label">Galaxus</span>
        </div>
        <PreferenceControls />
      </header>
      <main id="demo" className={styles.main}>
        <h1>{copy.title}</h1>
        <p className={styles.intro}>{copy.subtitle}</p>
        <fieldset className={styles.edition}>
          <legend>{copy.audio}</legend>
          <div className={styles.choices}>
            {editions.map((lang) => (
              <label className={styles.choice} key={lang}>
                <input
                  type="radio"
                  name="demo-audio"
                  value={lang}
                  checked={lang === audio}
                  disabled={!media[lang]}
                  onChange={() => selectAudio(lang)}
                />
                <span lang={lang}>{names[lang]}</span>
                {!media[lang] && <small>{copy.unavailable}</small>}
              </label>
            ))}
          </div>
        </fieldset>
        {selected ? (
          <Film
            key={`${audio}:${selected.src}`}
            media={selected}
            audio={audio}
            copy={copy}
          />
        ) : (
          <section className={styles.pending} aria-label={t.film}>
            <svg
              aria-hidden="true"
              viewBox="0 0 44 44"
              width="44"
              height="44"
              fill="none"
              stroke="currentColor"
              strokeWidth="2"
            >
              <rect x="4" y="8" width="36" height="28" rx="5" />
              <path d="m18 16 10 6-10 6z" />
            </svg>
            <p>
              <strong>{copy.editions[audio]}</strong>
            </p>
            <output>{copy.pending}</output>
          </section>
        )}
        {editions.some((lang) => media[lang]) && (
          <nav className={styles.files} aria-label={copy.files}>
            <h2>{copy.files}</h2>
            <div className={styles.fileLinks}>
              {editions.map((lang) => {
                const file = media[lang];
                return (
                  file && (
                    <a
                      key={lang}
                      type="video/mp4"
                      hrefLang={lang}
                      href={file.src}
                    >
                      {copy.fileLabels[lang]} <span aria-hidden="true">↗</span>
                    </a>
                  )
                );
              })}
            </div>
          </nav>
        )}
        <nav className={styles.nav} aria-label={t.home}>
          <a href={`/deck/202611281120?lang=${locale}`}>
            {t.deck} <span aria-hidden="true">↗</span>
          </a>
          <a href={`/?lang=${locale}`}>{t.home}</a>
        </nav>
      </main>
    </div>
  );
}
