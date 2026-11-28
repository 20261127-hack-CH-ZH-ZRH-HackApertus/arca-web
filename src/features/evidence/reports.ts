export const dimensions = [
  "subject",
  "background",
  "perspective",
  "individuals",
  "text_classification",
  "text_language",
] as const;

export type Dimension = (typeof dimensions)[number];
export type Section =
  | "dataset"
  | "training"
  | "benchmark"
  | "architecture"
  | "findings";
type ObjectValue = Record<string, unknown>;

function object(value: unknown): ObjectValue {
  return value !== null && typeof value === "object" && !Array.isArray(value)
    ? (value as ObjectValue)
    : {};
}

function number(value: unknown): number | undefined {
  return typeof value === "number" && Number.isFinite(value)
    ? value
    : undefined;
}

function count(value: unknown) {
  const n = number(value);
  return n !== undefined && Number.isSafeInteger(n) && n >= 0 ? n : undefined;
}

function score(value: unknown) {
  const n = number(value);
  return n !== undefined && n >= 0 && n <= 1 ? n : undefined;
}

function string(value: unknown) {
  return typeof value === "string" && value.length > 0 ? value : undefined;
}

function labelCounts(value: unknown) {
  return Object.entries(object(value)).flatMap(([label, v]) => {
    const n = count(v);
    return n === undefined ? [] : [{ label, count: n }];
  });
}

function counts<const K extends string>(o: ObjectValue, keys: readonly K[]) {
  return Object.fromEntries(keys.map((key) => [key, count(o[key])])) as Record<
    K,
    number | undefined
  >;
}

function classes(data: unknown) {
  const entry = object(data);
  const original = object(entry.original_support);
  const augmented = object(entry.derived_support);
  if (!Array.isArray(entry.classes)) return [];
  return entry.classes.flatMap((label: unknown) =>
    typeof label === "string"
      ? [
          {
            label,
            original: count(original[label]),
            augmented: count(augmented[label]),
          },
        ]
      : [],
  );
}

function associations(input: unknown) {
  if (!Array.isArray(input)) return [];
  return input.flatMap((value) => {
    const row = object(value);
    const from = dimensions.find((d) => d === row.from_field);
    const to = dimensions.find((d) => d === row.to_field);
    const fromLabel = string(row.from_label);
    const toLabel = string(row.to_label);
    const support = count(row.support);
    const confidence = score(row.confidence);
    const lift = number(row.lift);
    return from &&
      to &&
      fromLabel &&
      toLabel &&
      support !== undefined &&
      confidence !== undefined &&
      lift !== undefined
      ? [{ from, fromLabel, to, toLabel, support, confidence, lift }]
      : [];
  });
}

function datasetReport(input: unknown) {
  const report = object(input);
  if (report.schema !== "arca.dataset-comparison.v1") return undefined;
  const source = object(report.source);
  const split = object(report.split);
  const derived = object(report.derived);
  const ontology = object(report.ontology);
  const definitions = object(ontology.dimensions);
  return {
    schema: report.schema,
    source: counts(source, [
      "train_images",
      "train_products",
      "dev_images",
      "dev_products",
      "supervised_cells",
    ]),
    split: counts(split, [
      "fit_images",
      "fit_products",
      "holdout_images",
      "holdout_products",
      "holdout_supervised_cells",
      "excluded_fit_duplicates",
    ]),
    derived: {
      ...counts(derived, [
        "fit_images",
        "fit_products",
        "original_images",
        "generated_images",
        "eligible_images",
        "supervised_cells",
      ]),
      transform: string(derived.transform),
      generatedByLabel: labelCounts(derived.generated_by_source_label),
    },
    ontology: dimensions.map((dimension) => ({
      dimension,
      classes: classes(definitions[dimension]),
    })),
    associations: associations(ontology.associations),
  };
}

export interface Comparison {
  kind: "metadata" | "visual" | "native";
  method?: string;
  device?: string;
  original: number;
  augmented: number;
  originalWeighted?: number;
  augmentedWeighted?: number;
  originalFit?: number;
  augmentedFit?: number;
  holdout?: number;
  products?: number;
  scored?: number;
  fingerprint?: string;
  frozen?: number;
  originalAdapter?: string;
  augmentedAdapter?: string;
  originalFitSeconds?: number;
  augmentedFitSeconds?: number;
  dimensions: {
    dimension: Dimension;
    original: number;
    augmented: number;
    support?: number;
  }[];
}

