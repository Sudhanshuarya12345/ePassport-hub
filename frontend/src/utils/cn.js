/**
 * cn – merges Tailwind classes with conflict resolution.
 * Uses clsx for conditional class composition and tailwind-merge for deduplication.
 */
import { clsx } from "clsx";
import { twMerge } from "tailwind-merge";

export function cn(...inputs) {
  return twMerge(clsx(inputs));
}
