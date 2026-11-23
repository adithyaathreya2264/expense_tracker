import React from "react"
import { redirect } from "next/navigation"
import prisma from "@/lib/prisma"
import {
  calculateIncome,
  calculateExpenses,
} from "@/lib/domain-utils"
import {
  calculateAverageDailySpending,
  calculateSavingsRate,
  calculateMedianTransactionValue,
  calculateTransactionFrequency,
  calculateLargestExpenses,
  calculateHeatmapData,
  calculateSpendingOverTime,
  calculateCategoryDistribution,
  calculateMonthOverMonthComparison,
} from "@/lib/analytics-utils"
import AnalyticsClient from "@/components/analytics/analytics-client"
import { getSessionUser } from "@/lib/auth-session"

interface PageProps {
  searchParams: Promise<{
    startDate?: string
    endDate?: string
  }>
}

export default async function AnalyticsPage({ searchParams }: PageProps) {
  const user = await getSessionUser()
  if (!user) {
    redirect("/login")
  }
  const userId = user.id

  const resolved = await searchParams
  const today = new Date()

  // 1. Resolve date boundaries (default to past 30 days)
  const defaultStart = new Date(today)
  defaultStart.setDate(today.getDate() - 30)

  const startDateStr = resolved.startDate || defaultStart.toISOString().split("T")[0]
  const endDateStr = resolved.endDate || today.toISOString().split("T")[0]

  const start = new Date(startDateStr)
  start.setHours(0, 0, 0, 0)

  const end = new Date(endDateStr)
  end.setHours(23, 59, 59, 999)

  // 2. Resolve date range length to calculate preceding period bounds
  const diffTime = end.getTime() - start.getTime()
  const daysLength = Math.max(Math.ceil(diffTime / (1000 * 60 * 60 * 24)), 1)

  const prevStart = new Date(start)
  prevStart.setDate(start.getDate() - daysLength)

  const prevEnd = new Date(start)
  prevEnd.setMilliseconds(start.getMilliseconds() - 1)

  // 3. Fetch active and previous transactions
  const currentTransactions = await prisma.transaction.findMany({
    where: {
      userId,
      date: {
        gte: start,
        lte: end,
      },
    },
    include: { category: true },
  })

  const previousTransactions = await prisma.transaction.findMany({
    where: {
      userId,
      date: {
        gte: prevStart,
        lte: prevEnd,
      },
    },
  })

  // 4. Fetch full year transactions for the spending heatmap
  const yearStart = new Date(today.getFullYear(), 0, 1, 0, 0, 0, 0)
  const yearEnd = new Date(today.getFullYear(), 11, 31, 23, 59, 59, 999)

  const yearTransactions = await prisma.transaction.findMany({
    where: {
      userId,
      date: {
        gte: yearStart,
        lte: yearEnd,
      },
    },
  })

  // 5. Fetch all categories
  const categories = await prisma.category.findMany({
    where: { userId },
  })

  // 6. Perform analytics math computations
  const incomeTotal = calculateIncome(currentTransactions)
  const expensesTotal = calculateExpenses(currentTransactions)

  const { average: avgDailySpending } = calculateAverageDailySpending(currentTransactions, start, end)
  const savingsRate = calculateSavingsRate(incomeTotal, expensesTotal)
  const medianTransactionValue = calculateMedianTransactionValue(currentTransactions)
  const transactionFrequency = calculateTransactionFrequency(currentTransactions, start, end)

  const largestExpenses = calculateLargestExpenses(currentTransactions, 5)
  const heatmapData = calculateHeatmapData(yearTransactions, today.getFullYear())
  const spendingOverTime = calculateSpendingOverTime(currentTransactions, start, end)
  
  const categoryDistribution = calculateCategoryDistribution(
    currentTransactions,
    categories.map((c) => ({ id: c.id, name: c.name, color: c.color }))
  )

  const momComparison = calculateMonthOverMonthComparison(currentTransactions, previousTransactions)

  return (
    <AnalyticsClient
      startDate={startDateStr}
      endDate={endDateStr}
      avgDailySpending={avgDailySpending}
      savingsRate={savingsRate}
      medianTransactionValue={medianTransactionValue}
      transactionFrequency={transactionFrequency}
      largestExpenses={largestExpenses}
      heatmapData={heatmapData}
      spendingOverTime={spendingOverTime}
      categoryDistribution={categoryDistribution}
      momComparison={momComparison}
    />
  )
}
