"use client"

import React, { useEffect, useRef, useState } from "react"
import { useInView, useReducedMotion } from "framer-motion"
import { LucideIcon, TrendingUp, TrendingDown } from "lucide-react"
import { cn } from "@/lib/utils"
import MoneyDisplay from "./money-display"

interface StatCardProps {
  title: string
  value: number
  isCurrency?: boolean
  isPercentage?: boolean
  change?: number
  changeDesc?: string
  icon: LucideIcon
  className?: string
}

/** easeOutExpo: very fast start, asymptotically approaches target */
function easeOutExpo(t: number): number {
  return t === 1 ? 1 : 1 - Math.pow(2, -10 * t)
}

export default function StatCard({
  title,
  value,
  isCurrency = true,
  isPercentage = false,
  change,
  changeDesc = "from last period",
  icon: Icon,
  className,
}: StatCardProps) {
  const shouldReduceMotion = useReducedMotion()
  const [displayValue, setDisplayValue] = useState(0)
  const rafRef = useRef<number | null>(null)
  const ref = useRef<HTMLDivElement>(null)
  const isInView = useInView(ref, { once: true, margin: "0px 0px -40px 0px" })

  useEffect(() => {
    // Cancel any in-flight animation immediately
    if (rafRef.current !== null) {
      window.cancelAnimationFrame(rafRef.current)
      rafRef.current = null
    }

    // Respect prefers-reduced-motion
    if (shouldReduceMotion || !isInView) {
      if (isInView) setDisplayValue(value)
      return
    }

    const duration = 650
    let startTimestamp: number | null = null
    const startValue = 0

    const step = (timestamp: number) => {
      if (!startTimestamp) startTimestamp = timestamp
      const elapsed = timestamp - startTimestamp
      const progress = Math.min(elapsed / duration, 1)
      const current = easeOutExpo(progress) * (value - startValue) + startValue
      setDisplayValue(current)

      if (progress < 1) {
        rafRef.current = window.requestAnimationFrame(step)
      } else {
        setDisplayValue(value)
        rafRef.current = null
      }
    }

    rafRef.current = window.requestAnimationFrame(step)

    return () => {
      if (rafRef.current !== null) {
        window.cancelAnimationFrame(rafRef.current)
        rafRef.current = null
      }
    }
  }, [value, shouldReduceMotion, isInView])

  const hasChange = change !== undefined
  const isPositiveChange = change !== undefined && change >= 0

  return (
    <div
      ref={ref}
      className={cn(
        "p-5 bg-card border border-border rounded-xl shadow-sm hover:shadow-md transition-all duration-200",
        "flex flex-col justify-between select-none group",
        className
      )}
    >
      <div className="flex items-center justify-between">
        <span className="text-[10px] font-semibold text-muted-foreground uppercase tracking-wider">
          {title}
        </span>
        <div className="w-8 h-8 rounded-lg bg-secondary flex items-center justify-center text-muted-foreground border border-border/40 group-hover:border-border transition-colors">
          <Icon className="w-3.5 h-3.5" />
        </div>
      </div>
      <div className="mt-4">
        <h3 className="text-2xl font-bold tracking-tight tabular-nums">
          {isCurrency ? (
            <MoneyDisplay amount={displayValue} />
          ) : isPercentage ? (
            `${displayValue.toFixed(1)}%`
          ) : (
            displayValue.toLocaleString(undefined, { maximumFractionDigits: 0 })
          )}
        </h3>
        {hasChange && (
          <div className="flex items-center gap-1.5 mt-1.5">
            <span
              className={cn(
                "flex items-center text-[10px] font-semibold px-1.5 py-0.5 rounded",
                isPositiveChange
                  ? "text-emerald-600 bg-emerald-500/10 dark:text-emerald-400"
                  : "text-rose-600 bg-rose-500/10 dark:text-rose-400"
              )}
            >
              {isPositiveChange ? (
                <TrendingUp className="w-3 h-3 mr-0.5" />
              ) : (
                <TrendingDown className="w-3 h-3 mr-0.5" />
              )}
              {isPositiveChange ? "+" : ""}
              {change.toFixed(1)}%
            </span>
            <span className="text-[10px] text-muted-foreground truncate">{changeDesc}</span>
          </div>
        )}
      </div>
    </div>
  )
}
