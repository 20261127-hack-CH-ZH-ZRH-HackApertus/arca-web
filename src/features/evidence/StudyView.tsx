import { copy, type Locale } from "./copy";
import styles from "./Evidence.module.css";
import { Metrics, Panel } from "./Presentation";
import type { Comparison } from "./reports";

type Props = { study: Comparison; locale: Locale };

export default function StudyView({ study, locale }: Props) {
  const t = copy[locale];
  const panel = {
    metadata: { title: t.datasetStudy, description: t.metadataNote },
    visual: { title: t.modelStudy, description: t.helperNote },
    native: { title: t.nativeStudy, description: t.nativeNote },
  }[study.kind];
  const method =
    study.method === "product_type_weighted_mode"
      ? t.productTypePrior
      : study.method;
  const score = new Intl.NumberFormat(locale, {
    minimumFractionDigits: 3,
    maximumFractionDigits: 6,
  });
  const delta = new Intl.NumberFormat(locale, {
    signDisplay: "exceptZero",
    maximumFractionDigits: 6,
  });
  const count = new Intl.NumberFormat(locale);
  const seconds = new Intl.NumberFormat(locale, {
    style: "unit",
    unit: "second",
    maximumFractionDigits: 2,
  });
  const cohort = [
    { label: t.holdoutImages, value: study.holdout },
    { label: t.holdoutProducts, value: study.products },
    { label: t.scoredCells, value: study.scored },
    {
      label: t.frozenF1,
      value:
        study.frozen === undefined ? undefined : score.format(study.frozen),
    },
  ].filter((item) => item.value !== undefined);
  const showSupport = study.dimensions.some((row) => row.support !== undefined);
  const details = [
    { label: t.method, value: method },
    { label: t.device, value: study.device },
    { label: t.holdoutHash, value: study.fingerprint },
    {
      label: `${t.adapterDigest} · ${t.original}`,
      value: study.originalAdapter,
    },
    {
      label: `${t.adapterDigest} · ${t.augmented}`,
      value: study.augmentedAdapter,
    },
  ].filter((item) => item.value !== undefined);
  const summary = [
    {
      label: t.meanMacroF1,
      original: study.original,
      augmented: study.augmented,
    },
    {
      label: t.weightedF1,
      original: study.originalWeighted,
      augmented: study.augmentedWeighted,
    },
  ].filter((row) => row.original !== undefined || row.augmented !== undefined);

  return (
    <Panel {...panel}>
      <div className={styles.stack} data-testid={`benchmark-${study.kind}`}>
        {cohort.length > 0 && <Metrics items={cohort} locale={locale} />}
        <div className={styles.scroll}>
          <table className={styles.table}>
            <caption>{t.scoredHoldout}</caption>
            <thead>
              <tr>
                <th scope="col">{t.metric}</th>
                <th scope="col">{t.original}</th>
                <th scope="col">{t.augmented}</th>
                <th scope="col">{t.change}</th>
              </tr>
            </thead>
            <tbody>
              {summary.map((row) => (
                <tr key={row.label}>
                  <th scope="row">{row.label}</th>
                  <td>
                    {row.original === undefined
                      ? "—"
                      : score.format(row.original)}
                  </td>
                  <td>
                    {row.augmented === undefined
                      ? "—"
                      : score.format(row.augmented)}
                  </td>
                  <td>
                    {row.original === undefined || row.augmented === undefined
                      ? "—"
                      : delta.format(row.augmented - row.original)}
                  </td>
                </tr>
              ))}
              {(study.originalFit !== undefined ||
                study.augmentedFit !== undefined) && (
                <tr>
                  <th scope="row">{t.fitImages}</th>
                  <td>
                    {study.originalFit === undefined
                      ? "—"
                      : count.format(study.originalFit)}
                  </td>
                  <td>
                    {study.augmentedFit === undefined
                      ? "—"
                      : count.format(study.augmentedFit)}
                  </td>
                  <td>
                    {study.originalFit === undefined ||
                    study.augmentedFit === undefined
                      ? "—"
                      : delta.format(study.augmentedFit - study.originalFit)}
                  </td>
                </tr>
              )}
              {(study.originalFitSeconds !== undefined ||
                study.augmentedFitSeconds !== undefined) && (
                <tr>
                  <th scope="row">{t.fitTime}</th>
                  <td>
                    {study.originalFitSeconds === undefined
                      ? "—"
                      : seconds.format(study.originalFitSeconds)}
                  </td>
                  <td>
                    {study.augmentedFitSeconds === undefined
                      ? "—"
                      : seconds.format(study.augmentedFitSeconds)}
                  </td>
                  <td>
                    {study.originalFitSeconds === undefined ||
                    study.augmentedFitSeconds === undefined
                      ? "—"
                      : seconds.format(
                          study.augmentedFitSeconds - study.originalFitSeconds,
                        )}
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
        {study.dimensions.length > 0 && (
          <div className={styles.scroll}>
            <table className={styles.table}>
              <caption>{t.dimensionResults} · Macro F1</caption>
              <thead>
                <tr>
                  <th scope="col">{t.dimension}</th>
                  <th scope="col">{t.original}</th>
                  <th scope="col">{t.augmented}</th>
                  <th scope="col">{t.change}</th>
                  {showSupport && <th scope="col">{t.scoredCells}</th>}
                </tr>
              </thead>
              <tbody>
                {study.dimensions.map((row) => (
                  <tr key={row.dimension}>
                    <th scope="row">{t[row.dimension]}</th>
                    {[
                      { arm: t.original, value: row.original },
                      { arm: t.augmented, value: row.augmented },
                    ].map(({ arm, value }) => (
                      <td key={arm}>
                        <div className={styles.tracks}>
                          {score.format(value)}
                          <meter
                            className={styles.bar}
                            aria-label={`${t[row.dimension]} · ${arm} · Macro F1`}
                            min={0}
                            max={1}
                            value={value}
                          />
                        </div>
                      </td>
                    ))}
                    <td>{delta.format(row.augmented - row.original)}</td>
                    {showSupport && (
                      <td>
                        {row.support === undefined
                          ? "—"
                          : count.format(row.support)}
                      </td>
                    )}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
        {details.length > 0 && (
          <details>
            <summary>{t.configuration}</summary>
            <dl className={styles.details}>
              {details.map((item) => (
                <div key={item.label}>
                  <dt>{item.label}</dt>
                  <dd>{item.value}</dd>
                </div>
              ))}
            </dl>
          </details>
        )}
      </div>
    </Panel>
  );
}
