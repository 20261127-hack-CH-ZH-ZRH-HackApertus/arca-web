import {
  dimensionName,
  dimensions,
  type Locale,
  labelName,
  PhotoLabels,
} from "@arca/photo-labels";
import Image from "next/image";
import { useState } from "react";
import {
  decide,
  imagePath,
  type Labels,
  ReviewError,
  type ReviewItem,
  type ReviewStatus,
  type Taxonomy,
} from "./api";
import { copy, errorMessage, type Message } from "./copy";
import { ReceiptDetails } from "./ReceiptDetails";
import styles from "./Review.module.css";
export function Evidence({
  locale,
  item,
  taxonomy,
  onChange,
  onConflict,
}: {
  locale: Locale;
  item: ReviewItem;
  taxonomy: Taxonomy | null;
  onChange: (item: ReviewItem) => void;
  onConflict: () => void;
}) {
  const t = copy[locale];
  const [labels, setLabels] = useState<Labels>(item.labels ?? {});
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<Message | null>(null);
  const [imageFailed, setImageFailed] = useState(false);
  const img = imagePath(item.id);
  async function submit(decision: Exclude<ReviewStatus, "pending">) {
    if (
      decision === "approved" &&
      (!taxonomy ||
        !dimensions.every((key) => taxonomy[key].includes(labels[key] ?? "")))
    ) {
      setError("required");
      return;
    }
    setSaving(true);
    setError(null);
    try {
      const updated = await decide(
        item,
        decision,
        decision === "approved" ? labels : undefined,
      );
      onChange(updated);
    } catch (cause) {
      if (cause instanceof ReviewError && cause.status === 409) onConflict();
      else setError(errorMessage(cause, "decisionFailed"));
    } finally {
      setSaving(false);
    }
  }

  return (
    <article className={styles.panel} aria-label={t.inspect}>
      <div className={styles.heading}>
        <h2>{item.title || t.image}</h2>
        <span className={styles.badge} data-status={item.status}>
          {t[item.status]}
        </span>
      </div>
      <p className={styles.hint}>
        {t.entered}{" "}
        <time dateTime={new Date(item.created_at * 1000).toISOString()}>
          {new Intl.DateTimeFormat(locale, {
            dateStyle: "medium",
            timeStyle: "short",
          }).format(item.created_at * 1000)}
        </time>
      </p>
      <div className={styles.preview}>
        {imageFailed ? (
          <output>{t.imageMissing}</output>
        ) : (
          <a
            href={img}
            target="_blank"
            rel="noopener noreferrer"
            aria-label={t.expand}
            title={t.expand}
          >
            <Image
              src={img}
              alt={item.title || t.image}
              width={700}
              height={460}
              unoptimized
              onError={() => setImageFailed(true)}
            />
          </a>
        )}
      </div>
      <ReceiptDetails receipt={item.prediction_evidence} locale={locale} />
      {item.status === "pending" ? (
        <form
          className={styles.form}
          onSubmit={(event) => {
            event.preventDefault();
            void submit("approved");
          }}
          aria-busy={saving}
        >
          <h3>{t.labels}</h3>
          <p className={styles.hint}>
            {item.model_status === "predicted" ? t.predicted : t.unavailable}
          </p>
          <fieldset className={styles.fields} disabled={saving || !taxonomy}>
            <legend className={styles.visuallyHidden}>{t.labels}</legend>
            {dimensions.map((key) => (
              <label key={key}>
                {dimensionName(key, locale)}
                <select
                  value={labels[key] ?? ""}
                  onChange={(event) =>
                    setLabels({ ...labels, [key]: event.target.value })
                  }
                  required
                >
                  <option value="">{t.select}</option>
                  {taxonomy?.[key].map((value) => (
                    <option value={value} key={value}>
                      {labelName(key, value, locale)}
                    </option>
                  ))}
                </select>
              </label>
            ))}
          </fieldset>
          {error && (
            <p role="alert" className={styles.notice}>
              {t[error]}
            </p>
          )}
          <div className={styles.actions}>
            <button
              className={styles.primary}
              type="submit"
              disabled={saving || !taxonomy}
            >
              {saving ? t.saving : t.approve}
            </button>
            <button
              className={styles.secondary}
              type="button"
              disabled={saving}
              onClick={() => void submit("rejected")}
            >
              {t.reject}
            </button>
          </div>
        </form>
      ) : (
        <>
          <PhotoLabels locale={locale} labels={item.labels ?? {}} />
          {item.prediction_labels && (
            <PredictionHistory item={item} locale={locale} />
          )}
        </>
      )}
    </article>
  );
}

function PredictionHistory({
  item,
  locale,
}: {
  item: ReviewItem;
  locale: Locale;
}) {
  const t = copy[locale];
  const changed = dimensions.filter(
    (key) => item.labels?.[key] !== item.prediction_labels?.[key],
  );
  return (
    <details className={styles.history}>
      <summary>{t.history}</summary>
      {changed.length === 0 ? (
        <p className={styles.hint}>{t.matching}</p>
      ) : (
        <dl>
          {changed.map((key) => (
            <div key={key}>
              <dt>{dimensionName(key, locale)}</dt>
              <dd>
                {t.model} ·{" "}
                {labelName(key, item.prediction_labels?.[key] ?? "", locale)}
              </dd>
              <dd>
                {t.reviewed} ·{" "}
                {labelName(key, item.labels?.[key] ?? "", locale)}
              </dd>
            </div>
          ))}
        </dl>
      )}
    </details>
  );
}
