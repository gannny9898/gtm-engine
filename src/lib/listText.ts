
// Helpers for editing string lists in a textarea (one item per line).

export function listToText(items: string[]): string {
  return items.join("\n");
}

export function textToList(text: string): string[] {
  return text
    .split("\n")
    .map((item) => item.trim())
    .filter((item) => item.length > 0);
}
