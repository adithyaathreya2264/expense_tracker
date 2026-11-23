import React from "react"
import { redirect } from "next/navigation"
import prisma from "@/lib/prisma"
import {
  calculateIncome,
  calculateExpenses,
  calculateBalance,
  calculateSavings,
  calculateSavingsRate,
  calculateCategoryTotals,
} from "@/lib/domain-utils"
import DashboardClient from "@/components/dashboard/dashboard-client"
import { getSessionUser } from "@/lib/auth-session"

// Statically map category limits in cents
const CATEGORY_LIMITS: Record<string, number> = {
  housing: 180000,      // $1,800
  groceries: 60000,     // $600
  utilities: 50000,     // $500
  entertainment: 30000, // $300
  transport: 25000,     // $250
}

interface PageProps {
  searchParams: Promise<{ period?: string }>
}

export default async function DashboardPage({ searchParams }: PageProps) {
  const user = await getSessionUser()
  if (!user) {
    redirect("/login")
  }
  const userId = user.id

  const resolvedParams = await searchParams
  const period = resolvedParams.period || "30d"

  // 1. Resolve date boundaries for current and previous periods
  const today = new Date()
  let daysLimit = 30
  if (period === "6m") daysLimit = 180
  if (period === "12m") daysLimit = 365

  const currentDateLimit = new Date(today)
  currentDateLimit.setDate(today.getDate() - daysLimit)

  const previousDateLimit = new Date(today)
  previousDateLimit.setDate(today.getDate() - daysLimit * 2)

  // 2. Fetch current and previous transactions
  const currentTransactions = await prisma.transaction.findMany({
    where: {
      userId,
      date: {
        gte: currentDateLimit,
      },
    },
    include: { category: true },
  })

  const previousTransactions = await prisma.transaction.findMany({
    where: {
      userId,
      date: {
        gte: previousDateLimit,
        lt: currentDateLimit,
      },
    },
  })

  // 3. Fetch user categories and current month budgets
  const categories = await prisma.category.findMany({
    where: { userId },
  })

  const currentMonth = today.getMonth() + 1
  const currentYear = today.getFullYear()
  const dbBudgets = await prisma.budget.findMany({
    where: {
      userId,
      month: currentMonth,
      year: currentYear,
    },
  })

  // 4. Calculate current values
  const income = calculateIncome(currentTransactions)
  const expenses = calculateExpenses(currentTransactions)
  const balance = calculateBalance(currentTransactions)
  const savings = calculateSavings(currentTransactions)
  const savingsRate = calculateSavingsRate(currentTransactions)

  // 5. Calculate previous values for trend changes
  const prevIncome = calculateIncome(previousTransactions)
  const prevExpenses = calculateExpenses(previousTransactions)
  const prevBalance = calculateBalance(previousTransactions)
  const prevSavings = calculateSavings(previousTransactions)
  const prevSavingsRate = calculateSavingsRate(previousTransactions)

  const getPercentageChange = (curr: number, prev: number) => {
    if (prev === 0) return 0
    return ((curr - prev) / prev) * 100
  }

  // 6. Map category budget limits and calculate budget totals
  const categoryTotals = calculateCategoryTotals(
    currentTransactions.map((t) => ({
      amount: t.amount,
      type: t.type,
      categoryId: t.categoryId,
    })),
    categories.map((c) => ({
      id: c.id,
      name: c.name,
      color: c.color,
    }))
  )

  const baseBudgetLimit = dbBudgets.length > 0
    ? dbBudgets.reduce((sum, b) => sum + b.limit, 0)
    : Object.values(CATEGORY_LIMITS).reduce((sum, lim) => sum + lim, 0)

  // Scale monthly budget to match the active period timeframe (30d = 1x, 6m = 6x, 12m = 12x)
  const periodMultiplier = daysLimit / 30
  const totalBudgetLimit = Math.round(baseBudgetLimit * periodMultiplier)

  const budgetRemaining = Math.max(totalBudgetLimit - expenses, 0)
  const prevBudgetRemaining = Math.max(totalBudgetLimit - prevExpenses, 0)

  const summary = {
    balance: balance,
    income: income,
    expenses: expenses,
    savings: savings,
    savingsRate,
    budgetRemaining: budgetRemaining,
    balanceChange: getPercentageChange(balance, prevBalance),
    incomeChange: getPercentageChange(income, prevIncome),
    expensesChange: getPercentageChange(expenses, prevExpenses),
    savingsChange: getPercentageChange(savings, prevSavings),
    savingsRateChange: savingsRate - prevSavingsRate,
    budgetRemainingChange: getPercentageChange(budgetRemaining, prevBudgetRemaining),
  }

  // 7. Format dynamic Category Spends for client charts
  const categorySpend = categoryTotals
    .filter((ct) => ct.amount > 0)
    .map((ct) => ({
      category: ct.category,
      amount: ct.amount,
      percentage: ct.percentage,
      color: ct.color,
    }))

  // 8. Build budgets overview using database limits
  const budgetsList = categories
    .filter((c) => c.name.toLowerCase() !== "salary")
    .map((c) => {
      const dbBudget = dbBudgets.find((b) => b.categoryId === c.id)
      const limit = dbBudget ? dbBudget.limit : (CATEGORY_LIMITS[c.name.toLowerCase()] ?? 10000)
      const totalSpentObj = categoryTotals.find((ct) => ct.category === c.name)
      const spent = totalSpentObj ? totalSpentObj.amount : 0
      return {
        category: c.name,
        spent: spent,
        limit: limit,
      }
    })

  // 9. Format Recent transactions list
  const recentTransactions = currentTransactions
    .sort((a, b) => b.date.getTime() - a.date.getTime())
    .map((t) => ({
      id: t.id,
      description: t.description,
      category: t.category.name,
      date: t.date.toISOString(),
      amount: t.amount,
      type: t.type,
      status: "completed",
      account: t.paymentMethod,
    }))

  // 10. Generate chart coordinates based on timeframe
  const chartData = generateChartData(currentTransactions, period)

  // 11. Compile dynamic alerts / insights
  const insights = generateInsights(summary, budgetsList)

  return (
    <DashboardClient
      summary={summary}
      chartData={chartData}
      categorySpend={categorySpend}
      budgets={budgetsList}
      transactions={recentTransactions}
      insights={insights}
      categories={categories}
    />
  )
}