function metadataComparison(input: unknown): Comparison | undefined {
  const dataset = object(input);
  if (dataset.schema !== "arca.dataset-comparison.v1") return undefined;
  const b = object(dataset.benchmark);
  const original = score(b.original);
  const augmented = score(b.augmented);
  if (
    b.metric !== "mean_macro_f1" ||
    original === undefined ||
    augmented === undefined
  )
    return undefined;
  const byDimension = object(b.by_dimension);
  return {
    kind: "metadata",
    method: string(b.method),
    original,
    augmented,
    originalFit: count(object(dataset.split).fit_images),
    augmentedFit: count(object(dataset.derived).fit_images),
    holdout: count(b.holdout_images),
    products: count(object(dataset.split).holdout_products),
    scored: count(b.scored_cells),
    dimensions: dimensions.flatMap((dimension) => {
      const row = object(byDimension[dimension]);
      const a = score(row.original);
      const b = score(row.augmented);
      return a !== undefined && b !== undefined
        ? [{ dimension, original: a, augmented: b }]
        : [];
    }),
  };
}

function modelComparison(
  input: unknown,
  kind: "native" | "visual",
): Comparison | undefined {
  const probe = object(input);
  if (
    kind === "visual" &&
    (probe.kind !== "paired_visual_probe" ||
      probe.stage !== "visual_evidence_only")
  )
    return undefined;
  if (kind === "native" && probe.kind !== "paired_native_holdout")
    return undefined;
  const arms = object(probe.arms);
  const a = object(arms.original);
  const b = object(arms.augmented);
  const original = score(a.macro_f1);
  const augmented = score(b.macro_f1);
  if (original === undefined || augmented === undefined) return undefined;
  const split = object(probe.split);
  const aDim = object(a.by_dimension);
  const bDim = object(b.by_dimension);
  return {
    kind,
    method: string(probe.model),
    device: string(probe.device),
    original,
    augmented,
    originalWeighted: score(a.weighted_f1),
    augmentedWeighted: score(b.weighted_f1),
    originalFit: count(a.fit_images),
    augmentedFit: count(b.fit_images),
    holdout: count(split.holdout_images),
    products: count(split.holdout_products),
    scored: count(a.scored_cells),
    fingerprint: string(split.holdout_ids_sha256),
    frozen: score(probe.frozen_macro_f1),
    originalAdapter: string(a.adapter_sha256),
    augmentedAdapter: string(b.adapter_sha256),
    originalFitSeconds: number(a.fit_seconds),
    augmentedFitSeconds: number(b.fit_seconds),
    dimensions: dimensions.flatMap((dimension) => {
      const first = object(aDim[dimension]);
      const second = object(bDim[dimension]);
      const av = score(first.macro_f1);
      const bv = score(second.macro_f1);
      return av !== undefined && bv !== undefined
        ? [
            {
              dimension,
              original: av,
              augmented: bv,
              support: count(first.support),
            },
          ]
        : [];
    }),
  };
}

function trainingReport(input: unknown) {
  const t = object(input);
  const model = string(t.model);
  if (!model || t.scope !== "training_holdout") return undefined;
  const byHead = object(t.per_head_macro_f1);
  return {
    model,
    revision: string(t.revision),
    baseRevision: string(t.base_revision),
    device: string(t.device),
    mean: score(t.mean_macro_f1),
    fitImages: count(t.fit_images),
    holdoutImages: count(t.validation_images),
    holdoutProducts: count(t.validation_products),
    fitSeconds: number(t.fit_seconds),
    evaluationSeconds: number(t.evaluation_seconds),
    dimensions: dimensions.flatMap((dimension) => {
      const value = score(byHead[dimension]);
      return value === undefined ? [] : [{ dimension, score: value }];
    }),
  };
}

function scoring(input: unknown) {
  const row = object(input);
  const macro = score(row.macro_f1);
  const weighted = score(row.weighted_f1);
  const scored = count(row.scored_cells);
  if (macro === undefined || weighted === undefined || scored === undefined)
    return undefined;
  return { macro, weighted, scored };
}

function scoredCohort(input: unknown) {
  const row = object(input);
  const scores = scoring(input);
  const images = count(row.images);
  const products = count(row.products);
  if (!scores || images === undefined || products === undefined)
    return undefined;
  return { ...scores, images, products };
}

function scoresByDimension(input: unknown) {
  const byDimension = object(input);
  return dimensions.flatMap((dimension) => {
    const row = object(byDimension[dimension]);
    const macro = score(row.macro_f1);
    const weighted = score(row.weighted_f1);
    const support = count(row.support);
    return macro !== undefined &&
      weighted !== undefined &&
      support !== undefined
      ? [{ dimension, support, macro, weighted }]
      : [];
  });
}

function hex(value: unknown, length: 40 | 64) {
  return typeof value === "string" &&
    value.length === length &&
    /^[0-9a-f]+$/.test(value)
    ? value
    : undefined;
}

