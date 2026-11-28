import { copy, type Locale } from "./copy";
import styles from "./Evidence.module.css";
import { Metrics, Panel } from "./Presentation";
import type { Selection } from "./reports";

export default function SubmissionReceipt({
  receipt,
  locale,
}: {
  receipt: NonNullable<Selection["submission"]>;
  locale: Locale;
}) {
  const t = copy[locale];
  const { refit } = receipt;
  const score = new Intl.NumberFormat(locale, {
    minimumFractionDigits: 5,
    maximumFractionDigits: 8,
  });
  return (
    <Panel title={t.submissionTitle} description={t.officialDevNote}>
      <div data-testid="ridge-public-submission" className={styles.stack}>
        <Metrics
          locale={locale}
          items={[
            {
              label: t.publicDevScore,
              value: score.format(receipt.publicScore),
            },
            { label: t.entryId, value: String(receipt.id) },
            { label: t.devImagesScored, value: receipt.publicImages },
            ...(refit ? [] : [{ label: t.fitImages, value: receipt.fit }]),
            ...(receipt.privateWithheld
              ? [{ label: t.privateScore, value: t.withheld }]
              : []),
          ]}
        />
        {refit && (
          <section
            className={styles.stack}
            data-testid="submission-locked-refit"
          >
            <header>
              <h3>{t.lockedRefit}</h3>
              <p className={styles.subtle}>{t.refitHoldoutNote}</p>
            </header>
            <Metrics
              locale={locale}
              items={[
                {
                  label: t.fitImages,
                  value: refit.fit,
                  testId: "submission-refit-fit-images",
                },
                {
                  label: t.fittedProducts,
                  value: refit.products,
                  testId: "submission-refit-fit-products",
                },
              ]}
            />
            <section
              className={styles.stack}
              data-testid="submission-measured-parent"
            >
              <h3>{t.measuredParentFit}</h3>
              <Metrics
                locale={locale}
                items={[
                  {
                    label: t.fitImages,
                    value: refit.parent.fit,
                    testId: "submission-parent-fit-images",
                  },
                  {
                    label: t.parentHoldoutMacroF1,
                    value: new Intl.NumberFormat(locale, {
                      minimumFractionDigits: 6,
                      maximumFractionDigits: 6,
                    }).format(refit.parent.macro),
                    testId: "submission-parent-holdout-macro-f1",
                  },
                  {
                    label: t.holdoutImages,
                    value: refit.parent.holdoutImages,
                    testId: "submission-parent-holdout-images",
                  },
                  {
                    label: t.holdoutProducts,
                    value: refit.parent.holdoutProducts,
                  },
                ]}
              />
            </section>
          </section>
        )}
        <details>
          <summary>{t.submittedAdapter}</summary>
          <dl className={styles.details}>
            {[
              [t.adapterDigest, receipt.adapter],
              [t.predictionDigest, receipt.predictions],
              [t.sourceRevision, receipt.evidenceSource],
              [t.modelSource, receipt.modelSource],
              ...(refit
                ? [
                    [t.checkpoint, refit.checkpoint],
                    [
                      `${t.measuredParentFit} · ${t.adapterDigest}`,
                      refit.parent.adapter,
                    ],
                    [
                      `${t.measuredParentFit} · ${t.sourceRevision}`,
                      refit.parent.sourceRevision,
                    ],
                  ]
                : []),
            ].map(([label, value]) => (
              <div key={label}>
                <dt>{label}</dt>
                <dd>{value}</dd>
              </div>
            ))}
          </dl>
        </details>
      </div>
    </Panel>
  );
}
