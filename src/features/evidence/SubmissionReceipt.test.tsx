import { equal, ok } from "node:assert/strict";
import { test } from "node:test";
import { renderToStaticMarkup } from "react-dom/server";
import { copy } from "./copy";
import type { Selection } from "./reports";
import SubmissionReceipt from "./SubmissionReceipt";

const receipt: NonNullable<Selection["submission"]> = {
  id: 10,
  publicScore: 0.8,
  publicImages: 400,
  fit: 500,
  adapter: "a".repeat(64),
  predictions: "b".repeat(64),
  modelSource: "c".repeat(40),
  evidenceSource: "d".repeat(40),
  refit: undefined,
  privateWithheld: true,
  finalResult: undefined,
};
const released = {
  ...receipt,
  privateWithheld: false,
  finalResult: {
    score: 0.65,
    sourceRevision: "e".repeat(40),
    receiptHash: "f".repeat(64),
    observedAt: 1_700_000_000,
    rank: 3,
    rankedTeams: 8,
    privateImages: 700,
  },
};

for (const locale of ["en", "es", "de", "fr"] as const) {
  test(`the ${locale} receipt replaces its withheld status with the verified private result`, () => {
    const t = copy[locale];
    const historic = renderToStaticMarkup(
      <SubmissionReceipt receipt={receipt} locale={locale} />,
    );
    const current = renderToStaticMarkup(
      <SubmissionReceipt receipt={released} locale={locale} />,
    );
    ok(historic.includes(t.withheld));
    equal(historic.includes(t.finalStanding), false);
    equal(current.includes(t.withheld), false);
    for (const value of [
      t.finalStanding,
      t.privateStanding,
      "3/8",
      t.privateImagesScored,
      t.observedAt,
      released.finalResult.receiptHash,
      released.finalResult.sourceRevision,
      new Intl.NumberFormat(locale, { minimumFractionDigits: 5 }).format(
        released.finalResult.score,
      ),
    ]) {
      ok(current.includes(value), value);
    }
  });
}
