import React from "react"
import { FinancialInsight } from "@/data/mock-dashboard"
import { CheckCircle2, AlertTriangle, Info } from "lucide-react"
import { cn } from "@/lib/utils"

interface FinancialInsightsProps {
  insights: FinancialInsight[]
}

export default function FinancialInsights({ insights }: FinancialInsightsProps) {
  return (
    <div className="p-6 bg-card border border-border rounded-xl shadow-sm space-y-4 select-none font-sans">
      <div>
        <h3 className="text-sm md:text-base font-semibold text-foreground tracking-tight">
          Financial Insights
        </h3>
        <p className="text-[11px] md:text-xs text-muted-foreground mt-0.5">
          AI-generated alerts based on your spending history
        </p>
      </div>

      <div className="space-y-3">
        {insights.map((ins) => {
          const isSuccess = ins.type === "success"
          const isWarning = ins.type === "warning"

          const statusBorder = cn("border", {
            "bg-emerald-500/5 border-emerald-500/20 text-emerald-950 dark:text-emerald-500": isSuccess,
            "bg-amber-500/5 border-amber-500/20 text-amber-950 dark:text-amber-500": isWarning,
            "bg-blue-500/5 border-blue-500/20 text-blue-950 dark:text-blue-500": !isSuccess && !isWarning,
          })

          const iconColor = cn({
            "text-emerald-500": isSuccess,
            "text-amber-500": isWarning,
            "text-blue-500": !isSuccess && !isWarning,
          })

          return (
            <div
              key={ins.id}
              className={cn("flex items-start gap-3 p-3.5 rounded-xl text-xs", statusBorder)}
            >
              <div className="flex-shrink-0 mt-0.5">
                {isSuccess ? (
                  <CheckCircle2 className={cn("w-4.5 h-4.5", iconColor)} />
                ) : isWarning ? (
                  <AlertTriangle className={cn("w-4.5 h-4.5", iconColor)} />
                ) : (
                  <Info className={cn("w-4.5 h-4.5", iconColor)} />
                )}
              </div>
              <div className="space-y-0.5">
                <p className="font-semibold text-foreground">{ins.title}</p>
                <p className="text-[11px] text-muted-foreground leading-relaxed">
                  {ins.description}
                </p>
              </div>
            </div>
          )
        })}
      </div>
    </div>
  )
}
