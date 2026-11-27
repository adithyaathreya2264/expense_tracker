"use client"

import React, { useState, useTransition, useMemo } from "react"
import { useRouter, useSearchParams } from "next/navigation"
import PageWrapper from "@/components/layout/page-wrapper"
import {
  Calendar,
  DollarSign,
  Percent,
  RefreshCw,
  TrendingDown,
  ArrowUpRight,
  ArrowDownRight,
} from "lucide-react"
import MoneyDisplay from "../ui/money-display"
import StatCard from "../ui/stat-card"
import CalendarHeatmap from "./calendar-heatmap"
import { cn } from "@/lib/utils"

interface AnalyticsClientProps {
  startDate: string
  endDate: string
  avgDailySpending: number
  savingsRate: number
  medianTransactionValue: number
  transactionFrequency: number
  largestExpenses: any[]
  heatmapData: Record<string, number>
  spendingOverTime: any[]
  categoryDistribution: any[]
  momComparison: {
    income: { current: number; previous: number; change: number }
    expenses: { current: number; previous: number; change: number }
  }
}

export default function AnalyticsClient({
  startDate,
  endDate,
  avgDailySpending,
  savingsRate,
  medianTransactionValue,
  transactionFrequency,
  largestExpenses,
  heatmapData,
  spendingOverTime,
  categoryDistribution,
  momComparison,
}: AnalyticsClientProps) {
  const router = useRouter()
  const searchParams = useSearchParams()
  const [isPending, startTransition] = useTransition()

  // Date states
  const [start, setStart] = useState(startDate)
  const [end, setEnd] = useState(endDate)

  const handleApplyRange = () => {
    startTransition(() => {
      const params = new URLSearchParams(searchParams.toString())
      params.set("startDate", start)
      params.set("endDate", end)
      router.push(`/analytics?${params.toString()}`)
    })
  }

  const handleReset = () => {
    // Reset to defaults: past 30 days
    const today = new Date()
    const thirtyDaysAgo = new Date(today)
    thirtyDaysAgo.setDate(today.getDate() - 30)

    const startStr = thirtyDaysAgo.toISOString().split("T")[0]
    const endStr = today.toISOString().split("T")[0]

    setStart(startStr)
    setEnd(endStr)

    startTransition(() => {
      router.push(`/analytics?startDate=${startStr}&endDate=${endStr}`)
    })
  }

  // Draw Spending Over Time Line Chart using custom responsive SVG
  const lineChartPoints = useMemo(() => {
    if (spendingOverTime.length === 0) return []
    const maxVal = Math.max(...spendingOverTime.map((pt) => pt.expenses), 1)

    const width = 600
    const height = 180
    const padding = 20

    const chartWidth = width - padding * 2
    const chartHeight = height - padding * 2

    return spendingOverTime.map((pt, idx) => {
      const x = padding + (idx / Math.max(spendingOverTime.length - 1, 1)) * chartWidth
      const y = padding + chartHeight - (pt.expenses / maxVal) * chartHeight
      return { x, y, label: pt.date, amount: pt.expenses }
    })
  }, [spendingOverTime])

  const linePath = useMemo(() => {
    if (lineChartPoints.length === 0) return ""
    return lineChartPoints.map((pt, idx) => `${idx === 0 ? "M" : "L"} ${pt.x} ${pt.y}`).join(" ")
  }, [lineChartPoints])

  const areaPath = useMemo(() => {
    if (lineChartPoints.length === 0) return ""
    const first = lineChartPoints[0]
    const last = lineChartPoints[lineChartPoints.length - 1]
    const height = 180
    const padding = 20
    const bottomY = height - padding

    return `${linePath} L ${last.x} ${bottomY} L ${first.x} ${bottomY} Z`
  }, [lineChartPoints, linePath])

  const currentYear = new Date().getFullYear()

  return (
    <PageWrapper className="space-y-6">
      {/* Header Actions */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h2 className="text-xl font-bold tracking-tight">Financial Analytics</h2>
          <p className="text-xs text-muted-foreground">
            In-depth metrics, spending velocities, and heatmaps powered by your ledger.
          </p>
        </div>

        {/* Date Filters Controls */}
        <div className="flex flex-wrap items-center gap-2 select-none">
          <div className="flex items-center gap-2 bg-muted/40 p-1.5 rounded-lg border border-border/80">
            <input
              type="date"
              value={start}
              onChange={(e) => setStart(e.target.value)}
              className="text-xs bg-transparent focus:outline-none font-semibold cursor-pointer border-none"
            />
            <span className="text-muted-foreground text-xs">—</span>
            <input
              type="date"
              value={end}
              onChange={(e) => setEnd(e.target.value)}
              className="text-xs bg-transparent focus:outline-none font-semibold cursor-pointer border-none"
            />
          </div>

          <button
            onClick={handleApplyRange}
            disabled={isPending}
            className="px-3.5 py-1.5 bg-primary text-primary-foreground hover:bg-primary/95 text-xs font-semibold rounded-lg shadow-sm disabled:opacity-50 transition-colors"
          >
            Apply Range
          </button>
          <button
            onClick={handleReset}
            className="px-3 py-1.5 bg-secondary text-foreground hover:bg-muted border border-border text-xs font-semibold rounded-lg"
          >
            Reset
          </button>
        </div>
      </div>

      {/* KPI Cards Grid */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4 relative">
        {isPending && (
          <div className="absolute inset-0 bg-background/50 flex items-center justify-center z-10 backdrop-blur-[1px]">
            <RefreshCw className="w-6 h-6 animate-spin text-primary" />
          </div>
        )}

        <StatCard title="Daily Outflow Avg" value={avgDailySpending / 100} icon={TrendingDown} />
        <StatCard title="Savings Rate" value={savingsRate} isCurrency={false} isPercentage icon={Percent} />
        <StatCard title="Median Expense" value={medianTransactionValue / 100} icon={DollarSign} />
        <StatCard title="Daily Tx Count Avg" value={transactionFrequency} isCurrency={false} icon={Calendar} />
      </div>

      {/* Month over Month and Spending over time */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Spending Over Time Chart */}
        <div className="p-6 bg-card border border-border rounded-xl shadow-sm space-y-4 lg:col-span-2 flex flex-col justify-between">
          <div>
            <h3 className="text-xs md:text-sm font-semibold tracking-tight text-foreground">
              Daily Spending Outflow
            </h3>
            <p className="text-[10px] md:text-xs text-muted-foreground mt-0.5">
              Fluctuations in daily expenses over the selected timeline.
            </p>
          </div>

          <div className="relative w-full h-[180px] bg-muted/10 rounded-lg border border-border/40 overflow-hidden py-1">
            {spendingOverTime.length > 0 ? (
              <svg viewBox="0 0 600 180" className="w-full h-full overflow-visible">
                {/* Area Gradient */}
                <defs>
                  <linearGradient id="spendGrad" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="0%" stopColor="var(--color-emerald-500, #10b981)" stopOpacity="0.15" />
                    <stop offset="100%" stopColor="var(--color-emerald-500, #10b981)" stopOpacity="0.0" />
                  </linearGradient>
                </defs>

                {/* Area Fill */}
                <path d={areaPath} fill="url(#spendGrad)" />

                {/* Main Line */}
                <path
                  d={linePath}
                  fill="none"
                  stroke="var(--color-emerald-500, #10b981)"
                  strokeWidth="2"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                />

                {/* Circles on Hover */}
                {lineChartPoints.map((pt, idx) => (
                  <circle
                    key={idx}
                    cx={pt.x}
                    cy={pt.y}
                    r={3}
                    className="fill-emerald-500 dark:fill-emerald-400 stroke-card hover:scale-150 transition-all cursor-pointer"
                  />
                ))}
              </svg>
            ) : (
              <div className="absolute inset-0 flex items-center justify-center text-xs text-muted-foreground">
                No spending data recorded in this range.
              </div>
            )}
          </div>
          <div className="text-[10px] text-muted-foreground leading-normal select-none">
            Hover over points to inspect individual daily outflow sums.
          </div>
        </div>

        {/* Month-over-Month Comparison */}
        <div className="p-6 bg-card border border-border rounded-xl shadow-sm space-y-4 flex flex-col justify-between">
          <div>
            <h3 className="text-xs md:text-sm font-semibold tracking-tight text-foreground">
              Month-over-Month Trend
            </h3>
            <p className="text-[10px] md:text-xs text-muted-foreground mt-0.5">
              Comparison against the preceding period.
            </p>
          </div>

          <div className="space-y-4 flex-1 flex flex-col justify-center">
            {/* Income Comparison */}
            <div className="space-y-2">
              <div className="flex items-center justify-between text-xs">
                <span className="text-muted-foreground font-medium">Monthly Inflow</span>
                <span
                  className={cn(
                    "flex items-center gap-0.5 font-bold",
                    momComparison.income.change >= 0 ? "text-emerald-600" : "text-rose-600"
                  )}
                  aria-label={`Inflow change: ${momComparison.income.change.toFixed(1)}%`}
                >
                  {momComparison.income.change >= 0 ? (
                    <ArrowUpRight className="w-3.5 h-3.5" />
                  ) : (
                    <ArrowDownRight className="w-3.5 h-3.5" />
                  )}
                  {Math.abs(momComparison.income.change).toFixed(1)}%
                </span>
              </div>
              <div className="grid grid-cols-2 gap-4 text-xs select-none">
                <div>
                  <p className="text-[9px] text-muted-foreground uppercase font-semibold">
                    Current Period
                  </p>
                  <p className="font-bold text-foreground">
                    <MoneyDisplay amount={momComparison.income.current} />
                  </p>
                </div>
                <div>
                  <p className="text-[9px] text-muted-foreground uppercase font-semibold">
                    Previous Period
                  </p>
                  <p className="font-semibold text-muted-foreground">
                    <MoneyDisplay amount={momComparison.income.previous} />
                  </p>
                </div>
              </div>
            </div>

            <div className="border-t border-border/50 my-1" />

            {/* Expense Comparison */}
            <div className="space-y-2">
              <div className="flex items-center justify-between text-xs">
                <span className="text-muted-foreground font-medium">Monthly Outflow</span>
                <span
                  className={cn(
                    "flex items-center gap-0.5 font-bold",
                    momComparison.expenses.change <= 0 ? "text-emerald-600" : "text-rose-600"
                  )}
                  aria-label={`Outflow change: ${momComparison.expenses.change.toFixed(1)}%`}
                >
                  {momComparison.expenses.change >= 0 ? (
                    <ArrowUpRight className="w-3.5 h-3.5" />
                  ) : (
                    <ArrowDownRight className="w-3.5 h-3.5" />
                  )}
                  {Math.abs(momComparison.expenses.change).toFixed(1)}%
                </span>
              </div>
              <div className="grid grid-cols-2 gap-4 text-xs select-none">
                <div>
                  <p className="text-[9px] text-muted-foreground uppercase font-semibold">
                    Current Period
                  </p>
                  <p className="font-bold text-foreground">
                    <MoneyDisplay amount={momComparison.expenses.current} />
                  </p>
                </div>
                <div>
                  <p className="text-[9px] text-muted-foreground uppercase font-semibold">
                    Previous Period
                  </p>
                  <p className="font-semibold text-muted-foreground">
                    <MoneyDisplay amount={momComparison.expenses.previous} />
                  </p>
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Heatmap Section */}
      <CalendarHeatmap data={heatmapData} year={currentYear} />

      {/* Category Spend Distribution & Largest Expenses */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Category distribution */}
        <div className="p-6 bg-card border border-border rounded-xl shadow-sm space-y-4 flex flex-col justify-between">
          <div>
            <h3 className="text-xs md:text-sm font-semibold tracking-tight text-foreground">
              Spending Distribution
            </h3>
            <p className="text-[10px] md:text-xs text-muted-foreground mt-0.5">
              Outflow allocation across categories.
            </p>
          </div>

          <div className="space-y-3.5 flex-1 overflow-y-auto max-h-[220px] scrollbar-thin select-none pt-2">
            {categoryDistribution.length > 0 ? (
              categoryDistribution.map((cat) => (
                <div key={cat.category} className="space-y-1.5">
                  <div className="flex items-center justify-between text-xs">
                    <div className="flex items-center gap-1.5">
                      <span className="w-2 h-2 rounded-full shrink-0" style={{ backgroundColor: cat.color }} />
                      <span className="font-medium text-foreground capitalize">{cat.category}</span>
                    </div>
                    <div className="text-muted-foreground">
                      <span className="font-bold text-foreground">${cat.amount.toFixed(2)}</span> ({cat.percentage}%)
                    </div>
                  </div>
                  <div className="w-full h-1.5 bg-muted rounded-full overflow-hidden">
                    <div
                      className="h-full rounded-full transition-all"
                      style={{ width: `${cat.percentage}%`, backgroundColor: cat.color }}
                    />
                  </div>
                </div>
              ))
            ) : (
              <div className="text-center text-xs text-muted-foreground py-12">
                No variable category spends logged in this range.
              </div>
            )}
          </div>
        </div>

        {/* Largest Expenses Table */}
        <div className="p-6 bg-card border border-border rounded-xl shadow-sm lg:col-span-2 space-y-4 flex flex-col justify-between">
          <div>
            <h3 className="text-xs md:text-sm font-semibold tracking-tight text-foreground">
              Largest Spends Ledger
            </h3>
            <p className="text-[10px] md:text-xs text-muted-foreground mt-0.5">
              Peak variable outlays within the targeted timeline.
            </p>
          </div>

          <div className="overflow-x-auto w-full select-none flex-1">
            <table className="w-full text-left border-collapse text-xs">
              <thead>
                <tr className="border-b border-border/80 text-[10px] text-muted-foreground font-semibold uppercase tracking-wider">
                  <th className="py-2.5 px-3">Description</th>
                  <th className="py-2.5 px-3">Category</th>
                  <th className="py-2.5 px-3">Date</th>
                  <th className="py-2.5 px-3 text-right">Amount</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-border/60">
                {largestExpenses.length > 0 ? (
                  largestExpenses.map((tx) => (
                    <tr key={tx.id} className="hover:bg-muted/10 transition-colors">
                      <td className="py-2.5 px-3 font-semibold text-foreground">{tx.description}</td>
                      <td className="py-2.5 px-3">
                        <span className="px-2 py-0.5 rounded-full text-[9px] bg-secondary border border-border text-muted-foreground">
                          {tx.category?.name || "Uncategorized"}
                        </span>
                      </td>
                      <td className="py-2.5 px-3 text-muted-foreground">
                        {new Date(tx.date).toLocaleDateString(undefined, {
                          month: "short",
                          day: "numeric",
                          year: "numeric",
                        })}
                      </td>
                      <td className="py-2.5 px-3 text-right font-bold text-foreground">
                        <MoneyDisplay amount={tx.amount} />
                      </td>
                    </tr>
                  ))
                ) : (
                  <tr>
                    <td colSpan={4} className="py-12 text-center text-muted-foreground">
                      No expense records found.
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>
        </div>
      </div>
    </PageWrapper>
  )
}
