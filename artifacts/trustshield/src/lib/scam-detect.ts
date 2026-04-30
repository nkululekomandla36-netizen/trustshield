import type { DeliveryType } from "@workspace/intelligence";

export type { DeliveryType } from "@workspace/intelligence";

export function detectDelivery(input: string): DeliveryType {
  const trimmed = input.trim();
  if (/^https?:\/\//i.test(trimmed)) return "LINK";
  if (/^[\w.-]+\.[a-z]{2,}(\/.*)?$/i.test(trimmed) && !/\s/.test(trimmed)) return "LINK";
  return "MESSAGE";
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
