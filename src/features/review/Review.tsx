"use client";
import type { Locale } from "@arca/photo-labels";
import { useCallback, useEffect, useRef, useState } from "react";
import {
  fetchQueue,
  fetchTaxonomy,
  type ReviewItem,
  type Taxonomy,
} from "./api";
import { copy, errorMessage, type Message } from "./copy";
import { Evidence } from "./Evidence";
import styles from "./Review.module.css";
import { ReviewForm } from "./ReviewForm";

type Props = { locale: Locale; revision: number };
export default function Review({ locale, revision }: Props) {
  const t = copy[locale];
  const [items, setItems] = useState<ReviewItem[]>([]);
  const [selectedId, setSelected] = useState<string | null>(null);
  const [error, setError] = useState<Message | null>(null);
  const [taxonomyError, setTaxonomyError] = useState<Message | null>(null);
  const [notice, setNotice] = useState<Message | null>(null);
  const [taxonomy, setTaxonomy] = useState<Taxonomy | null>(null);
  const [loading, setLoading] = useState(true);
  const [reload, setReload] = useState(0);
  const epoch = useRef(0);
  const refresh = useCallback(() => setReload((value) => value + 1), []);

  // biome-ignore lint/correctness/useExhaustiveDependencies: Reload retries the live taxonomy after a network error.
  useEffect(() => {
    const controller = new AbortController();
    fetchTaxonomy(controller.signal)
      .then((result) => {
        if (!controller.signal.aborted) {
          setTaxonomy(result);
          setTaxonomyError(null);
        }
      })
      .catch((cause) => {
        if (!controller.signal.aborted)
          setTaxonomyError(errorMessage(cause, "failed"));
      });
    return () => controller.abort();
  }, [reload]);

  // biome-ignore lint/correctness/useExhaustiveDependencies: Refresh on a socket revision and after an explicit reload.
  useEffect(() => {
    const controller = new AbortController();
    const requestEpoch = ++epoch.current;
    setLoading(true);
    fetchQueue(controller.signal)
      .then((next) => {
        if (controller.signal.aborted || requestEpoch !== epoch.current) return;
        setItems(next);
        setError(null);
      })
      .catch((cause) => {
        if (!controller.signal.aborted && requestEpoch === epoch.current) {
          const message = errorMessage(cause, "failed");
          if (message === "unauthorized") setItems([]);
          setError(message);
        }
      })
      .finally(() => {
        if (!controller.signal.aborted && requestEpoch === epoch.current)
          setLoading(false);
      });
    return () => controller.abort();
  }, [revision, reload]);

  function changed(item: ReviewItem, message: Message) {
    ++epoch.current;
    setItems((existing) => [
      item,
      ...existing.filter((row) => row.id !== item.id),
    ]);
    setSelected(item.id);
    setNotice(message);
    refresh();
  }

  const selected = items.find((item) => item.id === selectedId) ?? items[0];
  return (
    <div className={styles.review}>
      <output className={styles.feedback} aria-live="polite">
        {notice && t[notice]}
      </output>
      {(error || taxonomyError) && (
        <p className={styles.notice} role="alert">
          {t[(error ?? taxonomyError) as Message]}
        </p>
      )}
      <div className={styles.layout}>
        <div className={styles.sidebar}>
          <ReviewForm
            locale={locale}
            onAdded={(item) => changed(item, "submitted")}
          />
          <section
            className={styles.panel}
            aria-labelledby="review-list-heading"
          >
            <div className={styles.heading}>
              <h2 id="review-list-heading">{t.list}</h2>
              <button
                type="button"
                onClick={refresh}
                className={styles.refresh}
                title={t.reload}
                aria-label={t.reload}
              >
                ↻
              </button>
            </div>
            {items.length === 0 ? (
              <p className={styles.hint}>
                {loading ? t.loading : error ? null : t.empty}
              </p>
            ) : (
              <ul className={styles.list}>
                {items.map((item) => (
                  <li key={item.id}>
                    <button
                      className={styles.row}
                      type="button"
                      aria-pressed={item.id === selected?.id}
                      title={t.open}
                      onClick={() => setSelected(item.id)}
                    >
                      <span>{item.title || t.image}</span>
                      <span className={styles.badge} data-status={item.status}>
                        {t[item.status]}
                      </span>
                    </button>
                  </li>
                ))}
              </ul>
            )}
          </section>
        </div>
        {selected ? (
          <Evidence
            key={`${selected.id}-${selected.revision}`}
            item={selected}
            taxonomy={taxonomy}
            locale={locale}
            onChange={(item) => changed(item, "saved")}
            onConflict={() => {
              setNotice("conflict");
              refresh();
            }}
          />
        ) : (
          <section className={styles.placeholder} aria-label={t.inspect}>
            <div aria-hidden="true" className={styles.frame}>
              ⌗
            </div>
            <p>{t.pick}</p>
          </section>
        )}
      </div>
    </div>
  );
}
