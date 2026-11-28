import { copy, type Locale } from "./copy";
import styles from "./Evidence.module.css";
import { Metrics, Panel } from "./Presentation";
import type { Reports, Training } from "./reports";

export function TrainingView({
  training,
  locale,
}: {
  training: Training;
  locale: Locale;
}) {
  const t = copy[locale];
  const duration = new Intl.NumberFormat(locale, {
    style: "unit",
    unit: "second",
    maximumFractionDigits: 2,
  });
  const f1 = new Intl.NumberFormat(locale, {
    minimumFractionDigits: 3,
    maximumFractionDigits: 5,
  });
  return (
    <>
      <Panel title={t.configuration}>
        <dl className={styles.details}>
          <div>
            <dt>{t.model}</dt>
            <dd>{training.model}</dd>
          </div>
          {training.revision && (
            <div>
              <dt>{t.adapterDigest}</dt>
              <dd>{training.revision}</dd>
            </div>
          )}
          {training.baseRevision && (
            <div>
              <dt>{t.checkpoint}</dt>
              <dd>{training.baseRevision}</dd>
            </div>
          )}
          {training.device && (
            <div>
              <dt>{t.device}</dt>
              <dd>{training.device}</dd>
            </div>
          )}
          <div>
            <dt>{t.cohort}</dt>
            <dd>{t.scoredHoldout}</dd>
          </div>
        </dl>
      </Panel>
      <Panel title={t.trainingDetails}>
        <Metrics
          locale={locale}
          items={[
            { label: t.fitImages, value: training.fitImages },
            { label: t.holdoutImages, value: training.holdoutImages },
            { label: t.holdoutProducts, value: training.holdoutProducts },
            {
              label: t.meanMacroF1,
              value:
                training.mean === undefined
                  ? undefined
                  : f1.format(training.mean),
            },
            {
              label: t.fitTime,
              value:
                training.fitSeconds === undefined
                  ? undefined
                  : duration.format(training.fitSeconds),
            },
            {
              label: t.validateTime,
              value:
                training.evaluationSeconds === undefined
                  ? undefined
                  : duration.format(training.evaluationSeconds),
            },
          ]}
        />
        {training.dimensions.length > 0 && (
          <div className={styles.scroll}>
            <table className={styles.table}>
              <caption>{t.dimensionResults}</caption>
              <thead>
                <tr>
                  <th scope="col">{t.dimension}</th>
                  <th scope="col">Macro F1</th>
                </tr>
              </thead>
              <tbody>
                {training.dimensions.map((row) => (
                  <tr key={row.dimension}>
                    <th scope="row">{t[row.dimension]}</th>
                    <td>{f1.format(row.score)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </Panel>
    </>
  );
}

export function FindingsView({
  reports,
  locale,
}: {
  reports: Reports;
  locale: Locale;
}) {
  const t = copy[locale];
  const score = new Intl.NumberFormat(locale, {
    minimumFractionDigits: 3,
    maximumFractionDigits: 5,
  });
  const delta = new Intl.NumberFormat(locale, {
    signDisplay: "exceptZero",
    minimumFractionDigits: 3,
    maximumFractionDigits: 5,
  });
  const dataset = reports.dataset;
  if (
    !dataset &&
    !reports.studies.length &&
    !reports.training &&
    !reports.selection
  ) {
    return (
      <p className={styles.subtle} data-testid="findings-unavailable">
        {t.emptyFindings}
      </p>
    );
  }
  return (
    <>
      {dataset && (
        <Panel title={t.coverageGain}>
          <Metrics
            locale={locale}
            items={[
              {
                label: t.originalImages,
                value: dataset.derived.original_images,
              },
              {
                label: t.generatedImages,
                value: dataset.derived.generated_images,
              },
              { label: t.derivedImages, value: dataset.derived.fit_images },
              {
                label: t.excludedDuplicates,
                value: dataset.split.excluded_fit_duplicates,
              },
            ]}
          />
        </Panel>
      )}
      {reports.studies.map((study) => {
        const byGain = [...study.dimensions].sort(
          (a, b) => b.augmented - b.original - (a.augmented - a.original),
        );
        const byScore = [...study.dimensions].sort(
          (a, b) => a.augmented - b.augmented,
        );
        const highest = byGain[0];
        const lowest = byScore[0];
        return (
          <Panel
            key={study.kind}
            title={
              {
                native: t.nativeStudy,
                visual: t.modelStudy,
                metadata: t.datasetStudy,
              }[study.kind]
            }
            description={
              {
                native: t.nativeNote,
                visual: t.helperNote,
                metadata: t.metadataNote,
              }[study.kind]
            }
          >
            <Metrics
              locale={locale}
              items={[
                { label: t.holdoutImages, value: study.holdout },
                { label: t.meanMacroF1, value: score.format(study.augmented) },
                {
                  label: t.change,
                  value: delta.format(study.augmented - study.original),
                },
              ]}
            />
            {(highest || lowest) && (
              <dl className={styles.details}>
                {highest && highest.augmented > highest.original && (
                  <div>
                    <dt>{t.strongestGain}</dt>
                    <dd>
                      {t[highest.dimension]} ·{" "}
                      {delta.format(highest.augmented - highest.original)}
                    </dd>
                  </div>
                )}
                {lowest && (
                  <div>
                    <dt>{t.weakestDimension}</dt>
                    <dd>
                      {t[lowest.dimension]} · {score.format(lowest.augmented)}
                    </dd>
                  </div>
                )}
              </dl>
            )}
          </Panel>
        );
      })}
      {reports.training && (
        <Panel title={t.trainingReport} description={reports.training.model}>
          <Metrics
            locale={locale}
            items={[
              { label: t.meanMacroF1, value: reports.training.mean },
              { label: t.holdoutImages, value: reports.training.holdoutImages },
            ]}
          />
        </Panel>
      )}
    </>
  );
}
