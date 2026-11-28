import type { ReactNode } from "react";
import type { Locale } from "./copy";
import styles from "./Evidence.module.css";

export function Panel({
  title,
  description,
  children,
}: {
  title: string;
  description?: string;
  children: ReactNode;
}) {
  return (
    <section className={styles.panel}>
      <header>
        <h2>{title}</h2>
        {description && <p className={styles.subtle}>{description}</p>}
      </header>
      {children}
    </section>
  );
}

export function Metrics({
  items,
  locale,
}: {
  items: { label: string; value?: string | number; testId?: string }[];
  locale: Locale;
}) {
  const format = new Intl.NumberFormat(locale, { maximumFractionDigits: 4 });
  return (
    <dl className={styles.metrics}>
      {items.map((item) => (
        <div key={item.label}>
          <dt>{item.label}</dt>
          <dd data-testid={item.testId}>
            {typeof item.value === "number"
              ? format.format(item.value)
              : (item.value ?? "—")}
          </dd>
        </div>
      ))}
    </dl>
  );
}
