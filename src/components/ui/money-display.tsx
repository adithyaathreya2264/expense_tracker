import React from "react"
import { cn } from "@/lib/utils"

import { usePreferences } from "@/components/preferences-provider"

interface MoneyDisplayProps {
  amount: number
  showSign?: boolean
  colorType?: "none" | "income-expense" | "muted-negative"
  className?: string
}

export default function MoneyDisplay({
  amount,
  showSign = false,
  colorType = "none",
  className,
}: MoneyDisplayProps) {
  const { preferences } = usePreferences()
  const isPositive = amount >= 0
  const absoluteValue = Math.abs(amount) / 100

  const formatted = new Intl.NumberFormat(preferences.locale, {
    style: "currency",
    currency: preferences.currency,
  }).format(absoluteValue)

  // Determine prefix sign
  let sign = ""
  if (showSign) {
    sign = isPositive ? "+" : "-"
  } else if (amount < 0) {
    sign = "-"
  }

  // Determine styling color
  const colorClass = cn({
    "text-emerald-600 dark:text-emerald-500 font-semibold": colorType === "income-expense" && isPositive,
    "text-rose-600 dark:text-rose-500": colorType === "income-expense" && !isPositive,
    "text-muted-foreground": colorType === "muted-negative" && !isPositive,
  })

  return (
    <span className={cn("font-sans tracking-tight whitespace-nowrap", colorClass, className)}>
      {sign}
      {formatted}
    </span>
  )
}
