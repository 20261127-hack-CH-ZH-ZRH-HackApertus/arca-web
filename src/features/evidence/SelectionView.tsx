import { copy, type Locale } from "./copy";
import styles from "./Evidence.module.css";
import { Metrics, Panel } from "./Presentation";
import RidgeComparisons from "./RidgeComparisons";
import type { Selection } from "./reports";
import SubmissionReceipt from "./SubmissionReceipt";

export default function SelectionView({
  selection,
  locale,
}: {
  selection: Selection;
  locale: Locale;
}) {
  const t = copy[locale];
  const score = new Intl.NumberFormat(locale, {
    minimumFractionDigits: 6,
    maximumFractionDigits: 6,
  });
  const count = new Intl.NumberFormat(locale);
  const { winner, evaluation } = selection;
  const provenance = [
    { label: t.model, value: selection.model },
    { label: t.method, value: selection.method },
    { label: t.sourceRevision, value: selection.sourceRevision },
    { label: t.checkpoint, value: selection.checkpoint },
    { label: t.adapterDigest, value: selection.adapter },
    { label: t.holdoutHash, value: selection.fingerprint },
  ].filter((item) => item.value !== undefined);
  const search = [
    { label: t.ridgePenalty, value: winner.ridge },
    { label: t.balance, value: winner.balance },
    { label: t.innerFit, value: winner.innerFit },
    { label: t.innerValidation, value: winner.innerValidation },
    {
      label: t.innerMacro,
      value:
        winner.macro === undefined ? undefined : score.format(winner.macro),
    },
  ].filter((item) => item.value !== undefined);
  const arms = [
    { label: t.frozenModel, arm: selection.frozen },
    { label: t.ridgeFit, arm: selection.fitted },
  ];

  return (
    <>
      {selection.submission && (
        <SubmissionReceipt receipt={selection.submission} locale={locale} />
      )}
      {selection.comparisons.length > 0 && (
        <RidgeComparisons comparisons={selection.comparisons} locale={locale} />
      )}
      <Panel title={t.ridgeTitle} description={t.ridgeNote}>
        <div className={styles.stack} data-testid="benchmark-selected-ridge">
          <Metrics
            locale={locale}
            items={[
              { label: t.fitImages, value: selection.fitImages },
              { label: t.holdoutImages, value: selection.holdoutImages },
              { label: t.holdoutProducts, value: selection.holdoutProducts },
            ]}
          />
          <div className={styles.scroll}>
            <table className={styles.table}>
              <caption>{t.scoredHoldout}</caption>
              <thead>
                <tr>
                  <th scope="col">{t.model}</th>
                  <th scope="col">{t.meanMacroF1}</th>
                  <th scope="col">{t.weightedF1}</th>
                  <th scope="col">{t.scoredCells}</th>
                </tr>
              </thead>
              <tbody>
                {arms.map(({ label, arm }) => (
                  <tr key={label}>
                    <th scope="row">{label}</th>
                    <td>{score.format(arm.macro)}</td>
                    <td>{score.format(arm.weighted)}</td>
                    <td>{count.format(arm.scored)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          {evaluation && (
            <section className={styles.stack}>
              <header>
                <h3>{t.externalEvaluation}</h3>
                <p className={styles.subtle}>{t.extendedNote}</p>
              </header>
              <div className={styles.scroll}>
                <table
                  className={styles.table}
                  aria-label={t.externalEvaluation}
                >
                  <thead>
                    <tr>
                      <th scope="col">{t.cohort}</th>
                      <th scope="col">{t.holdoutImages}</th>
                      <th scope="col">{t.holdoutProducts}</th>
                      <th scope="col">{t.scoredCells}</th>
                      <th scope="col">{t.meanMacroF1}</th>
                      <th scope="col">{t.weightedF1}</th>
                    </tr>
                  </thead>
                  <tbody>
                    {[
                      { label: t.allHeldout, cohort: evaluation.full },
                      {
                        label: t.excludingPilot,
                        cohort: evaluation.excludingPilot,
                      },
                    ].map(({ label, cohort }) => (
                      <tr key={label}>
                        <th scope="row">{label}</th>
                        <td>{count.format(cohort.images)}</td>
                        <td>{count.format(cohort.products)}</td>
                        <td>{count.format(cohort.scored)}</td>
                        <td>{score.format(cohort.macro)}</td>
                        <td>{score.format(cohort.weighted)}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </section>
          )}
          {selection.dimensions.length > 0 && (
            <div className={styles.scroll}>
              <table className={styles.table}>
                <caption>
                  {t.ridgeFit} · {t.dimensionResults}
                </caption>
                <thead>
                  <tr>
                    <th scope="col">{t.dimension}</th>
                    <th scope="col">Macro F1</th>
                    <th scope="col">{t.weightedF1}</th>
                    <th scope="col">{t.scoredCells}</th>
                  </tr>
                </thead>
                <tbody>
                  {selection.dimensions.map((row) => (
                    <tr key={row.dimension}>
                      <th scope="row">{t[row.dimension]}</th>
                      <td>
                        <div className={styles.tracks}>
                          {score.format(row.macro)}
                          <meter
                            className={styles.bar}
                            min={0}
                            max={1}
                            value={row.macro}
                            aria-label={`${t[row.dimension]} · Macro F1`}
                          />
                        </div>
                      </td>
                      <td>{score.format(row.weighted)}</td>
                      <td>{count.format(row.support)}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
          <details>
            <summary>{t.configuration}</summary>
            <div className={styles.stack}>
              {search.length > 0 && <Metrics locale={locale} items={search} />}
              <dl className={styles.details}>
                {provenance.map((item) => (
                  <div key={item.label}>
                    <dt>{item.label}</dt>
                    <dd>{item.value}</dd>
                  </div>
                ))}
                {evaluation?.sourceRevision && (
                  <div>
                    <dt>
                      {t.externalEvaluation} · {t.sourceRevision}
                    </dt>
                    <dd>{evaluation.sourceRevision}</dd>
                  </div>
                )}
              </dl>
            </div>
          </details>
        </div>
      </Panel>
    </>
  );
}
