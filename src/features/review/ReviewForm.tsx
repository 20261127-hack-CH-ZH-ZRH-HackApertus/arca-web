import type { Locale } from "@arca/photo-labels";
import { type FormEvent, useState } from "react";
import { ReviewError, type ReviewItem, uploadImage } from "./api";
import { copy, errorMessage, type Message } from "./copy";
import styles from "./Review.module.css";
export function ReviewForm({
  locale,
  onAdded,
}: {
  locale: Locale;
  onAdded: (item: ReviewItem) => void;
}) {
  const t = copy[locale];
  const [sending, setSending] = useState(false);
  const [error, setError] = useState<Message | null>(null);

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const form = event.currentTarget;
    const fields = new FormData(form);
    const file = fields.get("photo");
    const title = String(fields.get("title") || "").trim();
    if (
      !(file instanceof File) ||
      !["image/png", "image/jpeg"].includes(file.type) ||
      !file.size ||
      file.size > 5 * 1024 * 1024
    ) {
      setError("invalidFile");
      return;
    }
    if (Array.from(title).length > 160) {
      setError("invalidTitle");
      return;
    }
    await send(() => uploadImage(file, title), form);
  }

  async function sample() {
    const response = await fetch("/catalogue/sample.jpg");
    if (!response.ok) throw new Error("Sample image unavailable");
    const blob = await response.blob();
    return uploadImage(
      new File([blob], "fujifilm-x-e4.jpg", { type: "image/jpeg" }),
      "Fujifilm X-E4",
    );
  }

  async function send(
    operation: () => Promise<ReviewItem>,
    form?: HTMLFormElement,
  ) {
    setSending(true);
    setError(null);
    try {
      const item = await operation();
      form?.reset();
      onAdded(item);
    } catch (e) {
      const code = e instanceof ReviewError ? e.status : 0;
      setError(
        errorMessage(
          e,
          code === 429
            ? "full"
            : code === 413 || code === 415
              ? "invalidFile"
              : "uploadFailed",
        ),
      );
    } finally {
      setSending(false);
    }
  }

  return (
    <section className={styles.panel} aria-labelledby="review-upload-heading">
      <h2 id="review-upload-heading">{t.upload}</h2>
      <form onSubmit={submit} className={styles.form} aria-busy={sending}>
        <label>
          {t.file}
          <input
            name="photo"
            type="file"
            accept="image/jpeg,image/png"
            required
            aria-describedby="review-file-help"
            disabled={sending}
          />
        </label>
        <p id="review-file-help" className={styles.hint}>
          {t.uploadHelp}
        </p>
        <label>
          {t.title}
          <input
            name="title"
            type="text"
            placeholder={t.titlePlaceholder}
            disabled={sending}
          />
        </label>
        <div className={styles.actions}>
          <button className={styles.primary} type="submit" disabled={sending}>
            {sending ? t.adding : t.add}
          </button>
          <button
            className={styles.secondary}
            type="button"
            disabled={sending}
            onClick={() => void send(sample)}
          >
            {t.sample}
          </button>
        </div>
        <a
          className={styles.credit}
          href="/catalogue/attribution.txt"
          target="_blank"
          rel="noopener noreferrer"
        >
          {t.attribution}
        </a>
        {error && (
          <p className={styles.notice} role="alert">
            {t[error]}
          </p>
        )}
      </form>
    </section>
  );
}
