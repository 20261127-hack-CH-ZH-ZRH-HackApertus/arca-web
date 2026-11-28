import type { Locale } from "@arca/photo-labels";
import type { PredictionReceipt } from "./predictionReceipt";
import styles from "./Review.module.css";

const copy = {
  en: {
    receipt: "Model used for this prediction",
    model: "Model",
    model_revision: "Base model revision",
    adapter_sha256: "Deployed adapter SHA-256",
    decode_image: "Image decoding",
    visual_probe: "Visual probe",
    apertus_classify: "Apertus classification",
  },
  es: {
    receipt: "Modelo usado en esta predicción",
    model: "Modelo",
    model_revision: "Revisión del modelo base",
    adapter_sha256: "SHA-256 del adaptador desplegado",
    decode_image: "Decodificación de la imagen",
    visual_probe: "Análisis visual",
    apertus_classify: "Clasificación con Apertus",
  },
  de: {
    receipt: "Modell für diese Vorhersage",
    model: "Modell",
    model_revision: "Revision des Basismodells",
    adapter_sha256: "SHA-256 des eingesetzten Adapters",
    decode_image: "Bilddekodierung",
    visual_probe: "Bildanalyse",
    apertus_classify: "Klassifizierung mit Apertus",
  },
  fr: {
    receipt: "Modèle utilisé pour cette prédiction",
    model: "Modèle",
    model_revision: "Révision du modèle de base",
    adapter_sha256: "SHA-256 de l’adaptateur déployé",
    decode_image: "Décodage de l’image",
    visual_probe: "Analyse visuelle",
    apertus_classify: "Classification avec Apertus",
  },
} as const;

export function ReceiptDetails({
  receipt,
  locale,
}: {
  receipt: PredictionReceipt | null;
  locale: Locale;
}) {
  if (!receipt) return null;
  const t = copy[locale];
  const duration = new Intl.NumberFormat(locale, {
    style: "unit",
    unit: "millisecond",
    unitDisplay: "short",
  });
  return (
    <details className={styles.history}>
      <summary>{t.receipt}</summary>
      <dl>
        {(["model", "model_revision", "adapter_sha256"] as const).map(
          (field) =>
            receipt[field] && (
              <div key={field}>
                <dt>{t[field]}</dt>
                <dd>
                  <code>{receipt[field]}</code>
                </dd>
              </div>
            ),
        )}
        {receipt.trace.map(({ step, duration_ms }, index) => (
          <div key={`${index}-${step}`}>
            <dt>{t[step]}</dt>
            <dd>{duration.format(duration_ms)}</dd>
          </div>
        ))}
      </dl>
    </details>
  );
}
