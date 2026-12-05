import React from "react"
import { cn } from "@/lib/utils"

export type PeriodType = "30d" | "6m" | "12m"

interface DateRangeSelectorProps {
  activePeriod: PeriodType
  onChange: (period: PeriodType) => void
  className?: string
}

export default function DateRangeSelector({
  activePeriod,
  onChange,
  className,
}: DateRangeSelectorProps) {
  const options: { id: PeriodType; label: string }[] = [
    { id: "30d", label: "30 Days" },
    { id: "6m", label: "6 Months" },
    { id: "12m", label: "1 Year" },
  ]

  return (
    <div
      className={cn(
        "flex bg-muted/60 p-1 rounded-lg border border-border text-xs select-none",
        className
      )}
    >
      {options.map((opt) => {
        const isActive = activePeriod === opt.id
        return (
          <button
            key={opt.id}
            onClick={() => onChange(opt.id)}
            className={cn(
              "px-3 py-1.5 rounded-md font-medium transition-all duration-200 focus:outline-none",
              isActive
                ? "bg-background text-foreground font-semibold shadow-sm border border-border/10"
                : "text-muted-foreground hover:text-foreground"
            )}
          >
            {opt.label}
          </button>
        )
      })}
    </div>
  )
}
