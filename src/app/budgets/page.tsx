import React from "react"
import { redirect } from "next/navigation"
import prisma from "@/lib/prisma"
import { getRemainingDaysInMonth, calculateSpendingProjection } from "@/lib/domain-utils"
import BudgetsClient from "@/components/budgets/budgets-client"
import { getSessionUser } from "@/lib/auth-session"

interface PageProps {
  searchParams: Promise<{
    month?: string
    year?: string
  }>
}

export default async function BudgetsPage({ searchParams }: PageProps) {
  const user = await getSessionUser()
  if (!user) {
    redirect("/login")
  }
  const userId = user.id

  const resolved = await searchParams
  const today = new Date()

  // 1. Resolve month & year (default to current calendar month/year)
  const month = resolved.month ? parseInt(resolved.month, 10) : today.getMonth() + 1
  const year = resolved.year ? parseInt(resolved.year, 10) : today.getFullYear()

  // 2. Resolve start/end boundaries for the targeted month
  const startDate = new Date(year, month - 1, 1, 0, 0, 0, 0)
  const endDate = new Date(year, month, 0, 23, 59, 59, 999)

  // 3. Fetch budgets config
  const budgets = await prisma.budget.findMany({
    where: {
      userId,
      month,
      year,
    },
    include: {
      category: true,
    },
  })

  // 4. Fetch transactions within the target month
  const transactions = await prisma.transaction.findMany({
    where: {
      userId,
      date: {
        gte: startDate,
        lte: endDate,
      },
    },
  })

  // 5. Fetch all user categories
  const categories = await prisma.category.findMany({
    where: { userId },
  })

  // Map category to total expenses spent in cents
  const categorySpentMap: Record<string, number> = {}
  const expenseTransactions = transactions.filter((t) => t.type === "expense")
  expenseTransactions.forEach((t) => {
    categorySpentMap[t.categoryId] = (categorySpentMap[t.categoryId] ?? 0) + t.amount
  })

  // 6. Check if we are viewing the current calendar month/year
  const isCurrentMonth = month === today.getMonth() + 1 && year === today.getFullYear()
  const remainingDays = getRemainingDaysInMonth(isCurrentMonth ? today : endDate)

  // 7. Format budget items and calculate spending projections
  const formattedBudgets = budgets.map((b) => {
    const spent = categorySpentMap[b.categoryId] ?? 0

    // Extract dates of expense transactions for this specific category for projection velocity
    const categoryTxDates = expenseTransactions
      .filter((t) => t.categoryId === b.categoryId)
      .map((t) => new Date(t.date))
    
    // Only calculate EOM projections if viewing the current active month
    const projectedSpent = isCurrentMonth
      ? calculateSpendingProjection(spent, today, categoryTxDates)
      : null

    return {
      id: b.id,
      limit: b.limit,
      month: b.month,
      year: b.year,
      categoryId: b.categoryId,
      category: b.category,
      spent,
      remainingDays,
      projectedSpent,
    }
  })

  // 8. Calculate aggregate sums
  const totalBudgeted = budgets.reduce((sum, b) => sum + b.limit, 0)
  const totalSpent = formattedBudgets.reduce((sum, b) => sum + b.spent, 0)

  return (
    <BudgetsClient
      budgets={formattedBudgets}
      categories={categories}
      activeMonth={month}
      activeYear={year}
      totalBudgeted={totalBudgeted}
      totalSpent={totalSpent}
    />
  )
}
