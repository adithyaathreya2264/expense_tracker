"use client"

import React, { useRef } from "react"
import { motion, useInView, useReducedMotion } from "framer-motion"
import { cn } from "@/lib/utils"
import MoneyDisplay from "./money-display"
import { AlertCircle, Flame, CheckCircle2 } from "lucide-react"

interface BudgetProgressProps {
  category: string
  spent: number
  limit: number
  className?: string
}

export default function BudgetProgress({
  category,
  spent,
  limit,
  className,
}: BudgetProgressProps) {
  const shouldReduceMotion = useReducedMotion()
  const ref = useRef<HTMLDivElement>(null)
  const isInView = useInView(ref, { once: true, margin: "0px 0px -20px 0px" })

  const percent = limit > 0 ? (spent / limit) * 100 : 0
  const isExceeded = spent >= limit
  const isNearLimit = spent >= limit * 0.85 && spent < limit

  const progressColor = isExceeded
    ? "bg-rose-500"
    : isNearLimit
    ? "bg-amber-500"
    : "bg-primary"

  return (
    <div ref={ref} className={cn("space-y-2 select-none", className)}>
      <div className="flex items-center justify-between text-xs">
        <span className="font-semibold text-foreground">{category}</span>
        <div className="flex items-center gap-1 font-medium text-muted-foreground">
          <MoneyDisplay amount={spent} />
          <span className="opacity-50">/</span>
          <MoneyDisplay amount={limit} />
        </div>
      </div>

      {/* Progress Bar */}
      <div className="h-1.5 w-full bg-secondary border border-border/10 rounded-full overflow-hidden">
        <motion.div
          initial={{ width: 0 }}
          animate={isInView ? { width: `${Math.min(percent, 100)}%` } : { width: 0 }}
          transition={{
            duration: shouldReduceMotion ? 0 : 0.6,
            ease: [0.22, 1, 0.36, 1],
          }}
          className={cn("h-full rounded-full", progressColor)}
        />
      </div>

      {/* Status Row */}
      <div className="flex items-center justify-between text-[10px]">
        <div className="flex items-center gap-1 font-medium">
          {isExceeded ? (
            <span className="flex items-center gap-1 text-rose-500">
              <Flame className="w-3 h-3" />
              Over budget
            </span>
          ) : isNearLimit ? (
            <span className="flex items-center gap-1 text-amber-500">
              <AlertCircle className="w-3 h-3" />
              Near limit
            </span>
          ) : (
            <span className="flex items-center gap-1 text-emerald-600 dark:text-emerald-400">
              <CheckCircle2 className="w-3 h-3" />
              On track
            </span>
          )}
        </div>
        <span className="font-semibold text-muted-foreground tabular-nums">
          {percent.toFixed(0)}%
        </span>
      </div>
    </div>
  )
}
