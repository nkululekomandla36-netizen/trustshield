import type { DeliveryType } from "@workspace/intelligence";

export type { DeliveryType } from "@workspace/intelligence";

export function detectDelivery(input: string): DeliveryType {
  const trimmed = input.trim();
  if (/^https?:\/\//i.test(trimmed)) return "LINK";
  if (/^[\w.-]+\.[a-z]{2,}(\/.*)?$/i.test(trimmed) && !/\s/.test(trimmed))
    return "LINK";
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

export const FAMILY_MESSAGE =
  "\u26A0 Be careful of scams. Never share your OTP or banking details with anyone — banks will never ask. If you're unsure about a link or message, check it with TrustShield before tapping or replying. \u2764";

import type { ScanVerdict } from "@workspace/intelligence";
export type { ScanVerdict } from "@workspace/intelligence";
export type Verdict = ScanVerdict;

export function timeAgo(iso: string): string {
  const diff = Date.now() - new Date(iso).getTime();
  const mins = Math.floor(diff / 60000);
  if (mins < 1) return "just now";
  if (mins < 60) return `${mins}m ago`;
  const hours = Math.floor(mins / 60);
  if (hours < 24) return `${hours}h ago`;
  const days = Math.floor(hours / 24);
  if (days < 7) return `${days}d ago`;
  return new Date(iso).toLocaleDateString();
}
