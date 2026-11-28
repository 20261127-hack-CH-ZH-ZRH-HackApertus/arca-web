"use client";

import dynamic from "next/dynamic";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useCallback, useEffect, useState } from "react";
import { Brand } from "@/features/preferences/Brand";
import {
  PreferenceControls,
  usePreferences,
} from "@/features/preferences/Preferences";
import { enterDemoSession } from "@/lib/demo-session";
import { type Section, sections } from "./sections";

const Evidence = dynamic(() => import("@/features/evidence/Evidence"));
const Review = dynamic(() => import("@/features/review/Review"));
const Chat = dynamic(() => import("@arca/ui-chat").then((m) => m.ArcaChat), {
  ssr: false,
});

const paths: Record<Section, string> = {
  dataset:
    "M3 6c0-5 18-5 18 0s-18 5-18 0Zm0 0v12c0 5 18 5 18 0V6M3 12c0 5 18 5 18 0",
  review: "M3 4h18v16H3zM5 17l5-6 4 4 2-2 3 4M15 9h.01",
  training: "M2 13h5l3-8 4 14 3-7h5",
  benchmark: "M4 20h17M7 16v-5m5 5V4m5 12V8",
  architecture: "M9 3h6v5H9zM2 16h7v5H2zM15 16h7v5h-7zM12 8v4M5.5 16v-4h13v4",
  findings: "M4 20V6m0 14h17M7 14l4-4 3 3 6-7m-4 0h4v4",
  chat: "M3 4h18v13H9l-5 4v-4H3zM7 10h.2m4.8 0h.2m4.8 0h.2",
};
function Glyph({ section }: { section: Section }) {
  return (
    <svg
      aria-hidden="true"
      width="19"
      height="19"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.6"
      strokeLinecap="round"
      strokeLinejoin="round"
    >
      <path d={paths[section]} />
    </svg>
  );
}

function useEvents(enabled: boolean, onExpired: () => void) {
  const [revision, setRevision] = useState(0);
  const [connected, setConnected] = useState(false);
  useEffect(() => {
    if (!enabled) return;
    let active = true;
    let timer: ReturnType<typeof setTimeout> | undefined;
    let socket: WebSocket | undefined;
    let attempts = 0;
    let previousConnection = false;
    function open() {
      const url = new URL("/api/events", location.origin);
      url.protocol = url.protocol === "https:" ? "wss:" : "ws:";
      socket = new WebSocket(url);
      socket.onmessage = (event) => {
        if (!active) return;
        try {
          const data = JSON.parse(String(event.data));
          if (data.type === "ready") {
            setConnected(true);
            attempts = 0;
            if (previousConnection) setRevision((n) => n + 1);
            previousConnection = true;
          } else if (data.type === "session.revoked") {
            setConnected(false);
            onExpired();
          } else if (
            [
              "review.created",
              "review.updated",
              "resync",
              "evidence.updated",
              "training.updated",
            ].includes(data.type)
          ) {
            setRevision((n) => n + 1);
          }
        } catch {
          /* Unknown events never change catalogue data. */
        }
      };
      socket.onclose = async () => {
        if (!active) return;
        setConnected(false);
        try {
          const status = await fetch("/api/session", { cache: "no-store" });
          if (active && status.status === 401) {
            onExpired();
            return;
          }
        } catch {
          /* Back off while disconnected. */
        }
        if (active)
          timer = setTimeout(open, Math.min(30000, 1000 * 2 ** attempts++));
      };
    }
    open();
    return () => {
      active = false;
      clearTimeout(timer);
      socket?.close();
    };
  }, [enabled, onExpired]);
  return { revision, connected };
}

export function Workspace({ section }: { section: Section }) {
  const { locale, t } = usePreferences();
  const [session, setSession] = useState<
    "loading" | "active" | "expired" | "error"
  >("loading");
  const [signingOut, setSigningOut] = useState(false);

  const router = useRouter();
  const expire = useCallback(() => setSession("expired"), []);
  const { revision, connected } = useEvents(session === "active", expire);
  const checkSession = useCallback((controller: AbortController) => {
    fetch("/api/session", { cache: "no-store", signal: controller.signal })
      .then(async (r) => {
        if (r.status === 401 || r.status === 403) {
          setSession("expired");
          return;
        }
        if (!r.ok || (await r.json()).role !== "demo")
          throw new Error("Session unavailable");
        setSession("active");
      })
      .catch(() => {
        if (!controller.signal.aborted) setSession("error");
      });
  }, []);
  useEffect(() => {
    const controller = new AbortController();
    checkSession(controller);
    return () => controller.abort();
  }, [checkSession]);
  async function enter() {
    setSession("loading");
    try {
      await enterDemoSession();
      setSession("active");
    } catch {
      setSession("error");
    }
  }
  async function logout() {
    setSigningOut(true);
    try {
      const response = await fetch("/api/session", { method: "DELETE" });
      if (!response.ok && response.status !== 401)
        throw new Error("Logout unavailable");
      expire();
      router.replace("/");
    } catch {
      setSession("error");
    } finally {
      setSigningOut(false);
    }
  }
  return (
    <div className="workspace-shell">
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
      {session !== "active" ? (
        <main id="main" className="session-gate">
          <output>
            {session === "loading"
              ? t.session
              : session === "error"
                ? t.problem
                : t.signIn}
          </output>
          {session !== "loading" && <Link href="/">{t.home}</Link>}
          {session === "expired" && (
            <button type="button" onClick={enter}>
              {t.demo}
            </button>
          )}
          {session === "error" && (
            <button
              type="button"
              onClick={() => {
                setSession("loading");
                checkSession(new AbortController());
              }}
            >
              {t.retry}
            </button>
          )}
        </main>
      ) : (
        <div className="workspace-frame">
          <aside className="sidebar">
            <nav aria-label={t.nav}>
              {sections.map((item) => (
                <Link
                  key={item}
                  href={`/workspace/${item}`}
                  title={t[item]}
                  aria-current={section === item ? "page" : undefined}
                >
                  <Glyph section={item} />
                  <span>{t[item]}</span>
                </Link>
              ))}
            </nav>
            <button
              className="signout"
              type="button"
              disabled={signingOut}
              onClick={logout}
            >
              {t.signout}
              <span aria-hidden="true">↗</span>
            </button>
          </aside>
          <main id="main" className="workspace-content">
            <div className="workspace-topline">
              <span>
                {t.workspace} <span aria-hidden="true">/</span> Oblique
              </span>
              <span
                className="connection"
                data-connected={connected}
                title={t.network}
              >
                <i />
                {connected ? t.live : t.reconnecting}
              </span>
            </div>
            {(section === "review" || section === "chat") && (
              <h1 className="workspace-title">{t[section]}</h1>
            )}
            {section === "review" ? (
              <Review locale={locale} revision={revision} />
            ) : section === "chat" ? (
              <Chat locale={locale} />
            ) : (
              <Evidence section={section} locale={locale} revision={revision} />
            )}
          </main>
        </div>
      )}
    </div>
  );
}
