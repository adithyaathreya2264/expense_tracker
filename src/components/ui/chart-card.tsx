import React from "react"
import { cn } from "@/lib/utils"

interface ChartCardProps {
  title: string
  subtitle?: string
  headerActions?: React.ReactNode
  children: React.ReactNode
  className?: string
}

export default function ChartCard({
  title,
  subtitle,
  headerActions,
  children,
  className,
}: ChartCardProps) {
  return (
    <div className={cn("p-6 bg-card border border-border rounded-xl shadow-sm flex flex-col justify-between select-none", className)}>
      <div>
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3 mb-5">
          <div>
            <h3 className="text-sm md:text-base font-semibold text-foreground tracking-tight">{title}</h3>
            {subtitle && <p className="text-[11px] md:text-xs text-muted-foreground mt-0.5">{subtitle}</p>}
          </div>
          {headerActions && <div className="flex items-center gap-1.5 self-start sm:self-auto">{headerActions}</div>}
        </div>
        <div className="w-full relative">{children}</div>
      </div>
    </div>
  )
}
