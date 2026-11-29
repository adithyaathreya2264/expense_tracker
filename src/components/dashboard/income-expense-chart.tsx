"use client"

import React, { useState, useMemo } from "react"
import { motion, useReducedMotion } from "framer-motion"
import { ChartDataPoint } from "@/data/mock-dashboard"
import MoneyDisplay from "../ui/money-display"
import { usePreferences } from "@/components/preferences-provider"

interface IncomeExpenseChartProps {
  data: ChartDataPoint[]
}

export default function IncomeExpenseChart({ data }: IncomeExpenseChartProps) {
  const { preferences } = usePreferences()
  const shouldReduceMotion = useReducedMotion()
  const [hoveredIdx, setHoveredIdx] = useState<number | null>(null)

  // Chart dimensions inside SVG coordinate system
  const width = 600
  const height = 240
  const paddingX = 40
  const paddingY = 25

  // Calculations for scale mapping
  const { maxVal, points } = useMemo(() => {
    let max = 0
    data.forEach((d) => {
      max = Math.max(max, d.income, d.expenses)
    })
    // 15% head room
    max = max === 0 ? 1000 : max * 1.15

    const usableWidth = width - paddingX * 2
    const usableHeight = height - paddingY * 2
    const stepX = data.length > 1 ? usableWidth / (data.length - 1) : usableWidth

    const pts = data.map((d, i) => {
      const x = paddingX + i * stepX
      const yIncome = height - paddingY - (d.income / max) * usableHeight
      const yExpense = height - paddingY - (d.expenses / max) * usableHeight
      return { x, yIncome, yExpense, ...d }
    })

    return { maxVal: max, points: pts }
  }, [data])

  // Build SVG Paths
  const paths = useMemo(() => {
    if (points.length === 0) return { incomeLine: "", incomeArea: "", expenseLine: "", expenseArea: "" }

    let incLine = `M ${points[0].x} ${points[0].yIncome}`
    let expLine = `M ${points[0].x} ${points[0].yExpense}`

    for (let i = 1; i < points.length; i++) {
      incLine += ` L ${points[i].x} ${points[i].yIncome}`
      expLine += ` L ${points[i].x} ${points[i].yExpense}`
    }

    const baseLineY = height - paddingY
    const incArea = `${incLine} L ${points[points.length - 1].x} ${baseLineY} L ${points[0].x} ${baseLineY} Z`
    const expArea = `${expLine} L ${points[points.length - 1].x} ${baseLineY} L ${points[0].x} ${baseLineY} Z`

    return { incomeLine: incLine, incomeArea: incArea, expenseLine: expLine, expenseArea: expArea }
  }, [points])

  return (
    <div className="relative w-full h-[260px] select-none font-sans">
      {/* Tooltip Overlay */}
      {hoveredIdx !== null && points[hoveredIdx] && (
        <div
          className="absolute bg-popover/95 border border-border shadow-xl rounded-xl p-3.5 text-xs z-30 transition-all pointer-events-none duration-150 backdrop-blur-sm"
          style={{
            left: `${Math.min(Math.max((points[hoveredIdx].x / width) * 100 - 15, 2), 70)}%`,
            top: "5px",
          }}
        >
          <p className="font-semibold text-foreground border-b border-border/50 pb-1 mb-1.5 uppercase tracking-wider text-[9px]">
            Period: {points[hoveredIdx].label}
          </p>
          <div className="space-y-1">
            <div className="flex items-center justify-between gap-6">
              <span className="text-muted-foreground flex items-center gap-1">
                <span className="w-1.5 h-1.5 rounded-full bg-emerald-500" />
                Income
              </span>
              <MoneyDisplay amount={points[hoveredIdx].income} className="font-bold text-foreground" />
            </div>
            <div className="flex items-center justify-between gap-6">
              <span className="text-muted-foreground flex items-center gap-1">
                <span className="w-1.5 h-1.5 rounded-full bg-rose-500" />
                Expenses
              </span>
              <MoneyDisplay amount={points[hoveredIdx].expenses} className="font-bold text-foreground" />
            </div>
            <div className="flex items-center justify-between gap-6 pt-1 border-t border-border/40 font-semibold mt-1">
              <span className="text-foreground">Net Profit</span>
              <MoneyDisplay
                amount={points[hoveredIdx].income - points[hoveredIdx].expenses}
                showSign
                colorType="income-expense"
              />
            </div>
          </div>
        </div>
      )}

      {/* SVG Container */}
      <svg
        viewBox={`0 0 ${width} ${height}`}
        className="w-full h-full overflow-visible"
        width="100%"
        height="100%"
      >
        {/* Y Axis Grid lines */}
        {[0, 0.25, 0.5, 0.75, 1].map((pct, i) => {
          const usableHeight = height - paddingY * 2
          const y = paddingY + pct * usableHeight
          const labelVal = maxVal * (1 - pct)

          return (
            <g key={i} className="opacity-40">
              <line
                x1={paddingX}
                y1={y}
                x2={width - paddingX}
                y2={y}
                stroke="var(--border)"
                strokeWidth="1"
                strokeDasharray="4 4"
              />
              <text
                x={paddingX - 8}
                y={y + 4}
                className="fill-muted-foreground text-[9px] text-right font-medium"
                textAnchor="end"
              >
                {(() => {
                  const value = labelVal / 100
                  if (value >= 1000) {
                    const formatter = new Intl.NumberFormat(preferences.locale, {
                      style: "currency",
                      currency: preferences.currency,
                      maximumFractionDigits: 0,
                    })
                    const symbol = formatter.format(0).replace(/\d/g, "").trim()
                    return `${symbol}${(value / 1000).toFixed(1)}k`
                  }
                  return new Intl.NumberFormat(preferences.locale, {
                    style: "currency",
                    currency: preferences.currency,
                    maximumFractionDigits: 0,
                  }).format(value)
                })()}
              </text>
            </g>
          )
        })}

        {/* X Axis Labels */}
        {points.map((pt, i) => (
          <text
            key={i}
            x={pt.x}
            y={height - paddingY + 16}
            className="fill-muted-foreground text-[9px] font-semibold"
            textAnchor="middle"
          >
            {pt.label}
          </text>
        ))}

        {/* AREA FILLS */}
        {paths.incomeArea && (
          <motion.path
            d={paths.incomeArea}
            fill="url(#incomeGrad)"
            initial={{ opacity: 0 }}
            animate={{ opacity: 0.15 }}
            transition={{ duration: shouldReduceMotion ? 0 : 0.6 }}
          />
        )}
        {paths.expenseArea && (
          <motion.path
            d={paths.expenseArea}
            fill="url(#expenseGrad)"
            initial={{ opacity: 0 }}
            animate={{ opacity: 0.05 }}
            transition={{ duration: shouldReduceMotion ? 0 : 0.6 }}
          />
        )}

        {/* LINE PATHS */}
        {paths.incomeLine && (
          <motion.path
            d={paths.incomeLine}
            fill="none"
            stroke="#10b981" // emerald-500
            strokeWidth="2.5"
            strokeLinecap="round"
            strokeLinejoin="round"
            initial={{ pathLength: 0 }}
            animate={{ pathLength: 1 }}
            transition={{ duration: shouldReduceMotion ? 0 : 0.8, ease: "easeInOut" }}
          />
        )}
        {paths.expenseLine && (
          <motion.path
            d={paths.expenseLine}
            fill="none"
            stroke="#ef4444" // rose-500
            strokeWidth="2.5"
            strokeLinecap="round"
            strokeLinejoin="round"
            initial={{ pathLength: 0 }}
            animate={{ pathLength: 1 }}
            transition={{ duration: shouldReduceMotion ? 0 : 0.8, ease: "easeInOut" }}
          />
        )}

        {/* Interactive Vertical Cursor Indicator */}
        {hoveredIdx !== null && points[hoveredIdx] && (
          <g>
            <line
              x1={points[hoveredIdx].x}
              y1={paddingY}
              x2={points[hoveredIdx].x}
              y2={height - paddingY}
              stroke="var(--foreground)"
              strokeWidth="1.25"
              strokeDasharray="4 4"
              className="opacity-40"
            />
            {/* Income point dot */}
            <circle
              cx={points[hoveredIdx].x}
              cy={points[hoveredIdx].yIncome}
              r="5"
              fill="#10b981"
              stroke="var(--background)"
              strokeWidth="2"
              className="shadow-md"
            />
            {/* Expense point dot */}
            <circle
              cx={points[hoveredIdx].x}
              cy={points[hoveredIdx].yExpense}
              r="5"
              fill="#ef4444"
              stroke="var(--background)"
              strokeWidth="2"
              className="shadow-md"
            />
          </g>
        )}

        {/* Interactive hover zones */}
        {points.map((pt, i) => {
          const stepX = width / points.length
          const startX = pt.x - stepX / 2
          return (
            <rect
              key={i}
              x={startX}
              y={paddingY}
              width={stepX}
              height={height - paddingY * 2}
              fill="transparent"
              className="cursor-pointer"
              onMouseEnter={() => setHoveredIdx(i)}
              onMouseLeave={() => setHoveredIdx(null)}
            />
          )
        })}

        {/* DEFINITIONS FOR GRADIENTS */}
        <defs>
          <linearGradient id="incomeGrad" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor="#10b981" stopOpacity="0.75" />
            <stop offset="100%" stopColor="#10b981" stopOpacity="0" />
          </linearGradient>
          <linearGradient id="expenseGrad" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor="#ef4444" stopOpacity="0.6" />
            <stop offset="100%" stopColor="#ef4444" stopOpacity="0" />
          </linearGradient>
        </defs>
      </svg>
    </div>
  )
}
