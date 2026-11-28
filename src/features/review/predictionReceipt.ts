const steps = ["decode_image", "visual_probe", "apertus_classify"] as const;
type Step = (typeof steps)[number];

export type PredictionReceipt = {
  model: string;
  trace: { step: Step; duration_ms: number }[];
  model_revision?: string;
  adapter_sha256?: string;
};

function record(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

function parseStep(value: unknown) {
  if (
    !record(value) ||
    !steps.some((step) => step === value.step) ||
    typeof value.duration_ms !== "number" ||
    !Number.isSafeInteger(value.duration_ms) ||
    value.duration_ms < 0 ||
    value.duration_ms > 600_000
  )
    return null;
  return { step: value.step as Step, duration_ms: value.duration_ms };
}

export function parsePredictionReceipt(
  value: unknown,
): PredictionReceipt | null {
  if (
    !record(value) ||
    typeof value.model !== "string" ||
    !/^[a-zA-Z0-9._/:-]{1,256}$/.test(value.model) ||
    !Array.isArray(value.trace) ||
    value.trace.length === 0 ||
    value.trace.length > 3
  )
    return null;

  const { model_revision, adapter_sha256 } = value;
  if (
    model_revision !== undefined &&
    (typeof model_revision !== "string" ||
      !/^[a-f0-9]{40}$/.test(model_revision))
  )
    return null;
  if (
    adapter_sha256 !== undefined &&
    (!model_revision ||
      typeof adapter_sha256 !== "string" ||
      !/^[a-f0-9]{64}$/.test(adapter_sha256))
  )
    return null;
  const trace: PredictionReceipt["trace"] = [];
  for (const raw of value.trace) {
    const step = parseStep(raw);
    if (!step) return null;
    trace.push(step);
  }
  return {
    model: value.model,
    trace,
    ...(model_revision && { model_revision }),
    ...(adapter_sha256 && { adapter_sha256 }),
  };
}
