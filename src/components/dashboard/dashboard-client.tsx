"use client"

import React, { useTransition } from "react"
import { useRouter, useSearchParams } from "next/navigation"
import PageWrapper from "@/components/layout/page-wrapper"
import { motion, useReducedMotion, AnimatePresence } from "framer-motion"
import { useLayout } from "@/components/layout/layout-context"
import { staggerContainer, staggerItem } from "@/lib/motion"
import {
  Wallet,
  ArrowUpRight,
  ArrowDownRight,
  DollarSign,
  TrendingUp,
  Percent,
  Plus,
} from "lucide-react"
import { Category } from "@prisma/client"

// Import Reusable Components
import StatCard from "@/components/ui/stat-card"
import ChartCard from "@/components/ui/chart-card"
import BudgetProgress from "@/components/ui/budget-progress"
import TransactionItem from "@/components/ui/transaction-item"
import DateRangeSelector, { PeriodType } from "@/components/ui/date-range-selector"
import EmptyState from "@/components/ui/empty-state"
import SkeletonCard from "@/components/ui/skeleton-card"

// Import Charts, Insights, & Modals
import IncomeExpenseChart from "@/components/dashboard/income-expense-chart"
import CategoryDonutChart from "@/components/dashboard/category-donut-chart"
import FinancialInsights from "@/components/dashboard/financial-insights"
import TransactionModal from "../transactions/transaction-modal"

interface DashboardClientProps {
  summary: {
    balance: number
    income: number
    expenses: number
    savings: number
    savingsRate: number
    budgetRemaining: number
    balanceChange: number
    incomeChange: number
    expensesChange: number
    savingsChange: number
    savingsRateChange: number
    budgetRemainingChange: number
  }
  chartData: any[]
  categorySpend: any[]
  budgets: any[]
  transactions: any[]
  insights: any[]
  categories: Category[]
}

