export type ScanType = "link" | "message";

export function detectType(input: string): ScanType {
  const trimmed = input.trim();
  if (/^https?:\/\//i.test(trimmed)) return "link";
  if (/^[\w.-]+\.[a-z]{2,}(\/.*)?$/i.test(trimmed) && !/\s/.test(trimmed)) return "link";
  return "message";
}

const RED_FLAG_KEYWORDS = [
  "otp",
  "urgent",
  "verify now",
  "winner",
  "click here",
  "limited time",
  "account suspended",
  "act now",
  "claim your prize",
  "you have won",
  "confirm your account",
  "suspended",
];

export function findRedFlags(input: string): string[] {
  const lower = input.toLowerCase();
  return RED_FLAG_KEYWORDS.filter((word) => lower.includes(word));
}
