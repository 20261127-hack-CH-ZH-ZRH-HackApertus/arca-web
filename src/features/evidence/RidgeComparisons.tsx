import { copy, type Locale } from "./copy";
import styles from "./Evidence.module.css";
import { Metrics, Panel } from "./Presentation";
import type { RidgeComparison } from "./reports";

export default function RidgeComparisons({
  comparisons,
  locale,
}: {
  comparisons: RidgeComparison[];
  locale: Locale;
}) {
  if (!comparisons.length) return null;
  const t = copy[locale];
  const score = new Intl.NumberFormat(locale, {
    minimumFractionDigits: 6,
    maximumFractionDigits: 6,
  });
  const signed = new Intl.NumberFormat(locale, {
    minimumFractionDigits: 6,
    maximumFractionDigits: 6,
    signDisplay: "exceptZero",
  });
  const count = new Intl.NumberFormat(locale);
  return (
    <Panel title={t.ridgePairs} description={t.pairsIntro}>
      {comparisons.map((trial) => {
        const arms = [
          { label: t.baselineArm, ...trial.baseline },
          { label: t.candidateArm, ...trial.candidate },
        ];
        const title = `${t.fitImages} · ${count.format(trial.baseline.fit)} → ${count.format(trial.candidate.fit)}`;
        const key = `${trial.baseline.adapter}-${trial.candidate.adapter}`;
        const provenance = [
          [t.sourceRevision, trial.sourceRevision],
          [t.checkpoint, trial.checkpoint],
          [t.protocolFingerprint, trial.protocol],
          [t.holdoutHash, trial.fingerprint],
          [`${t.adapterDigest} · ${t.baselineArm}`, trial.baseline.adapter],
          [`${t.adapterDigest} · ${t.candidateArm}`, trial.candidate.adapter],
        ];
        return (
          <section
            className={styles.stack}
            key={key}
            data-testid={`ridge-comparison-${trial.baseline.fit}-${trial.candidate.fit}`}
          >
            <h3>{title}</h3>
            <Metrics
              locale={locale}
              items={[
                { label: t.meanChange, value: signed.format(trial.macroDelta) },
                {
                  label: t.pairedInterval,
                  value: `[${signed.format(trial.interval[0])} … ${signed.format(trial.interval[1])}]`,
                },
                {
                  label: t.weightedChange,
                  value: signed.format(trial.weightedDelta),
                },
              ]}
            />
            <Metrics
              locale={locale}
              items={[
                { label: t.holdoutImages, value: trial.images },
                { label: t.holdoutProducts, value: trial.products },
                { label: t.bootstrapSamples, value: trial.replicates },
              ]}
            />
            <div className={styles.scroll}>
              <table className={styles.table} aria-label={title}>
                <thead>
                  <tr>
                    <th scope="col">{t.model}</th>
                    <th scope="col">{t.fitImages}</th>
                    <th scope="col">{t.scoredCells}</th>
                    <th scope="col">{t.meanMacroF1}</th>
                    <th scope="col">{t.weightedF1}</th>
                  </tr>
                </thead>
                <tbody>
                  {arms.map((arm) => (
                    <tr key={arm.label}>
                      <th scope="row">{arm.label}</th>
                      <td>{count.format(arm.fit)}</td>
                      <td>{count.format(arm.scored)}</td>
                      <td>{score.format(arm.macro)}</td>
                      <td>{score.format(arm.weighted)}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
            {arms.some((arm) => arm.dimensions.length > 0) && (
              <details>
                <summary>{t.dimensionResults}</summary>
                <div className={styles.stack}>
                  {arms
                    .filter((arm) => arm.dimensions.length > 0)
                    .map((arm) => (
                      <div className={styles.scroll} key={arm.label}>
                        <table className={styles.table}>
                          <caption>{arm.label}</caption>
                          <thead>
                            <tr>
                              <th scope="col">{t.dimension}</th>
                              <th scope="col">{t.scoredCells}</th>
                              <th scope="col">Macro F1</th>
                              <th scope="col">{t.weightedF1}</th>
                            </tr>
                          </thead>
                          <tbody>
                            {arm.dimensions.map((row) => (
                              <tr key={row.dimension}>
                                <th scope="row">{t[row.dimension]}</th>
                                <td>{count.format(row.support)}</td>
                                <td>{score.format(row.macro)}</td>
                                <td>{score.format(row.weighted)}</td>
                              </tr>
                            ))}
                          </tbody>
                        </table>
                      </div>
                    ))}
                </div>
              </details>
            )}
            <details>
              <summary>{t.configuration}</summary>
              <dl className={styles.details}>
                {provenance.map(([label, value]) => (
                  <div key={label}>
                    <dt>{label}</dt>
                    <dd>{value}</dd>
                  </div>
                ))}
              </dl>
            </details>
          </section>
        );
      })}
    </Panel>
  );
}
