import assert from "node:assert/strict";
import { test } from "node:test";
import { renderToStaticMarkup } from "react-dom/server";
import { parsePredictionReceipt } from "./predictionReceipt";
import { ReceiptDetails } from "./ReceiptDetails";

const original = {
  model: "catalogue/oblique-live",
  trace: [{ step: "apertus_classify", duration_ms: 172 }],
};
const revision = "01234567ab".repeat(4);
const adapter = "abcdef0123456789".repeat(4);
const labels = {
  en: [
    "Base model revision",
    "Deployed adapter SHA-256",
    "Apertus classification",
  ],
  es: [
    "Revisión del modelo base",
    "SHA-256 del adaptador desplegado",
    "Clasificación con Apertus",
  ],
  de: [
    "Revision des Basismodells",
    "SHA-256 des eingesetzten Adapters",
    "Klassifizierung mit Apertus",
  ],
  fr: [
    "Révision du modèle de base",
    "SHA-256 de l’adaptateur déployé",
    "Classification avec Apertus",
  ],
} as const;

function render(raw: unknown, locale: keyof typeof labels = "en") {
  return renderToStaticMarkup(
    <ReceiptDetails receipt={parsePredictionReceipt(raw)} locale={locale} />,
  );
}

for (const locale of ["en", "es", "de", "fr"] as const) {
  test(`prediction evidence identifies only this review's deployed artifacts in ${locale}`, () => {
    const [baseLabel, adapterLabel, classify] = labels[locale];
    const legacy = render(original, locale);
    const elapsed = new Intl.NumberFormat(locale, {
      style: "unit",
      unit: "millisecond",
      unitDisplay: "short",
    }).format(172);
    assert.ok(legacy.includes(original.model));
    assert.ok(legacy.includes(classify));
    assert.ok(legacy.includes(elapsed));
    assert.ok(!legacy.includes(baseLabel) && !legacy.includes(adapterLabel));

    const base = render({ ...original, model_revision: revision }, locale);
    assert.ok(base.includes(baseLabel) && base.includes(revision));
    assert.ok(!base.includes(adapterLabel));

    const fresh = render(
      { ...original, model_revision: revision, adapter_sha256: adapter },
      locale,
    );
    for (const text of [
      original.model,
      baseLabel,
      revision,
      adapterLabel,
      adapter,
      classify,
    ]) {
      assert.ok(fresh.includes(text), text);
    }
  });
}

test("absent or malformed receipts omit the evidence panel", () => {
  for (const receipt of [
    null,
    undefined,
    { ...original, model: "" },
    { ...original, model_revision: revision.toUpperCase() },
    { ...original, model_revision: revision.slice(1) },
    { ...original, adapter_sha256: adapter },
    { ...original, model_revision: revision, adapter_sha256: null },
    { ...original, model_revision: revision, adapter_sha256: adapter.slice(1) },
    { ...original, trace: [] },
    { ...original, trace: Array(4).fill(original.trace[0]) },
    { ...original, trace: [{ step: "unknown", duration_ms: 10 }] },
    { ...original, trace: [{ step: "decode_image", duration_ms: -1 }] },
  ]) {
    assert.equal(parsePredictionReceipt(receipt), null);
    assert.equal(render(receipt), "");
  }
});
