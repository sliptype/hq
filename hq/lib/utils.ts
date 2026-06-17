import { type ClassValue, clsx } from "clsx";
import { twMerge } from "tailwind-merge";

export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs));
}

export function priorityColor(priority: string) {
  switch (priority) {
    case "urgent": return "text-red-400 bg-red-400/10 border-red-400/20";
    case "high":   return "text-orange-400 bg-orange-400/10 border-orange-400/20";
    case "medium": return "text-yellow-400 bg-yellow-400/10 border-yellow-400/20";
    case "low":    return "text-zinc-400 bg-zinc-400/10 border-zinc-400/20";
    default:       return "text-zinc-400 bg-zinc-400/10 border-zinc-400/20";
  }
}

export function statusColor(status: string) {
  switch (status) {
    case "confirmed": return "text-green-400 bg-green-400/10 border-green-400/20";
    case "pending":   return "text-yellow-400 bg-yellow-400/10 border-yellow-400/20";
    case "offer":     return "text-blue-400 bg-blue-400/10 border-blue-400/20";
    case "cancelled": return "text-red-400 bg-red-400/10 border-red-400/20";
    default:          return "text-zinc-400 bg-zinc-400/10 border-zinc-400/20";
  }
}

export function lodgingColor(status: string) {
  switch (status) {
    case "booked":      return "text-green-400 bg-green-400/10";
    case "not_needed":  return "text-zinc-400 bg-zinc-400/10";
    case "needed":      return "text-red-400 bg-red-400/10";
    case "unknown":     return "text-orange-400 bg-orange-400/10";
    default:            return "text-zinc-400 bg-zinc-400/10";
  }
}