export default function DashboardClient({
  summary,
  chartData,
  categorySpend,
  budgets,
  transactions,
  insights,
  categories,
}: DashboardClientProps) {
  const shouldReduceMotion = useReducedMotion()
  const router = useRouter()
  const searchParams = useSearchParams()
  const [isPending, startTransition] = useTransition()
  const { newTransactionOpen, setNewTransactionOpen } = useLayout()

  // Current period from URL
  const activePeriod = (searchParams.get("period") as PeriodType) || "30d"

  const handlePeriodChange = (newPeriod: PeriodType) => {
    startTransition(() => {
      const params = new URLSearchParams(window.location.search)
      params.set("period", newPeriod)
      router.push(`/?${params.toString()}`)
    })
  }

  // Framer Motion staggered grid layouts
  const containerVariants = {
    hidden: { opacity: 0 },
    show: {
      opacity: 1,
      transition: {
        staggerChildren: shouldReduceMotion ? 0 : 0.05,
      },
    },
  }

  const itemVariants = {
    hidden: { opacity: 0, y: 15 },
    show: { opacity: 1, y: 0, transition: { type: "spring" as const, stiffness: 300, damping: 24 } },
  }

  const hasNoTransactions = transactions.length === 0

  return (
    <PageWrapper className="space-y-6">
      {/* Main Header Action Row */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h2 className="text-xl md:text-2xl font-bold tracking-tight">Overview Dashboard</h2>
          <p className="text-xs text-muted-foreground mt-0.5">
            Real-time insights on balances, spending thresholds, and cash flows.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-3 self-start sm:self-auto">
          {/* Period Date Selector */}
          <DateRangeSelector activePeriod={activePeriod} onChange={handlePeriodChange} />

          {/* Quick Transaction Action */}
          <button
            onClick={() => setNewTransactionOpen(true)}
            className="flex items-center gap-1.5 px-3.5 py-2 text-xs font-bold bg-primary text-primary-foreground hover:bg-primary/90 rounded-lg shadow-sm transition-all active:scale-95 select-none"
            title="New transaction (N)"
          >
            <Plus className="w-4 h-4" />
            Add Transaction
          </button>
        </div>
      </div>

      {/* RENDER MODE: Loading Skeletons */}
      {isPending ? (
        <div className="space-y-6">
          {/* 6 Stat Skeletons */}
          <div className="grid grid-cols-2 lg:grid-cols-6 gap-4">
            {[1, 2, 3, 4, 5, 6].map((i) => (
              <SkeletonCard key={i} type="stat" />
            ))}
          </div>

          {/* Main Charts Skeletons */}
          <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
            <SkeletonCard type="chart" className="lg:col-span-2" />
            <SkeletonCard type="chart" />
          </div>

          {/* Secondary Skeletons */}
          <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
            <SkeletonCard type="list" />
            <SkeletonCard type="list" />
            <SkeletonCard type="generic" />
          </div>
        </div>
      ) : hasNoTransactions ? (
        /* RENDER MODE: Empty Placeholders */
        <div className="space-y-6">
          {/* Summary Cards with $0 */}
          <div className="grid grid-cols-2 lg:grid-cols-6 gap-4">
            <StatCard title="Current Balance" value={0} icon={Wallet} />
            <StatCard title="Income" value={0} icon={ArrowUpRight} />
            <StatCard title="Expenses" value={0} icon={ArrowDownRight} />
            <StatCard title="Savings" value={0} icon={DollarSign} />
            <StatCard title="Savings Rate" value={0} isCurrency={false} isPercentage icon={Percent} />
            <StatCard title="Budget Remaining" value={0} icon={TrendingUp} />
          </div>

          {/* Big Empty Placeholder Banner */}
          <EmptyState
            title="No financial activities logged yet"
            description="Get started by manually adding your income and expenses to populate the charts and insights."
            actionButton={
              <button
                onClick={() => setNewTransactionOpen(true)}
                className="flex items-center gap-1.5 px-3.5 py-2 text-xs font-bold bg-primary text-primary-foreground hover:bg-primary/90 rounded-lg shadow-sm transition-all active:scale-95 select-none"
              >
                <Plus className="w-4 h-4" />
                Add Your First Transaction
              </button>
            }
            className="py-20"
          />
        </div>
      ) : (
        /* RENDER MODE: Active Dashboard */
        <motion.div
          variants={containerVariants}
          initial="hidden"
          animate="show"
          className="space-y-6"
        >
          {/* 6 Stats Grid */}
          <motion.div
            variants={itemVariants}
            className="grid grid-cols-2 lg:grid-cols-6 gap-4"
          >
            <StatCard title="Current Balance" value={summary.balance} icon={Wallet} change={summary.balanceChange} />
            <StatCard title="Income" value={summary.income} icon={ArrowUpRight} change={summary.incomeChange} />
            <StatCard title="Expenses" value={summary.expenses} icon={ArrowDownRight} change={summary.expensesChange} />
            <StatCard title="Savings" value={summary.savings} icon={DollarSign} change={summary.savingsChange} />
            <StatCard title="Savings Rate" value={summary.savingsRate} isCurrency={false} isPercentage icon={Percent} change={summary.savingsRateChange} />
            <StatCard title="Budget Remaining" value={summary.budgetRemaining} icon={TrendingUp} change={summary.budgetRemainingChange} />
          </motion.div>

          {/* Main Visuals Grid (Chart vs Donut) */}
          <motion.div
            variants={itemVariants}
            className="grid grid-cols-1 lg:grid-cols-3 gap-6"
          >
            {/* Income vs Expenses Area Chart */}
            <ChartCard
              title="Cash Flow Trend"
              subtitle="Comparison of cash flow inputs vs outputs"
              className="lg:col-span-2"
            >
              <IncomeExpenseChart data={chartData} />
            </ChartCard>

            {/* Category Donut chart */}
            <ChartCard title="Expenses by Category" subtitle="Breakdown of variable spends">
              <CategoryDonutChart data={categorySpend} />
            </ChartCard>
          </motion.div>

          {/* Secondary details grid (Budgets list & Recent transactions) */}
          <motion.div
            variants={itemVariants}
            className="grid grid-cols-1 lg:grid-cols-3 gap-6"
          >
            {/* Budgets Tracker (1 col) */}
            <div className="p-6 bg-card border border-border rounded-xl shadow-sm flex flex-col justify-between space-y-4">
              <div>
                <h3 className="text-sm md:text-base font-semibold tracking-tight">Active Budgets</h3>
                <p className="text-[11px] md:text-xs text-muted-foreground mt-0.5">Limits by spending category</p>
              </div>
              <div className="space-y-4 flex-1">
                {budgets.slice(0, 4).map((bud) => (
                  <BudgetProgress
                    key={bud.category}
                    category={bud.category}
                    spent={bud.spent}
                    limit={bud.limit}
                  />
                ))}
              </div>
            </div>

            {/* Recent Transactions (1 col) */}
            <div className="p-6 bg-card border border-border rounded-xl shadow-sm flex flex-col justify-between space-y-4">
              <div className="flex items-center justify-between">
                <div>
                  <h3 className="text-sm md:text-base font-semibold tracking-tight">Recent ledger</h3>
                  <p className="text-[11px] md:text-xs text-muted-foreground mt-0.5">Recent account actions</p>
                </div>
              </div>
              <motion.div
                variants={shouldReduceMotion ? undefined : staggerContainer}
                initial="hidden"
                animate="visible"
                className="divide-y divide-border/50 flex-1"
              >
                <AnimatePresence>
                  {transactions.slice(0, 5).map((tx) => (
                    <motion.div key={tx.id} variants={shouldReduceMotion ? undefined : staggerItem}>
                      <TransactionItem transaction={tx} />
                    </motion.div>
                  ))}
                </AnimatePresence>
              </motion.div>
            </div>

            {/* Insights Panel (1 col) */}
            <FinancialInsights insights={insights} />
          </motion.div>
        </motion.div>
      )}

      {/* Add Transaction Modal — also responds to global keyboard shortcut N */}
      <TransactionModal
        isOpen={newTransactionOpen}
        onClose={() => setNewTransactionOpen(false)}
        categories={categories}
      />
    </PageWrapper>
  )
}
