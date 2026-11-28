import { deepEqual, equal, throws } from "node:assert/strict";
import { test } from "node:test";
import { readEvidence } from "./reports";

test("missing artifacts and zero scores remain distinct", () => {
  deepEqual(readEvidence({ dataset: null, benchmark: null, training: null }), {
    dataset: undefined,
    training: undefined,
    studies: [],
  });
  throws(() => readEvidence({}));
  const raw = {
    kind: "paired_visual_probe",
    stage: "visual_evidence_only",
    arms: {
      original: {
        macro_f1: 0,
        by_dimension: { perspective: { macro_f1: 0, support: 2 } },
      },
      augmented: {
        macro_f1: 0.5,
        by_dimension: { perspective: { macro_f1: 0.5 } },
      },
    },
  };
  const { studies, training } = readEvidence({
    dataset: null,
    benchmark: raw,
    training: raw,
  });
  equal(training, undefined);
  equal(studies[0].original, 0);
  deepEqual(studies[0].dimensions, [
    { dimension: "perspective", original: 0, augmented: 0.5, support: 2 },
  ]);
});

test("separate cohorts, invalid scores and individual ontology counts", () => {
  const dataset = {
    schema: "arca.dataset-comparison.v1",
    ontology: {
      dimensions: {
        subject: {
          classes: ["sample"],
          original_support: { sample: 0 },
          derived_support: { sample: 5 },
        },
      },
    },
    benchmark: {
      metric: "mean_macro_f1",
      original: 0.2,
      augmented: 0.3,
      holdout_images: 300,
    },
  };
  const benchmark = {
    kind: "paired_visual_probe",
    stage: "visual_evidence_only",
    split: { holdout_images: 20 },
    arms: { original: { macro_f1: 0.15 }, augmented: { macro_f1: 0.45 } },
  };
  const { studies, dataset: parsed } = readEvidence({
    dataset,
    benchmark,
    training: null,
  });
  deepEqual(
    studies.map((s) => [s.kind, s.holdout]),
    [
      ["metadata", 300],
      ["visual", 20],
    ],
  );
  deepEqual(parsed?.ontology[0].classes, [
    { label: "sample", original: 0, augmented: 5 },
  ]);
  dataset.benchmark.augmented = 7;
  equal(readEvidence({ dataset, benchmark, training: null }).studies.length, 1);
});

test("native training reads the public training_holdout projection without a kind tag", () => {
  const native = {
    model: "swiss-ai/Apertus-v1.5-8B",
    revision: "f".repeat(40),
    scope: "training_holdout",
    device: "cuda",
    fit_images: 10,
    validation_images: 4,
    validation_products: 3,
    mean_macro_f1: 0.5,
    per_head_macro_f1: {
      subject: 1,
      background: 0,
      perspective: null,
      individuals: null,
      text_classification: null,
      text_language: null,
    },
    fit_seconds: 2.25,
    evaluation_seconds: null,
  };
  const result = readEvidence({
    dataset: null,
    benchmark: null,
    training: native,
  });
  deepEqual(result.training, {
    model: native.model,
    revision: native.revision,
    device: native.device,
    fitImages: 10,
    holdoutImages: 4,
    holdoutProducts: 3,
    mean: 0.5,
    fitSeconds: 2.25,
    evaluationSeconds: undefined,
    dimensions: [
      { dimension: "subject", score: 1 },
      { dimension: "background", score: 0 },
    ],
  });
  equal(result.studies.length, 0);
  equal(
    readEvidence({
      dataset: null,
      benchmark: null,
      training: { ...native, evaluation_seconds: 0 },
    }).training?.evaluationSeconds,
    0,
  );
});
