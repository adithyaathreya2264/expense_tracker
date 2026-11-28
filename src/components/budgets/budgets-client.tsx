"use client"

import React, { useState, useTransition } from "react"
import { useRouter, useSearchParams } from "next/navigation"
import PageWrapper from "@/components/layout/page-wrapper"
import {
  Plus,
  RefreshCw,
  Copy,
  CheckCircle2,
  AlertTriangle,
  Flame,
  Info,
} from "lucide-react"
import { Category } from "@prisma/client"
import MoneyDisplay from "../ui/money-display"
import BudgetModal from "./budget-modal"
import { copyPreviousMonthBudgetsAction } from "@/lib/actions/budgets"
import { cn } from "@/lib/utils"
import { motion } from "framer-motion"

interface BudgetsClientProps {
  budgets: any[]
  categories: Category[]
  activeMonth: number
  activeYear: number
  totalBudgeted: number
  totalSpent: number
}

export default function BudgetsClient({
  budgets,
  categories,
  activeMonth,
  activeYear,
  totalBudgeted,
  totalSpent,
}: BudgetsClientProps) {
  const router = useRouter()
  const searchParams = useSearchParams()
  const [isPending, startTransition] = useTransition()

  // Modal states
  const [modalOpen, setModalOpen] = useState(false)
  const [selectedBudget, setSelectedBudget] = useState<any | null>(null)
  const [statusMessage, setStatusMessage] = useState<{ type: "success" | "error"; text: string } | null>(null)

  const months = [
    "January", "February", "March", "April", "May", "June",
    "July", "August", "September", "October", "November", "December"
  ]

  const years = [2024, 2025, 2026, 2027]

  const handleMonthChange = (e: React.ChangeEvent<HTMLSelectElement>) => {
    const val = e.target.value
    startTransition(() => {
      const params = new URLSearchParams(searchParams.toString())
      params.set("month", val)
      router.push(`/budgets?${params.toString()}`)
    })
  }

  const handleYearChange = (e: React.ChangeEvent<HTMLSelectElement>) => {
    const val = e.target.value
    startTransition(() => {
      const params = new URLSearchParams(searchParams.toString())
      params.set("year", val)
      router.push(`/budgets?${params.toString()}`)
    })
  }

  const handleCopyPrevious = async () => {
    setStatusMessage(null)
    startTransition(async () => {
      try {
        const res = await copyPreviousMonthBudgetsAction(activeMonth, activeYear)
        if (res.success) {
          setStatusMessage({
            type: "success",
            text: `Successfully copied ${res.copiedCount} budget configurations from the previous month.`,
          })
        } else {
          setStatusMessage({ type: "error", text: res.error || "Failed to copy budgets" })
        }
      } catch (err: any) {
        setStatusMessage({ type: "error", text: err.message || "An error occurred" })
      }
    })
  }

  const handleEdit = (bud: any) => {
    setSelectedBudget(bud)
    setModalOpen(true)
  }

  const handleAdd = () => {
    setSelectedBudget(null)
    setModalOpen(true)
  }

  const overallPercent = totalBudgeted > 0 ? (totalSpent / totalBudgeted) * 100 : 0

  return (
    <PageWrapper className="space-y-6">
      {/* Header Actions */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h2 className="text-xl font-bold tracking-tight">Budgets Manager</h2>
          <p className="text-xs text-muted-foreground">
            Configure monthly category limits and track visual consumption curves.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-3 self-start sm:self-auto select-none">
          {/* Month/Year Selectors */}
          <div className="flex items-center gap-2 bg-muted/40 p-1 rounded-lg border border-border/80">
            <select
              value={activeMonth}
              onChange={handleMonthChange}
              className="text-xs px-2 py-1 bg-transparent focus:outline-none font-semibold cursor-pointer border-none"
            >
              {months.map((m, idx) => (
                <option key={m} value={idx + 1}>
                  {m}
                </option>
              ))}
            </select>
            <select
              value={activeYear}
              onChange={handleYearChange}
              className="text-xs px-2 py-1 bg-transparent focus:outline-none font-semibold cursor-pointer border-none"
            >
              {years.map((y) => (
                <option key={y} value={y}>
                  {y}
                </option>
              ))}
            </select>
          </div>

          <button
            onClick={handleAdd}
            className="flex items-center gap-1.5 px-3.5 py-1.5 text-xs font-semibold bg-primary text-primary-foreground hover:bg-primary/95 rounded-lg shadow-sm transition-colors"
          >
            <Plus className="w-4 h-4" />
            Set Budget
          </button>
        </div>
      </div>

      {/* Copy / Action Status Notifications */}
      {statusMessage && (
        <div
          className={cn(
            "p-3 rounded-xl border text-xs font-medium flex items-center justify-between",
            statusMessage.type === "success"
              ? "bg-emerald-500/10 border-emerald-500/20 text-emerald-600 dark:text-emerald-400"
              : "bg-rose-500/10 border-rose-500/20 text-rose-600 dark:text-rose-400"
          )}
        >
          <span>{statusMessage.text}</span>
          <button
            onClick={() => setStatusMessage(null)}
            className="text-[10px] underline hover:no-underline pl-2 font-bold cursor-pointer"
          >
            Dismiss
          </button>
        </div>
      )}

      {/* Overview Card */}
      <div className="p-6 bg-card border border-border rounded-xl shadow-sm grid grid-cols-1 md:grid-cols-3 gap-6 relative overflow-hidden">
        {isPending && (
          <div className="absolute inset-0 bg-background/50 flex items-center justify-center z-10 backdrop-blur-[1px]">
            <RefreshCw className="w-5 h-5 animate-spin text-primary" />
          </div>
        )}

        <div className="space-y-1">
          <p className="text-[10px] font-semibold text-muted-foreground uppercase tracking-wider">
            Total Budgeted Limits
          </p>
          <p className="text-xl md:text-2xl font-bold tracking-tight text-foreground">
            <MoneyDisplay amount={totalBudgeted} />
          </p>
        </div>

        <div className="space-y-1">
          <p className="text-[10px] font-semibold text-muted-foreground uppercase tracking-wider">
            Actual Spends Total
          </p>
          <p className="text-xl md:text-2xl font-bold tracking-tight text-foreground">
            <MoneyDisplay amount={totalSpent} />
          </p>
        </div>

        <div className="space-y-2">
          <div className="flex items-center justify-between text-[10px] font-semibold text-muted-foreground uppercase">
            <span>Overall Consumed</span>
            <span className={cn(overallPercent > 100 ? "text-rose-600" : "text-foreground")}>
              {overallPercent.toFixed(1)}%
            </span>
          </div>
          <div className="w-full h-2 bg-muted rounded-full overflow-hidden">
            <motion.div
              initial={{ width: 0 }}
              animate={{ width: `${Math.min(overallPercent, 100)}%` }}
              transition={{ duration: 0.5, ease: "easeOut" }}
              className={cn(
                "h-full rounded-full transition-colors",
                overallPercent > 100
                  ? "bg-rose-500"
                  : overallPercent > 80
                  ? "bg-amber-500"
                  : "bg-emerald-500"
              )}
            />
          </div>
        </div>
      </div>

      {/* Copy Trigger Banner if Empty */}
      {budgets.length === 0 && (
        <div className="p-6 bg-muted/30 border border-border/80 rounded-xl text-center space-y-4">
          <p className="text-xs text-muted-foreground">
            No spending budgets configured for {months[activeMonth - 1]} {activeYear}.
          </p>
          <div className="flex items-center justify-center gap-3">
            <button
              onClick={handleCopyPrevious}
              disabled={isPending}
              className="inline-flex items-center gap-1.5 px-3.5 py-1.5 bg-secondary hover:bg-muted border border-border text-xs font-semibold rounded-lg disabled:opacity-50 transition-colors"
            >
              <Copy className="w-3.5 h-3.5" />
              Copy Previous Month&apos;s Budgets
            </button>
            <button
              onClick={handleAdd}
              className="inline-flex items-center gap-1.5 px-3.5 py-1.5 bg-primary text-primary-foreground hover:bg-primary/95 text-xs font-semibold rounded-lg shadow-sm transition-colors"
            >
              <Plus className="w-3.5 h-3.5" />
              Create First Budget
            </button>
          </div>
        </div>
      )}

      {/* Budgets Grid */}
      {budgets.length > 0 && (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {budgets.map((bud) => {
            const consumedPercent = bud.limit > 0 ? (bud.spent / bud.limit) * 100 : 0
            const remaining = bud.limit - bud.spent
            const isOver = remaining < 0

            // Determine status state based on spent vs limit
            let statusText = "On Track"
            let StatusIcon = CheckCircle2
            let statusStyle = "text-emerald-600 bg-emerald-500/10 border-emerald-500/20"

            if (consumedPercent > 100) {
              statusText = "Over Budget"
              StatusIcon = Flame
              statusStyle = "text-rose-600 bg-rose-500/10 border-rose-500/20"
            } else if (consumedPercent > 80) {
              statusText = "Near Limit"
              StatusIcon = AlertTriangle
              statusStyle = "text-amber-600 bg-amber-500/10 border-amber-500/20"
            }

            return (
              <div
                key={bud.id}
                onClick={() => handleEdit(bud)}
                className="p-6 bg-card border border-border hover:border-border/120 rounded-xl shadow-sm hover:shadow transition-all cursor-pointer space-y-4 flex flex-col justify-between"
              >
                {/* Header Category & Status */}
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-2">
                    <span
                      className="w-2.5 h-2.5 rounded-full shrink-0"
                      style={{ backgroundColor: bud.category.color }}
                    />
                    <h3 className="text-sm font-semibold tracking-tight capitalize">
                      {bud.category.name}
                    </h3>
                  </div>

                  {/* Status Badge (Accessibly styled with labels and matching icons) */}
                  <span
                    className={cn(
                      "flex items-center gap-1 px-2 py-0.5 rounded-full text-[9px] font-bold border capitalize",
                      statusStyle
                    )}
                    role="status"
                    aria-label={`Status: ${statusText}`}
                  >
                    <StatusIcon className="w-3 h-3" />
                    {statusText}
                  </span>
                </div>

                {/* Spent / Limits values */}
                <div className="space-y-1">
                  <div className="flex items-end justify-between">
                    <div>
                      <p className="text-[10px] text-muted-foreground uppercase font-semibold">
                        Spent
                      </p>
                      <p className="text-base font-bold text-foreground">
                        <MoneyDisplay amount={bud.spent} />
                      </p>
                    </div>
                    <div className="text-right">
                      <p className="text-[10px] text-muted-foreground uppercase font-semibold">
                        Limit
                      </p>
                      <p className="text-xs font-semibold text-muted-foreground">
                        <MoneyDisplay amount={bud.limit} />
                      </p>
                    </div>
                  </div>

                  {/* Progress Bar */}
                  <div className="w-full h-1.5 bg-muted rounded-full overflow-hidden">
                    <motion.div
                      initial={{ width: 0 }}
                      animate={{ width: `${Math.min(consumedPercent, 100)}%` }}
                      transition={{ duration: 0.4, ease: "easeOut" }}
                      className={cn(
                        "h-full rounded-full",
                        consumedPercent > 100
                          ? "bg-rose-500"
                          : consumedPercent > 80
                          ? "bg-amber-500"
                          : "bg-emerald-500"
                      )}
                    />
                  </div>
                </div>

                {/* Remaining Amount & Days */}
                <div className="pt-2 border-t border-border/50 grid grid-cols-2 gap-2 text-xs select-none">
                  <div>
                    <p className="text-[9px] text-muted-foreground font-semibold uppercase">
                      {isOver ? "Overdraft" : "Remaining"}
                    </p>
                    <p className="font-semibold text-xs">
                      <MoneyDisplay amount={remaining} />
                    </p>
                  </div>

                  <div className="text-right">
                    <p className="text-[9px] text-muted-foreground font-semibold uppercase">
                      Time Left
                    </p>
                    <p className="font-semibold text-xs text-foreground">
                      {bud.remainingDays} {bud.remainingDays === 1 ? "day" : "days"}
                    </p>
                  </div>
                </div>

                {/* End of Month Velocity spending projection */}
                {bud.projectedSpent !== null && (
                  <div className="p-2 bg-muted/40 rounded-lg flex items-start gap-1.5 text-[10px] text-muted-foreground leading-normal select-none">
                    <Info className="w-3.5 h-3.5 shrink-0 text-muted-foreground/80 mt-0.5" />
                    <div>
                      <span className="font-medium text-foreground">Estimate EOM Outflow: </span>
                      <span className={cn(bud.projectedSpent > bud.limit ? "text-rose-600 font-bold" : "text-foreground font-semibold")}>
                        <MoneyDisplay amount={bud.projectedSpent} />
                      </span>
                      <span className="block text-[8px] text-muted-foreground/80 mt-0.5">
                        (Projection estimate based on current velocity)
                      </span>
                    </div>
                  </div>
                )}
              </div>
            )
          })}
        </div>
      )}

      {/* Create / Edit Modal */}
      <BudgetModal
        isOpen={modalOpen}
        onClose={() => {
          setModalOpen(false)
          setSelectedBudget(null)
        }}
        categories={categories}
        budget={selectedBudget}
        month={activeMonth}
        year={activeYear}
      />
    </PageWrapper>
  )
}