/**
 * Groups transactions into chart coordinates.
 */
function generateChartData(transactions: any[], period: string) {
  const map: Record<string, { income: number; expenses: number }> = {}

  if (period === "30d") {
    // Group by weeks (W1 to W4)
    const weeks = ["W1", "W2", "W3", "W4"]
    weeks.forEach((w) => (map[w] = { income: 0, expenses: 0 }))

    const today = new Date()
    transactions.forEach((t) => {
      const diffTime = today.getTime() - new Date(t.date).getTime()
      const diffDays = Math.floor(diffTime / (1000 * 60 * 60 * 24))
      const weekIdx = Math.min(Math.floor(diffDays / 7.5), 3) // partition 30 days into 4 slots
      const key = weeks[3 - weekIdx]
      if (map[key]) {
        if (t.type === "income") map[key].income += t.amount
        else map[key].expenses += t.amount
      }
    })

    return weeks.map((w) => ({ label: w, ...map[w] }))
  } else {
    // Group by months (e.g. Mar, Apr, May, etc.)
    const months = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"]
    const today = new Date()
    const labelOrder: string[] = []

    const numMonths = period === "6m" ? 6 : 12
    for (let i = numMonths - 1; i >= 0; i--) {
      const d = new Date(today.getFullYear(), today.getMonth() - i, 1)
      const label = months[d.getMonth()]
      labelOrder.push(label)
      map[label] = { income: 0, expenses: 0 }
    }

    transactions.forEach((t) => {
      const d = new Date(t.date)
      const label = months[d.getMonth()]
      if (map[label]) {
        if (t.type === "income") map[label].income += t.amount
        else map[label].expenses += t.amount
      }
    })

    return labelOrder.map((l) => ({ label: l, ...map[l] }))
  }
}

/**
 * Formulates user alerts.
 */
function generateInsights(summary: any, budgets: any[]) {
  const list = []

  // Savings rate trigger
  if (summary.savingsRate > 50) {
    list.push({
      id: "ins-1",
      title: "Excellent Savings Behavior",
      description: `Your savings rate is at ${summary.savingsRate.toFixed(1)}%. You saved $${(summary.savings / 100).toFixed(2)} this period.`,
      type: "success" as const,
    })
  } else if (summary.savingsRate > 20) {
    list.push({
      id: "ins-1",
      title: "Healthy Savings Progress",
      description: `Saving rate is ${summary.savingsRate.toFixed(1)}%, consistent with wealth-building models.`,
      type: "info" as const,
    })
  } else {
    list.push({
      id: "ins-1",
      title: "Savings Alert",
      description: `Savings rate of ${summary.savingsRate.toFixed(1)}% is under the standard 20% target. Review variable expenses.`,
      type: "warning" as const,
    })
  }

  // Budget exceeded trigger
  const exceededCount = budgets.filter((b) => b.spent > b.limit).length
  if (exceededCount > 0) {
    list.push({
      id: "ins-2",
      title: "Overbudget Limit Warning",
      description: `You have exceeded your limit in ${exceededCount} spending ${exceededCount === 1 ? "category" : "categories"}.`,
      type: "warning" as const,
    })
  }

  // General check
  if (summary.expensesChange < 0) {
    list.push({
      id: "ins-3",
      title: "Expenses Decreased",
      description: `Your monthly variable outflow dropped by ${Math.abs(summary.expensesChange).toFixed(1)}% vs the previous period.`,
      type: "success" as const,
    })
  } else {
    list.push({
      id: "ins-3",
      title: "Outflows Increased",
      description: `Outflows grew by ${summary.expensesChange.toFixed(1)}% compared to the previous period.`,
      type: "info" as const,
    })
  }

  return list
}
