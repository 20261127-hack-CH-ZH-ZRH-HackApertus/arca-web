"use client";

import { WorkflowCanvas } from "@arca/workflow-canvas";
import { useEffect, useState } from "react";
import { copy, type Locale } from "./copy";
import DatasetView from "./DatasetView";
import styles from "./Evidence.module.css";
import LiveTraining from "./LiveTraining";
import { Panel } from "./Presentation";
import { FindingsView, TrainingView } from "./RunViews";
import { type Reports, readEvidence, type Section } from "./reports";
import SelectionView from "./SelectionView";
import StudyView from "./StudyView";

interface Props {
  section: Section;
  locale: Locale;
  revision: number;
}

const descriptions = {
  dataset: "datasetIntro",
  training: "trainingIntro",
  benchmark: "benchmarkIntro",
  architecture: "architectureIntro",
  findings: "findingsIntro",
} as const;

export default function Evidence({ section, locale, revision }: Props) {
  const t = copy[locale];
  const [reports, setReports] = useState<Reports | null>(null);
  const [failed, setFailed] = useState(false);
  const [attempt, setAttempt] = useState(0);
  // biome-ignore lint/correctness/useExhaustiveDependencies: Retry clicks and server revisions invalidate the evidence snapshot.
  useEffect(() => {
    const controller = new AbortController();
    async function load() {
      try {
        const response = await fetch("/api/evidence", {
          signal: controller.signal,
          credentials: "same-origin",
          cache: "no-store",
          headers: { Accept: "application/json" },
        });
        if (!response.ok) throw new Error("Evidence request failed");
        const parsed = readEvidence(await response.json());
        if (!controller.signal.aborted) {
          setReports(parsed);
          setFailed(false);
        }
      } catch {
        if (!controller.signal.aborted) {
          setReports(null);
          setFailed(true);
        }
      }
    }
    void load();
    return () => controller.abort();
  }, [revision, attempt]);

  return (
    <section
      className={styles.view}
      data-testid={`evidence-${section}`}
      aria-labelledby="evidence-title"
    >
      <header>
        <h1 id="evidence-title">{t[section]}</h1>
        <p className={styles.intro}>{t[descriptions[section]]}</p>
      </header>
      {section === "architecture" && (
        <WorkflowCanvas locale={locale} counts={reports?.dataset} />
      )}
      {section === "training" && (
        <LiveTraining locale={locale} revision={revision} />
      )}
      {failed ? (
        <div
          className={styles.message}
          role="alert"
          data-testid="evidence-error"
        >
          <p>{t.error}</p>
          <button
            type="button"
            onClick={() => {
              setFailed(false);
              setAttempt((n) => n + 1);
            }}
          >
            {t.retry}
          </button>
        </div>
      ) : reports === null ? (
        <output className={styles.subtle} data-testid="evidence-loading">
          {t.loading}
        </output>
      ) : (
        <>
          {reports.selection &&
            (section === "training" ||
              section === "benchmark" ||
              section === "findings") && (
              <SelectionView selection={reports.selection} locale={locale} />
            )}
          {section === "dataset" &&
            (reports.dataset ? (
              <DatasetView dataset={reports.dataset} locale={locale} />
            ) : (
              <p data-testid="dataset-unavailable" className={styles.subtle}>
                {t.emptyDataset}
              </p>
            ))}
          {section === "training" &&
            (reports.training ? (
              <>
                {reports.studies
                  .filter((study) => study.kind === "native")
                  .map((study) => (
                    <StudyView key={study.kind} study={study} locale={locale} />
                  ))}
                <TrainingView training={reports.training} locale={locale} />
              </>
            ) : (
              !reports.selection && (
                <p data-testid="training-unavailable" className={styles.subtle}>
                  {t.emptyTraining}
                </p>
              )
            ))}
          {section === "benchmark" &&
            (reports.studies.length > 0
              ? reports.studies.map((study) => (
                  <StudyView key={study.kind} study={study} locale={locale} />
                ))
              : !reports.selection && (
                  <p
                    data-testid="benchmark-unavailable"
                    className={styles.subtle}
                  >
                    {t.emptyBenchmark}
                  </p>
                ))}
          {section === "findings" && (
            <FindingsView reports={reports} locale={locale} />
          )}
          {section === "architecture" && (
            <Panel title={t.statusTitle} description={t.attachmentsInfo}>
              <dl className={styles.details}>
                <div>
                  <dt>{t.datasetReport}</dt>
                  <dd>{reports.dataset ? t.available : t.pending}</dd>
                </div>
                <div>
                  <dt>{t.benchmarkReport}</dt>
                  <dd>
                    {reports.studies.some((study) => study.kind === "visual")
                      ? t.available
                      : t.pending}
                  </dd>
                </div>
                <div>
                  <dt>{t.trainingReport}</dt>
                  <dd>{reports.training ? t.available : t.pending}</dd>
                </div>
              </dl>
            </Panel>
          )}
        </>
      )}
    </section>
  );
}
