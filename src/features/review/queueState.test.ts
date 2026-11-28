import assert from "node:assert/strict";
import { test } from "node:test";
import type { ReviewItem } from "./api";
import { emptyQueue, updateQueue } from "./queueState";

const pending: ReviewItem = {
  id: "first",
  title: "Photo",
  created_at: 1,
  revision: 1,
  status: "pending",
  labels: null,
  prediction_labels: null,
  prediction_evidence: null,
  model_status: "unavailable",
};
const approved: ReviewItem = {
  ...pending,
  revision: 2,
  status: "approved",
  labels: { background: "white" },
};
const other: ReviewItem = { ...pending, id: "second" };

test("late upload replies cannot replace a saved decision or reselect the photo", () => {
  const announced = updateQueue(emptyQueue, {
    type: "snapshot",
    items: [pending, other],
  });
  const saved = updateQueue(announced, { type: "saved", item: approved });
  const selected = updateQueue(saved, { type: "select", id: other.id });
  for (const late of [pending, approved, { ...pending, revision: 2 }]) {
    const state = updateQueue(selected, { type: "submitted", item: late });
    assert.deepEqual(
      state.items.find((row) => row.id === approved.id),
      approved,
    );
    assert.equal(state.notice, "saved");
    assert.equal(state.selectedId, other.id);
  }
});

test("overlapping snapshots update list membership and preserve newer revisions per row", () => {
  const first = updateQueue(emptyQueue, { type: "saved", item: approved });
  const newOther: ReviewItem = { ...other, revision: 3, status: "rejected" };
  const refreshed = updateQueue(first, {
    type: "snapshot",
    items: [newOther, pending],
  });
  assert.deepEqual(refreshed.items, [newOther, approved]);
  assert.equal(refreshed.notice, "saved");
  assert.deepEqual(
    updateQueue(refreshed, { type: "snapshot", items: [] }).items,
    [],
  );
});

test("a fresh pending upload and a decision observed from realtime before its POST response both announce", () => {
  const submitted = updateQueue(emptyQueue, {
    type: "submitted",
    item: pending,
  });
  assert.equal(submitted.notice, "submitted");
  assert.equal(submitted.selectedId, pending.id);
  const rejected: ReviewItem = { ...pending, revision: 2, status: "rejected" };
  const observed = updateQueue(submitted, {
    type: "snapshot",
    items: [rejected],
  });
  const saved = updateQueue(observed, { type: "saved", item: rejected });
  assert.equal(saved.notice, "saved");
  assert.deepEqual(saved.items, [rejected]);
});

test("an upload returning an already-decided review keeps its real data without announcing a pending submission", () => {
  const finished = updateQueue(emptyQueue, {
    type: "submitted",
    item: approved,
  });
  assert.deepEqual(finished.items, [approved]);
  assert.equal(finished.notice, null);
  assert.deepEqual(updateQueue(finished, { type: "expired" }), emptyQueue);
});

test("a different pending upload still opens and announces after an earlier decision", () => {
  const saved = updateQueue(emptyQueue, { type: "saved", item: approved });
  const observed = updateQueue(saved, {
    type: "snapshot",
    items: [other, approved],
  });
  const added = updateQueue(observed, { type: "submitted", item: other });
  assert.equal(added.notice, "submitted");
  assert.equal(added.selectedId, other.id);
  assert.deepEqual(added.items, [other, approved]);
});

test("a committed terminal decision wins an equal-revision pending row and allows newer details", () => {
  const before = updateQueue(emptyQueue, {
    type: "snapshot",
    items: [{ ...pending, revision: 2 }],
  });
  const decided = updateQueue(before, { type: "snapshot", items: [approved] });
  const detailed = { ...approved, revision: 3 };
  assert.deepEqual(decided.items, [approved]);
  assert.deepEqual(
    updateQueue(decided, { type: "snapshot", items: [detailed] }).items,
    [detailed],
  );
});
