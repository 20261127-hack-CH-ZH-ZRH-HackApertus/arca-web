import type { ReviewItem } from "./api";

type ReviewNotice = "submitted" | "saved" | "conflict";
type QueueState = {
  items: ReviewItem[];
  selectedId: string | null;
  notice: ReviewNotice | null;
};

type QueueAction =
  | { type: "snapshot"; items: ReviewItem[] }
  | { type: "submitted" | "saved"; item: ReviewItem }
  | { type: "select"; id: string }
  | { type: "expired" | "conflict" };

export const emptyQueue: QueueState = {
  items: [],
  selectedId: null,
  notice: null,
};

function latest(existing: ReviewItem | undefined, incoming: ReviewItem) {
  if (!existing) return incoming;
  if (incoming.revision < existing.revision) return existing;
  // A completed decision cannot return to pending when the upload finishes.
  if (existing.status !== "pending" && incoming.status !== existing.status)
    return existing;
  if (incoming.revision > existing.revision) return incoming;
  return existing.status === "pending" && incoming.status !== "pending"
    ? incoming
    : existing;
}

export function updateQueue(
  state: QueueState,
  action: QueueAction,
): QueueState {
  switch (action.type) {
    case "expired":
      return emptyQueue;
    case "conflict":
      return { ...state, notice: "conflict" };
    case "select":
      return { ...state, selectedId: action.id };
    case "snapshot": {
      const byId = new Map(state.items.map((item) => [item.id, item]));
      return {
        ...state,
        items: action.items.map((item) => latest(byId.get(item.id), item)),
      };
    }
    case "submitted":
    case "saved": {
      const item = action.item;
      const existing = state.items.find((row) => row.id === item.id);
      const current = latest(existing, item);
      const stale =
        current.revision > item.revision || current.status !== item.status;
      const announce =
        !stale && (action.type === "saved" || current.status === "pending");
      if (existing === current && !announce) return state;
      const items = existing
        ? state.items.map((row) => (row.id === current.id ? current : row))
        : [current, ...state.items];
      return {
        items,
        selectedId: announce ? item.id : state.selectedId,
        notice: announce ? action.type : state.notice,
      };
    }
  }
}
