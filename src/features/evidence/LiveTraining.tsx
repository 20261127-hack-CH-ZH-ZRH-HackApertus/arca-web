"use client";

import { useEffect, useState } from "react";
import { copy, type Locale } from "./copy";
import styles from "./Evidence.module.css";
import { Metrics, Panel } from "./Presentation";

const phaseLabels = {
  idle: "idle",
  training: "runningTraining",
  evaluating: "evaluating",
  completed: "completed",
  failed: "failed",
} as const;

type Run = {
  phase: keyof typeof phaseLabels;
  step: number;
  total_steps: number;
  elapsed_seconds: number;
};

function readRun(payload: unknown): Run | null {
  if (
    typeof payload !== "object" ||
    payload === null ||
    !("training" in payload)
  ) {
    throw new Error("Missing training status");
  }
  if (payload.training === null) return null;
  if (typeof payload.training !== "object")
    throw new Error("Invalid training status");
  const { phase, step, total_steps, elapsed_seconds } =
    payload.training as Partial<Run>;
  if (
    typeof phase !== "string" ||
    !Object.hasOwn(phaseLabels, phase) ||
    typeof step !== "number" ||
    !Number.isSafeInteger(step) ||
    step < 0 ||
    typeof total_steps !== "number" ||
    !Number.isSafeInteger(total_steps) ||
    total_steps < 0 ||
    typeof elapsed_seconds !== "number" ||
    !Number.isFinite(elapsed_seconds) ||
    elapsed_seconds < 0
  )
    throw new Error("Invalid training status");
  return { phase, step, total_steps, elapsed_seconds };
}

export default function LiveTraining({
  locale,
  revision,
}: {
  locale: Locale;
  revision: number;
}) {
  const t = copy[locale];
  const [run, setRun] = useState<Run | null | "loading" | "error">("loading");
  const [attempt, setAttempt] = useState(0);

  // biome-ignore lint/correctness/useExhaustiveDependencies: A status event or retry invalidates the current snapshot.
  useEffect(() => {
    const controller = new AbortController();
    async function load() {
      try {
        const response = await fetch("/api/training/status", {
          cache: "no-store",
          credentials: "same-origin",
          headers: { Accept: "application/json" },
          signal: controller.signal,
        });
        if (!response.ok) throw new Error("Status request failed");
        const value = readRun(await response.json());
        if (!controller.signal.aborted) setRun(value);
      } catch {
        if (!controller.signal.aborted) setRun("error");
      }
    }
    void load();
    return () => controller.abort();
  }, [revision, attempt]);

  return (
    <Panel title={t.liveRun}>
      {run === "loading" && (
        <output className={styles.subtle}>{t.loading}</output>
      )}
      {run === "error" && (
        <div className={styles.message} role="alert">
          <p>{t.statusError}</p>
          <button
            type="button"
            onClick={() => {
              setRun("loading");
              setAttempt((n) => n + 1);
            }}
          >
            {t.retry}
          </button>
        </div>
      )}
      {run === null && (
        <p className={styles.subtle} data-testid="training-no-live-run">
          {t.noLiveRun}
        </p>
      )}
      {typeof run === "object" && run !== null && (
        <div
          className={styles.stack}
          data-testid="training-live-run"
          aria-live="polite"
        >
          <Metrics
            locale={locale}
            items={[
              { label: t.status, value: t[phaseLabels[run.phase]] },
              { label: t.runStep, value: run.step },
              { label: t.totalSteps, value: run.total_steps },
              {
                label: t.elapsed,
                value: new Intl.NumberFormat(locale, {
                  style: "unit",
                  unit: "second",
                  maximumFractionDigits: 1,
                }).format(run.elapsed_seconds),
              },
            ]}
          />
          {run.total_steps > 0 && run.step <= run.total_steps && (
            <progress
              className={styles.bar}
              aria-label={t.runStep}
              value={run.step}
              max={run.total_steps}
            />
          )}
        </div>
      )}
    </Panel>
  );
}
