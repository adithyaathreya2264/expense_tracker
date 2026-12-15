import { clsx, type ClassValue } from "clsx"
import { twMerge } from "tailwind-merge"

export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs))
}

export function getCurrencySymbol(currency: string, locale = "en-US"): string {
  try {
    const formatter = new Intl.NumberFormat(locale, { style: "currency", currency })
    const parts = formatter.formatToParts(0)
    const symbolPart = parts.find((p) => p.type === "currency")
    return symbolPart ? symbolPart.value : "$"
  } catch {
    return "$"
  }
}

