import { deepEqual, equal, throws } from "node:assert/strict";
import { test } from "node:test";
import { readEvidence } from "./reports";

test("missing artifacts and zero scores remain distinct", () => {
  deepEqual(readEvidence({ dataset: null, benchmark: null, training: null }), {
    dataset: undefined,
    selection: undefined,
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
    baseRevision: undefined,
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

test("paired native adapters keep the frozen baseline, fit metadata and negative delta", () => {
  const arm = {
    macro_f1: 0.5,
    weighted_f1: 0.6,
    fit_images: 10,
    fit_seconds: 2,
    scored_cells: 4,
    adapter_sha256: "a".repeat(64),
    by_dimension: { perspective: { support: 4, macro_f1: 0.5 } },
  };
  const comparison = {
    kind: "paired_native_holdout",
    model: "swiss-ai/Apertus-v1.5-8B",
    device: "cuda",
    frozen_macro_f1: 0.1,
    split: {
      holdout_images: 4,
      holdout_products: 3,
      holdout_ids_sha256: "e".repeat(64),
    },
    arms: {
      original: arm,
      augmented: {
        ...arm,
        fit_images: 12,
        fit_seconds: 3,
        macro_f1: 0.45,
        adapter_sha256: "b".repeat(64),
      },
    },
  };
  const { studies, training } = readEvidence({
    dataset: null,
    benchmark: null,
    training: {
      model: comparison.model,
      scope: "training_holdout",
      revision: arm.adapter_sha256,
      base_revision: "f".repeat(40),
      comparison,
    },
  });
  const study = studies[0];
  equal(study.kind, "native");
  equal(study.augmented < study.original, true);
  equal(study.frozen, 0.1);
  equal(study.dimensions[0].support, 4);
  equal(study.originalFit, 10);
  equal(study.augmentedFit, 12);
  equal(study.augmentedFitSeconds, 3);
  equal(study.originalAdapter, training?.revision);
  equal(study.augmentedAdapter, "b".repeat(64));
  equal(training?.baseRevision, "f".repeat(40));
  equal(
    readEvidence({ dataset: null, benchmark: comparison, training: null })
      .studies.length,
    0,
  );
});

test("ridge pilot selection and extended cohorts are independent of the Adam pair", () => {
  const metrics = {
    macro_f1: 0.6,
    weighted_f1: 0.7,
    scored_cells: 7,
    by_dimension: { subject: { support: 5, macro_f1: 0.6, weighted_f1: 0.7 } },
  };
  const selection = {
    model: "swiss-ai/Apertus-v1.5-8B",
    method: "native_apertus_class_weighted_ridge",
    adapter_sha256: "a".repeat(64),
    source_revision: "e".repeat(40),
    fit_images: 10,
    holdout_images: 5,
    holdout_products: 3,
    selection: { winner: { ridge: 0.03, balance: 0 } },
    frozen: { ...metrics, macro_f1: 0.1 },
    fitted: metrics,
    evaluation: {
      source_revision: "c".repeat(40),
      full_holdout: { ...metrics, images: 20, products: 15 },
      excluding_pilot: { ...metrics, macro_f1: 0.4, images: 14, products: 12 },
    },
  };
  const envelope = {
    dataset: null,
    benchmark: null,
    training: null,
    selection,
  };
  const result = readEvidence(envelope);
  equal(result.studies.length, 0);
  equal(result.selection?.winner.balance, 0);
  equal(result.selection?.fitted.macro, 0.6);
  equal(result.selection?.frozen.macro, 0.1);
  equal(result.selection?.dimensions[0]?.support, 5);
  equal(result.selection?.evaluation?.full.images, 20);
  equal(result.selection?.evaluation?.excludingPilot.macro, 0.4);
  equal(result.selection?.sourceRevision, selection.source_revision);
  equal(
    result.selection?.evaluation?.sourceRevision,
    selection.evaluation.source_revision,
  );
  equal(
    readEvidence({ ...envelope, selection: { ...selection, evaluation: null } })
      .selection?.fitted.macro,
    0.6,
  );
  equal(
    readEvidence({ ...envelope, selection: { ...selection, evaluation: null } })
      .selection?.evaluation,
    undefined,
  );
  equal(
    readEvidence({ ...envelope, selection: { ...selection, method: "other" } })
      .selection,
    undefined,
  );
});

function selectionFixture() {
  const metric = {
    macro_f1: 0.65,
    weighted_f1: 0.8,
    scored_cells: 10,
    by_dimension: {},
  };
  const base = { ...metric, fit_images: 20, adapter_sha256: "a".repeat(64) };
  const candidate = { ...base, fit_images: 21, adapter_sha256: "b".repeat(64) };
  const pair = {
    source_revision: "c".repeat(40),
    protocol_sha256: "d".repeat(64),
    checkpoint_sha256: "e".repeat(64),
    holdout_ids_sha256: "f".repeat(64),
    holdout_products: 6,
    holdout_images: 10,
    baseline: base,
    candidate,
    candidate_minus_baseline: { macro_f1: 0, weighted_f1: 0 },
    macro_f1_bootstrap: {
      unit: "product",
      scored_replicates: 1000,
      percentile_95_interval: [-0.01, 0.02],
    },
  };
  const receipt = {
    competition: "hackapertus-galaxus",
    scope: "public_dev",
    submission_id: 5,
    public_images: 50,
    public_score: 0,
    private_score: null,
    fit_images: 21,
    adapter_sha256: candidate.adapter_sha256,
    predictions_sha256: "4".repeat(64),
    model_source_revision: pair.source_revision,
    source_revision: "2".repeat(40),
  };
  const selected = {
    model: "Apertus",
    method: "native_apertus_class_weighted_ridge",
    frozen: metric,
    fitted: metric,
    fit_images: 20,
    holdout_images: 10,
    holdout_products: 6,
    adapter_sha256: base.adapter_sha256,
    checkpoint_sha256: pair.checkpoint_sha256,
    source_revision: "1".repeat(40),
    comparisons: [pair],
    submission: receipt,
  };
  return { selected, receipt, pair };
}

function parse(input: unknown) {
  return readEvidence({
    dataset: null,
    training: null,
    benchmark: null,
    selection: input,
  }).selection;
}

test("product-paired intervals preserve their sign and the Kaggle receipt identifies a measured adapter", () => {
  const { selected, receipt, pair } = selectionFixture();
  deepEqual(parse(selected)?.comparisons[0].interval, [-0.01, 0.02]);
  equal(parse(selected)?.submission?.publicScore, 0);
  equal(parse(selected)?.submission?.privateWithheld, true);
  equal(
    parse({
      ...selected,
      submission: { ...receipt, model_source_revision: "3".repeat(40) },
    })?.submission,
    undefined,
  );
  equal(
    parse({ ...selected, submission: { ...receipt, fit_images: 20 } })
      ?.submission,
    undefined,
  );
  equal(
    parse({
      ...selected,
      submission: { ...receipt, adapter_sha256: "9".repeat(64) },
    })?.submission,
    undefined,
  );
  equal(parse({ ...selected, comparisons: null })?.comparisons.length, 0);
  equal(parse({ ...selected, comparisons: null })?.submission, undefined);
  equal(
    parse({
      ...selected,
      comparisons: [{ ...pair, macro_f1_bootstrap: { unit: "image" } }],
    })?.comparisons.length,
    0,
  );
});

test("the selected all-training receipt carries its own identity and its separately measured parent", () => {
  const { selected, receipt, pair } = selectionFixture();
  const refit = {
    method: "native_apertus_locked_all_training_ridge",
    source_revision: "6".repeat(40),
    checkpoint_sha256: pair.checkpoint_sha256,
    adapter_sha256: "7".repeat(64),
    source_selection_adapter_sha256: pair.candidate.adapter_sha256,
    fit_images: 31,
    fit_products: 14,
    production_holdout_score: null,
  };
  const submission = {
    ...receipt,
    model_source_revision: refit.source_revision,
    adapter_sha256: refit.adapter_sha256,
    fit_images: refit.fit_images,
  };
  const full = { ...selected, refit, submission };
  const published = parse(full)?.submission;
  equal(published?.fit, 31);
  equal(published?.publicScore, receipt.public_score);
  equal(published?.refit?.products, 14);
  deepEqual(published?.refit?.parent, {
    fit: 21,
    adapter: pair.candidate.adapter_sha256,
    macro: pair.candidate.macro_f1,
    holdoutImages: pair.holdout_images,
    holdoutProducts: pair.holdout_products,
    sourceRevision: pair.source_revision,
  });
  for (const invalid of [
    { ...full, comparisons: [] },
    { ...full, refit: null },
    { ...full, refit: { ...refit, production_holdout_score: 0.9 } },
    { ...full, checkpoint_sha256: "1".repeat(64) },
    {
      ...full,
      refit: { ...refit, fit_images: 32 },
      submission: { ...submission, fit_images: 32 },
    },
    { ...full, refit: { ...refit, checkpoint_sha256: "8".repeat(64) } },
    {
      ...full,
      refit: { ...refit, source_selection_adapter_sha256: "0".repeat(64) },
    },
    {
      ...full,
      submission: { ...submission, model_source_revision: "9".repeat(40) },
    },
    { ...full, submission: { ...submission, fit_images: 32 } },
    { ...full, submission: { ...submission, adapter_sha256: "8".repeat(64) } },
  ]) {
    equal(parse(invalid)?.submission, undefined);
  }
  equal(parse({ ...full, submission: receipt })?.submission?.refit, undefined);
});

test("a released private score and standing require a complete final receipt", () => {
  const { selected, receipt } = selectionFixture();
  const final = {
    source_revision: "6".repeat(40),
    receipt_sha256: "7".repeat(64),
    observed_at: 1_700_000_000,
    rank: 7,
    ranked_teams: 7,
    private_images: 51,
  };
  const privateResult = (privateScore: unknown, finalResult?: unknown) =>
    parse({
      ...selected,
      submission: {
        ...receipt,
        private_score: privateScore,
        final_result: finalResult,
      },
    })?.submission;
  const released = privateResult(0, final);
  deepEqual(released?.finalResult, {
    score: 0,
    sourceRevision: final.source_revision,
    receiptHash: final.receipt_sha256,
    observedAt: final.observed_at,
    rank: final.rank,
    rankedTeams: final.ranked_teams,
    privateImages: final.private_images,
  });
  equal(released?.privateWithheld, false);
  equal(released?.publicScore, receipt.public_score);
  equal(privateResult(null)?.finalResult, undefined);
  equal(privateResult(null)?.privateWithheld, true);
  for (const invalid of [
    privateResult(null, final),
    privateResult(undefined),
    privateResult(0.7),
    privateResult(1.1, final),
    privateResult(0.7, { ...final, rank: 8 }),
    privateResult(0.7, { ...final, observed_at: 0 }),
    privateResult(0.7, { ...final, observed_at: Number.MAX_SAFE_INTEGER }),
    privateResult(0.7, { ...final, private_images: 0 }),
    privateResult(0.7, { ...final, source_revision: "bad" }),
    privateResult(0.7, { ...final, receipt_sha256: "" }),
  ]) {
    equal(invalid?.publicScore, receipt.public_score);
    equal(invalid?.finalResult, undefined);
    equal(invalid?.privateWithheld, false);
  }
});