function ridgeArm(input: unknown) {
  const row = object(input);
  const scores = scoring(row);
  const fit = count(row.fit_images);
  const adapter = hex(row.adapter_sha256, 64);
  if (!scores || !fit || !adapter) return undefined;
  return {
    ...scores,
    fit,
    adapter,
    dimensions: scoresByDimension(row.by_dimension),
  };
}

function ridgeComparison(input: unknown) {
  const row = object(input);
  const sourceRevision = hex(row.source_revision, 40);
  const checkpoint = hex(row.checkpoint_sha256, 64);
  const protocol = hex(row.protocol_sha256, 64);
  const fingerprint = hex(row.holdout_ids_sha256, 64);
  const baseline = ridgeArm(row.baseline);
  const candidate = ridgeArm(row.candidate);
  const images = count(row.holdout_images);
  const products = count(row.holdout_products);
  const changes = object(row.candidate_minus_baseline);
  const macroDelta = number(changes.macro_f1);
  const weightedDelta = number(changes.weighted_f1);
  const bootstrap = object(row.macro_f1_bootstrap);
  const replicates = count(bootstrap.scored_replicates);
  const interval = bootstrap.percentile_95_interval;
  if (
    !sourceRevision ||
    !checkpoint ||
    !protocol ||
    !fingerprint ||
    !baseline ||
    !candidate ||
    !images ||
    !products ||
    macroDelta === undefined ||
    weightedDelta === undefined ||
    bootstrap.unit !== "product" ||
    !replicates ||
    !Array.isArray(interval) ||
    interval.length !== 2 ||
    number(interval[0]) === undefined ||
    number(interval[1]) === undefined ||
    interval[0] > interval[1]
  )
    return undefined;
  return {
    sourceRevision,
    checkpoint,
    protocol,
    fingerprint,
    baseline,
    candidate,
    images,
    products,
    macroDelta,
    weightedDelta,
    replicates,
    interval: [interval[0] as number, interval[1] as number] as [
      number,
      number,
    ],
  };
}
export type RidgeComparison = NonNullable<ReturnType<typeof ridgeComparison>>;

function lockedRefit(
  input: unknown,
  comparisons: RidgeComparison[],
  pilotAdapter: string | undefined,
  pilotCheckpoint: string | undefined,
) {
  const row = object(input);
  const sourceRevision = hex(row.source_revision, 40);
  const checkpoint = hex(row.checkpoint_sha256, 64);
  const adapter = hex(row.adapter_sha256, 64);
  const parentAdapter = hex(row.source_selection_adapter_sha256, 64);
  const fit = count(row.fit_images);
  const products = count(row.fit_products);
  const pair = comparisons.find(
    (pair) =>
      pair.checkpoint === checkpoint &&
      pair.candidate.adapter === parentAdapter &&
      pair.candidate.fit + pair.images === fit,
  );
  if (
    row.method !== "native_apertus_locked_all_training_ridge" ||
    row.production_holdout_score !== null ||
    !sourceRevision ||
    !checkpoint ||
    checkpoint !== pilotCheckpoint ||
    !adapter ||
    adapter === pilotAdapter ||
    comparisons.some((pair) => pair.candidate.adapter === adapter) ||
    !pair ||
    !fit ||
    !products ||
    products > fit
  )
    return undefined;
  return {
    sourceRevision,
    checkpoint,
    adapter,
    fit,
    products,
    parent: {
      fit: pair.candidate.fit,
      adapter: pair.candidate.adapter,
      macro: pair.candidate.macro,
      holdoutImages: pair.images,
      holdoutProducts: pair.products,
      sourceRevision: pair.sourceRevision,
    },
  };
}

function privateFinal(input: unknown, privateScore: unknown) {
  const result = object(input);
  const value = score(privateScore);
  const sourceRevision = hex(result.source_revision, 40);
  const receiptHash = hex(result.receipt_sha256, 64);
  const observedAt = count(result.observed_at);
  const rank = count(result.rank);
  const rankedTeams = count(result.ranked_teams);
  const privateImages = count(result.private_images);
  if (
    value === undefined ||
    !sourceRevision ||
    !receiptHash ||
    !observedAt ||
    !Number.isFinite(new Date(observedAt * 1000).getTime()) ||
    !rank ||
    !rankedTeams ||
    rank > rankedTeams ||
    !privateImages
  )
    return undefined;
  return {
    score: value,
    sourceRevision,
    receiptHash,
    observedAt,
    rank,
    rankedTeams,
    privateImages,
  };
}

