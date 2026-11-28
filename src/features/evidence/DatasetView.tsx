"use client";

import { useState } from "react";
import { copy, type Locale } from "./copy";
import styles from "./Evidence.module.css";
import { Metrics, Panel } from "./Presentation";
import type { Dataset, Dimension } from "./reports";

export default function DatasetView({
  dataset,
  locale,
}: {
  dataset: Dataset;
  locale: Locale;
}) {
  const t = copy[locale];
  const { source, split, derived, ontology, associations } = dataset;
  const [selection, setSelection] = useState<Dimension>("perspective");
  const available = ontology.filter((entry) => entry.classes.length > 0);
  const selected =
    available.find((entry) => entry.dimension === selection) ?? available[0];
  const number = new Intl.NumberFormat(locale);
  const percent = new Intl.NumberFormat(locale, {
    style: "percent",
    maximumFractionDigits: 1,
  });
  const generated = [...derived.generatedByLabel].sort(
    (left, right) =>
      right.count - left.count || left.label.localeCompare(right.label, locale),
  );
  const maximum = Math.max(1, ...generated.map((entry) => entry.count));
  const support = (value?: number) =>
    value === undefined ? "—" : number.format(value);

  return (
    <div className={styles.stack}>
      <Panel title={t.suppliedDataset}>
        <Metrics
          locale={locale}
          items={[
            {
              label: t.trainImages,
              value: source.train_images,
              testId: "dataset-train_images",
            },
            {
              label: t.devImages,
              value: source.dev_images,
              testId: "dataset-dev_images",
            },
            { label: t.trainProducts, value: source.train_products },
            { label: t.devProducts, value: source.dev_products },
            { label: t.supervisedCells, value: source.supervised_cells },
          ]}
        />
      </Panel>
      <Panel title={t.splitTitle}>
        <Metrics
          locale={locale}
          items={[
            {
              label: t.fitImages,
              value: split.fit_images,
              testId: "dataset-fit_images",
            },
            {
              label: t.holdoutImages,
              value: split.holdout_images,
              testId: "dataset-holdout_images",
            },
            { label: t.fitProducts, value: split.fit_products },
            { label: t.holdoutProducts, value: split.holdout_products },
            { label: t.scoredCells, value: split.holdout_supervised_cells },
            {
              label: t.excludedDuplicates,
              value: split.excluded_fit_duplicates,
            },
          ]}
        />
      </Panel>
      <Panel title={t.augmentTitle}>
        <Metrics
          locale={locale}
          items={[
            { label: t.originalImages, value: derived.original_images },
            {
              label: t.generatedImages,
              value: derived.generated_images,
              testId: "dataset-generated_images",
            },
            { label: t.derivedImages, value: derived.fit_images },
            { label: t.eligibleImages, value: derived.eligible_images },
            { label: t.fitProducts, value: derived.fit_products },
            { label: t.derivedLabels, value: derived.supervised_cells },
            {
              label: t.transform,
              value:
                derived.transform === "horizontal_flip"
                  ? t.horizontalFlip
                  : derived.transform,
            },
          ]}
        />
        {generated.length > 0 && (
          <div className={styles.scroll}>
            <table className={styles.table}>
              <caption>{t.generatedImages}</caption>
              <thead>
                <tr>
                  <th scope="col">{t.sourceClass}</th>
                  <th scope="col">{t.count}</th>
                  <th scope="col">{t.distribution}</th>
                </tr>
              </thead>
              <tbody>
                {generated.map(({ label, count }) => (
                  <tr key={label}>
                    <th scope="row">
                      <code>{label}</code>
                    </th>
                    <td>{number.format(count)}</td>
                    <td>
                      <meter
                        aria-hidden="true"
                        min={0}
                        max={maximum}
                        value={count}
                      >
                        {count}
                      </meter>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </Panel>
      {selected && (
        <Panel title={t.ontologyTitle} description={t.ontologyIntro}>
          <label className={styles.controls}>
            {t.dimension}
            <select
              value={selected.dimension}
              onChange={(event) => {
                const next = available.find(
                  (entry) => entry.dimension === event.currentTarget.value,
                );
                if (next) setSelection(next.dimension);
              }}
            >
              {available.map(({ dimension }) => (
                <option key={dimension} value={dimension}>
                  {t[dimension]}
                </option>
              ))}
            </select>
          </label>
          <div className={styles.scroll}>
            <table className={styles.table}>
              <caption>{t[selected.dimension]}</caption>
              <thead>
                <tr>
                  <th scope="col">{t.classLabel}</th>
                  <th scope="col">{t.fitLabels}</th>
                  <th scope="col">{t.derivedLabels}</th>
                </tr>
              </thead>
              <tbody>
                {selected.classes.map(({ label, original, augmented }) => (
                  <tr key={label}>
                    <th scope="row">
                      <code>{label}</code>
                    </th>
                    <td>{support(original)}</td>
                    <td>{support(augmented)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </Panel>
      )}
      {associations.length > 0 && (
        <Panel title={t.associations} description={t.associationsIntro}>
          <div className={styles.scroll}>
            <table className={styles.table} aria-label={t.associations}>
              <thead>
                <tr>
                  <th scope="col">{t.sourceClass}</th>
                  <th scope="col">{t.associatedClass}</th>
                  <th scope="col">{t.support}</th>
                  <th scope="col">{t.confidence}</th>
                  <th scope="col">{t.lift}</th>
                </tr>
              </thead>
              <tbody>
                {associations.map(
                  ({
                    from,
                    fromLabel,
                    to,
                    toLabel,
                    support,
                    confidence,
                    lift,
                  }) => (
                    <tr key={JSON.stringify([from, fromLabel, to, toLabel])}>
                      <th scope="row">
                        {t[from]} · <code>{fromLabel}</code>
                      </th>
                      <td>
                        {t[to]} · <code>{toLabel}</code>
                      </td>
                      <td>{number.format(support)}</td>
                      <td>{percent.format(confidence)}</td>
                      <td>{number.format(lift)}</td>
                    </tr>
                  ),
                )}
              </tbody>
            </table>
          </div>
        </Panel>
      )}
    </div>
  );
}
