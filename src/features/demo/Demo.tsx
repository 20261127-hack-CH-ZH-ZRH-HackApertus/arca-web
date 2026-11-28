"use client";

import { useRef, useState } from "react";
import { Brand } from "@/features/preferences/Brand";
import {
  PreferenceControls,
  usePreferences,
} from "@/features/preferences/Preferences";
import { demoCopy } from "./copy";
import styles from "./demo.module.css";
import type { DemoMedia } from "./media";

export function Demo({ media }: { media: DemoMedia | null }) {
  const { locale, t } = usePreferences();
  const copy = demoCopy[locale];
  const [failed, setFailed] = useState(false);
  const player = useRef<HTMLVideoElement>(null);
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
        {media ? (
          <figure>
            {/* biome-ignore lint/a11y/useMediaCaption: validated English and Spanish WebVTT tracks are rendered from media.captions. */}
            <video
              aria-label={copy.caption}
              aria-describedby="demo-caption"
              ref={player}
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
                  label={track.lang === "en" ? "English" : "Español"}
                  src={track.src}
                  default={track.lang === locale}
                />
              ))}
            </video>
            {failed ? (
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
            ) : null}
            <figcaption id="demo-caption">
              <span>{copy.caption}</span>
              <a href={media.src} rel="noreferrer">
                {copy.open}
              </a>
            </figcaption>
          </figure>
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
            <p>{copy.pending}</p>
          </section>
        )}
        <nav className={styles.nav}>
          <a href={`/deck/202611281120?lang=${locale}`}>
            {t.deck} <span aria-hidden="true">↗</span>
          </a>
          <a href={`/?lang=${locale}`}>{t.home}</a>
        </nav>
      </main>
    </div>
  );
}
