export const sections = [
  "dataset",
  "review",
  "training",
  "benchmark",
  "architecture",
  "findings",
  "chat",
] as const;
export type Section = (typeof sections)[number];
export function isSection(value: string): value is Section {
  return sections.some((section) => section === value);
}
