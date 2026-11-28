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
  const { refit, finalResult } = receipt;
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
            ...(receipt.privateWithheld && !finalResult
              ? [{ label: t.privateScore, value: t.withheld }]
              : []),
          ]}
        />
        {finalResult && (
          <section
            className={styles.stack}
            data-testid="submission-final-result"
          >
            <h3>{t.finalStanding}</h3>
            <Metrics
              locale={locale}
              items={[
                {
                  label: t.privateScore,
                  value: score.format(finalResult.score),
                  testId: "submission-private-score",
                },
                {
                  label: t.privateStanding,
                  value: `${finalResult.rank.toLocaleString(locale)}/${finalResult.rankedTeams.toLocaleString(locale)}`,
                  testId: "submission-final-standing",
                },
                {
                  label: t.privateImagesScored,
                  value: finalResult.privateImages,
                  testId: "submission-private-images",
                },
              ]}
            />
            <dl className={styles.details}>
              <div>
                <dt>{t.observedAt}</dt>
                <dd>
                  <time
                    data-testid="submission-final-observed-at"
                    dateTime={new Date(
                      finalResult.observedAt * 1000,
                    ).toISOString()}
                  >
                    {new Intl.DateTimeFormat(locale, {
                      timeZone: "UTC",
                      timeZoneName: "short",
                      year: "numeric",
                      month: "short",
                      day: "numeric",
                      hour: "2-digit",
                      minute: "2-digit",
                      second: "2-digit",
                    }).format(finalResult.observedAt * 1000)}
                  </time>
                </dd>
              </div>
            </dl>
            <details>
              <summary>{t.finalReceiptDigest}</summary>
              <dl className={styles.details}>
                <div>
                  <dt>{t.finalSourceRevision}</dt>
                  <dd data-testid="submission-final-source-revision">
                    <a
                      href={`https://github.com/20261127-hack-CH-ZH-ZRH-HackApertus/project-knowledge-graph/commit/${finalResult.sourceRevision}`}
                    >
                      {finalResult.sourceRevision}
                    </a>
                  </dd>
                </div>
                <div>
                  <dt>{t.finalReceiptDigest}</dt>
                  <dd data-testid="submission-final-receipt-digest">
                    {finalResult.receiptHash}
                  </dd>
                </div>
              </dl>
            </details>
          </section>
        )}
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
