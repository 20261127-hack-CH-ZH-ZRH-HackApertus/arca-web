"use client";

import { Button } from "arca-web-ui-components";
import Image from "next/image";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { Brand } from "@/features/preferences/Brand";
import {
  PreferenceControls,
  usePreferences,
} from "@/features/preferences/Preferences";

export function Landing() {
  const { t, locale } = usePreferences();
  const [status, setStatus] = useState<"idle" | "loading" | "error">("idle");
  const router = useRouter();
  async function enter() {
    if (status === "loading") return;
    setStatus("loading");
    try {
      const existing = await fetch("/api/session", { cache: "no-store" });
      if (!existing.ok) {
        const session = await fetch("/api/session/demo", {
          method: "POST",
          cache: "no-store",
        });
        if (!session.ok) throw new Error("Session unavailable");
      }
      router.push("/workspace/dataset");
    } catch {
      setStatus("error");
    }
  }
  return (
    <div className="landing-shell">
      <a className="skip" href="#main">
        {t.skip}
      </a>
      <header className="masthead">
        <div className="identity">
          <Brand />
          <span className="identity-label">Oblique</span>
        </div>
        <div className="header-actions">
          <Link
            className="deck-link"
            href={`/deck/202611281120?lang=${locale}`}
          >
            {t.deck}
            <span aria-hidden="true">↗</span>
          </Link>
          <PreferenceControls />
        </div>
      </header>
      <main id="main" className="landing-main">
        <div className="intro">
          <p className="eyebrow">
            <i aria-hidden="true" />
            {t.studio}
          </p>
          <h1>{t.title}</h1>
          <p className="lead">{t.lead}</p>
          <div className="actions">
            <Button
              className="demo"
              onClick={enter}
              disabled={status === "loading"}
            >
              {status === "loading" ? t.entering : t.demo}
              <span aria-hidden="true">↗</span>
            </Button>
          </div>
          {status === "error" && (
            <p className="error" role="alert">
              {t.problem}
            </p>
          )}
          <p className="edition">
            {t.edition} <span aria-hidden="true">·</span>{" "}
            <a href={`/demo?lang=${locale}`}>{t.film} ↗</a>
          </p>
        </div>
        <section className="specimen" aria-label={t.gallery}>
          <div className="image-top">
            <span className="viewfinder" aria-hidden="true">
              ⌖
            </span>
            <span>{t.sample}</span>
          </div>
          <Image
            className="camera"
            src="/catalogue/sample.webp"
            alt={t.product}
            width={1280}
            height={863}
            priority
            unoptimized
          />
          <div className="camera-caption">
            <div>
              <small>Fujifilm</small>
              <h2>X-E4</h2>
            </div>
            <a href="/catalogue/attribution.txt">{t.photo} ↗</a>
          </div>
        </section>
        <section className="dimensions">
          <div className="dimensions-label">
            <span className="metric">06</span>
            <span>{t.dimensions}</span>
          </div>
          <ul>
            {t.fields.map((field) => (
              <li key={field}>{field}</li>
            ))}
          </ul>
        </section>
      </main>
      <footer className="landing-footer">
        <span>ARCA</span>
        <span>{t.project}</span>
      </footer>
    </div>
  );
}