function submissionReceipt(
  input: unknown,
  measuredArms: {
    fit: number;
    adapter: string | undefined;
    sourceRevision: string | undefined;
  }[],
  refit: ReturnType<typeof lockedRefit>,
) {
  const item = object(input);
  const adapter = hex(item.adapter_sha256, 64);
  const fit = count(item.fit_images);
  const id = count(item.submission_id);
  const publicScore = score(item.public_score);
  const publicImages = count(item.public_images);
  const predictions = hex(item.predictions_sha256, 64);
  const modelSource = hex(item.model_source_revision, 40);
  const evidenceSource = hex(item.source_revision, 40);
  const submittedRefit =
    refit &&
    refit.adapter === adapter &&
    refit.fit === fit &&
    refit.sourceRevision === modelSource
      ? refit
      : undefined;
  if (
    item.competition !== "hackapertus-galaxus" ||
    item.scope !== "public_dev" ||
    !adapter ||
    !fit ||
    !id ||
    !publicImages ||
    publicScore === undefined ||
    !predictions ||
    !modelSource ||
    !evidenceSource ||
    (!submittedRefit &&
      !measuredArms.some(
        (arm) =>
          arm.fit === fit &&
          arm.adapter === adapter &&
          arm.sourceRevision === modelSource,
      ))
  )
    return undefined;
  return {
    id,
    fit,
    adapter,
    publicImages,
    publicScore,
    predictions,
    modelSource,
    evidenceSource,
    refit: submittedRefit,
    finalResult: privateFinal(item.final_result, item.private_score),
    privateWithheld:
      item.private_score === null &&
      (item.final_result === undefined || item.final_result === null),
  };
}

function selectionReport(input: unknown) {
  const raw = object(input);
  const model = string(raw.model);
  if (!model || raw.method !== "native_apertus_class_weighted_ridge")
    return undefined;
  const frozen = scoring(raw.frozen);
  const fitted = scoring(raw.fitted);
  const fitImages = count(raw.fit_images);
  const holdoutImages = count(raw.holdout_images);
  const holdoutProducts = count(raw.holdout_products);
  if (
    !frozen ||
    !fitted ||
    fitImages === undefined ||
    holdoutImages === undefined ||
    holdoutProducts === undefined
  )
    return undefined;

  const selection = object(raw.selection);
  const winner = object(selection.winner);
  const adapter = hex(raw.adapter_sha256, 64);
  const sourceRevision = hex(raw.source_revision, 40);
  const checkpoint = hex(raw.checkpoint_sha256, 64);
  const comparisons = Array.isArray(raw.comparisons)
    ? raw.comparisons
        .map(ridgeComparison)
        .filter((pair): pair is RidgeComparison => pair !== undefined)
    : [];
  const measuredArms = [
    { fit: fitImages, adapter, sourceRevision },
    ...comparisons.map((pair) => ({
      fit: pair.candidate.fit,
      adapter: pair.candidate.adapter,
      sourceRevision: pair.sourceRevision,
    })),
  ];
  const evaluation = object(raw.evaluation);
  const full = scoredCohort(evaluation.full_holdout);
  const excludingPilot = scoredCohort(evaluation.excluding_pilot);
  const refit = lockedRefit(raw.refit, comparisons, adapter, checkpoint);
  return {
    model,
    method: raw.method,
    sourceRevision,
    checkpoint,
    adapter,
    comparisons,
    refit,
    submission: submissionReceipt(raw.submission, measuredArms, refit),
    fingerprint: string(raw.holdout_ids_sha256),
    fitImages,
    holdoutImages,
    holdoutProducts,
    winner: {
      ridge: number(winner.ridge),
      balance: number(winner.balance),
      macro: score(winner.macro_f1),
      innerFit: count(selection.inner_fit_rows),
      innerValidation: count(selection.inner_validation_rows),
    },
    frozen,
    fitted,
    dimensions: scoresByDimension(object(raw.fitted).by_dimension),
    evaluation:
      full && excludingPilot
        ? {
            full,
            excludingPilot,
            sourceRevision: string(evaluation.source_revision),
          }
        : undefined,
  };
}

export function readEvidence(input: unknown) {
  const envelope = object(input);
  if (
    !(
      "dataset" in envelope &&
      "benchmark" in envelope &&
      "training" in envelope
    )
  ) {
    throw new Error("Invalid evidence envelope");
  }
  const dataset = datasetReport(envelope.dataset);
  const metadata = metadataComparison(envelope.dataset);
  const visual = modelComparison(envelope.benchmark, "visual");
  const training = trainingReport(envelope.training);
  const native =
    training && modelComparison(object(envelope.training).comparison, "native");
  return {
    dataset,
    training,
    selection: selectionReport(envelope.selection),
    studies: [native, metadata, visual].filter(
      (study): study is Comparison => study !== undefined,
    ),
  };
}

export type Reports = ReturnType<typeof readEvidence>;
export type Dataset = NonNullable<Reports["dataset"]>;
export type Training = NonNullable<Reports["training"]>;
export type Selection = NonNullable<Reports["selection"]>;
