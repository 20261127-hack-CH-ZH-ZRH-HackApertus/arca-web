import { type Dimension, dimensions } from "@arca/photo-labels";

import {
  type PredictionReceipt,
  parsePredictionReceipt,
} from "./predictionReceipt";

export type Labels = Partial<Record<Dimension, string>>;
export type Taxonomy = Record<Dimension, string[]>;
export type ReviewStatus = "pending" | "approved" | "rejected";

export type ReviewItem = {
  id: string;
  title: string;
  status: ReviewStatus;
  revision: number;
  labels: Labels | null;
  prediction_labels: Labels | null;
  prediction_evidence: PredictionReceipt | null;
  model_status: string;
  created_at: number;
};

export class ReviewError extends Error {
  constructor(public status: number) {
    super("Review request failed");
  }
}

const collection = "/api/reviews";
export const imagePath = (id: string) =>
  `${collection}/${encodeURIComponent(id)}/image`;

async function request(
  path: string,
  options: RequestInit = {},
): Promise<unknown> {
  const response = await fetch(path, {
    cache: "no-store",
    credentials: "same-origin",
    ...options,
  });
  if (!response.ok) throw new ReviewError(response.status);
  return response.json();
}

function isObject(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

function parseLabels(value: unknown): Labels | null {
  if (value == null) return null;
  if (!isObject(value)) throw new ReviewError(502);
  const entries = dimensions.map((key) => {
    const label = value[key];
    if (typeof label !== "string" || !label.length) throw new ReviewError(502);
    return [key, label];
  });
  return Object.fromEntries(entries);
}

function parseItem(value: unknown): ReviewItem {
  if (
    !isObject(value) ||
    typeof value.id !== "string" ||
    !/^[A-Za-z0-9_-]{1,128}$/.test(value.id) ||
    typeof value.title !== "string" ||
    typeof value.revision !== "number" ||
    !Number.isSafeInteger(value.revision) ||
    value.revision < 0 ||
    typeof value.created_at !== "number" ||
    !Number.isSafeInteger(value.created_at) ||
    !Number.isFinite(new Date(value.created_at * 1000).valueOf()) ||
    typeof value.model_status !== "string" ||
    (value.status !== "pending" &&
      value.status !== "approved" &&
      value.status !== "rejected") ||
    !(value.labels === null || isObject(value.labels))
  )
    throw new ReviewError(502);
  return {
    id: value.id,
    title: value.title,
    revision: value.revision,
    status: value.status,
    model_status: value.model_status,
    created_at: value.created_at,
    labels: parseLabels(value.labels),
    prediction_labels: parseLabels(value.prediction_labels),
    prediction_evidence: parsePredictionReceipt(value.prediction_evidence),
  };
}

export async function fetchQueue(signal: AbortSignal) {
  const result = await request(collection, { signal });
  if (!isObject(result) || !Array.isArray(result.items))
    throw new ReviewError(502);
  return result.items.map(parseItem);
}

export async function fetchTaxonomy(signal: AbortSignal): Promise<Taxonomy> {
  const result = await request("/api/taxonomy", { signal });
  if (!isObject(result) || !isObject(result.dimensions))
    throw new ReviewError(502);
  const entries = dimensions.map((key) => {
    const values = (result.dimensions as Record<string, unknown>)[key];
    if (
      !Array.isArray(values) ||
      !values.length ||
      !values.every((v) => typeof v === "string" && v.length > 0)
    )
      throw new ReviewError(502);
    return [key, values] as const;
  });
  return Object.fromEntries(entries) as Taxonomy;
}

export async function uploadImage(file: File, title: string) {
  const headers = new Headers({ "Content-Type": file.type });
  if (title.trim())
    headers.set("x-product-title", encodeURIComponent(title.trim()));
  return parseItem(
    await request(collection, { method: "POST", headers, body: file }),
  );
}

export async function decide(
  item: ReviewItem,
  decision: Exclude<ReviewStatus, "pending">,
  labels?: Labels,
) {
  const result = await request(
    `${collection}/${encodeURIComponent(item.id)}/decision`,
    {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        decision,
        revision: item.revision,
        ...(labels ? { labels } : {}),
      }),
    },
  );
  return parseItem(result);
}
