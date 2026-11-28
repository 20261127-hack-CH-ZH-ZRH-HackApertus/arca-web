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
            { label: t.fitImages, value: receipt.fit },
            ...(receipt.privateWithheld
              ? [{ label: t.privateScore, value: t.withheld }]
              : []),
          ]}
        />
        <details>
          <summary>{t.submittedAdapter}</summary>
          <dl className={styles.details}>
            {[
              [t.adapterDigest, receipt.adapter],
              [t.predictionDigest, receipt.predictions],
              [t.sourceRevision, receipt.evidenceSource],
              [t.modelSource, receipt.modelSource],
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
