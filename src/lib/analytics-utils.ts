interface CalcTx {
  amount: number
  type: string
  date: Date | string
  categoryId: string
  category?: { name: string; color: string }
}

interface CalcCategory {
  id: string
  name: string
  color: string
}

/**
 * Format a Date object to YYYY-MM-DD in local timezone.
 */
function toLocalDateString(d: Date): string {
  const year = d.getFullYear()
  const month = String(d.getMonth() + 1).padStart(2, "0")
  const day = String(d.getDate()).padStart(2, "0")
  return `${year}-${month}-${day}`
}

/**
 * Calculates Month-over-Month comparison values (income and expenses).
 */
export function calculateMonthOverMonthComparison(currentTxs: CalcTx[], prevTxs: CalcTx[]) {
  const currentIncome = currentTxs.filter((t) => t.type === "income").reduce((sum, t) => sum + t.amount, 0)
  const currentExpenses = currentTxs.filter((t) => t.type === "expense").reduce((sum, t) => sum + t.amount, 0)

  const prevIncome = prevTxs.filter((t) => t.type === "income").reduce((sum, t) => sum + t.amount, 0)
  const prevExpenses = prevTxs.filter((t) => t.type === "expense").reduce((sum, t) => sum + t.amount, 0)

  const getPercentChange = (curr: number, prev: number) => {
    if (prev === 0) return 0
    return ((curr - prev) / prev) * 100
  }

  return {
    income: {
      current: currentIncome,
      previous: prevIncome,
      change: getPercentChange(currentIncome, prevIncome),
    },
    expenses: {
      current: currentExpenses,
      previous: prevExpenses,
      change: getPercentChange(currentExpenses, prevExpenses),
    },
  }
}

/**
 * Calculates savings rate based on income and expense totals in cents.
 */
export function calculateSavingsRate(income: number, expenses: number): number {
  if (income <= 0) return 0
  const savings = income - expenses
  if (savings <= 0) return 0
  return parseFloat(((savings / income) * 100).toFixed(1))
}

/**
 * Calculates average daily spending (expenses only).
 * Clamps future dates to current system time to prevent dilution of averages.
 */
export function calculateAverageDailySpending(
  transactions: CalcTx[],
  startDate: Date,
  endDate: Date
): { average: number; totalDays: number } {
  const expenses = transactions.filter((t) => t.type === "expense" && new Date(t.date) <= new Date())
  const totalSpent = expenses.reduce((sum, t) => sum + t.amount, 0)

  const today = new Date()
  let clampedEnd = new Date(endDate)
  if (clampedEnd > today) {
    clampedEnd = today
  }

  const diffTime = clampedEnd.getTime() - startDate.getTime()
  const totalDays = Math.max(Math.ceil(diffTime / (1000 * 60 * 60 * 24)), 1)

  return {
    average: Math.round(totalSpent / totalDays),
    totalDays,
  }
}

/**
 * Computes median transaction value (expenses only).
 */
export function calculateMedianTransactionValue(transactions: CalcTx[]): number {
  const expenses = transactions
    .filter((t) => t.type === "expense")
    .map((t) => t.amount)
    .sort((a, b) => a - b)

  if (expenses.length === 0) return 0

  const mid = Math.floor(expenses.length / 2)
  if (expenses.length % 2 !== 0) {
    return expenses[mid]
  } else {
    return Math.round((expenses[mid - 1] + expenses[mid]) / 2)
  }
}

/**
 * Computes average transaction frequency (transactions count per day).
 * Clamps end date to current day if in future.
 */
export function calculateTransactionFrequency(
  transactions: CalcTx[],
  startDate: Date,
  endDate: Date
): number {
  const today = new Date()
  let clampedEnd = new Date(endDate)
  if (clampedEnd > today) {
    clampedEnd = today
  }

  const diffTime = clampedEnd.getTime() - startDate.getTime()
  const totalDays = Math.max(Math.ceil(diffTime / (1000 * 60 * 60 * 24)), 1)

  const rate = transactions.length / totalDays
  return parseFloat(rate.toFixed(2))
}

/**
 * Lists the largest expense items.
 */
export function calculateLargestExpenses(transactions: CalcTx[], count: number = 5): CalcTx[] {
  return [...transactions]
    .filter((t) => t.type === "expense")
    .sort((a, b) => b.amount - a.amount)
    .slice(0, count)
}

/**
 * Groups spending by calendar dates for the GitHub spending heatmap.
 * Values are stored as date-string keys mapping to expense sums in cents.
 */
export function calculateHeatmapData(transactions: CalcTx[], year: number): Record<string, number> {
  const heatmap: Record<string, number> = {}
  const todayStr = new Date().toDateString()
  const todayTime = new Date(todayStr).getTime()

  transactions.forEach((t) => {
    if (t.type !== "expense") return

    const d = new Date(t.date)
    if (d.getFullYear() !== year) return

    // Avoid future dates
    if (d.getTime() > todayTime) return

    const dateStr = toLocalDateString(d)
    heatmap[dateStr] = (heatmap[dateStr] ?? 0) + t.amount
  })

  return heatmap
}

/**
 * Groups transaction totals (income and expense) over time segments (e.g., daily).
 */
export function calculateSpendingOverTime(transactions: CalcTx[], startDate: Date, endDate: Date) {
  const map: Record<string, { income: number; expenses: number }> = {}

  const start = new Date(startDate)
  const end = new Date(endDate)
  const d = new Date(start)

  while (d <= end) {
    const key = toLocalDateString(d)
    map[key] = { income: 0, expenses: 0 }
    d.setDate(d.getDate() + 1)
  }

  transactions.forEach((t) => {
    const dateStr = toLocalDateString(new Date(t.date))
    if (map[dateStr]) {
      if (t.type === "income") {
        map[dateStr].income += t.amount / 100
      } else {
        map[dateStr].expenses += t.amount / 100
      }
    }
  })

  return Object.entries(map)
    .map(([date, vals]) => ({
      date,
      income: vals.income,
      expenses: vals.expenses,
    }))
    .sort((a, b) => a.date.localeCompare(b.date))
}

export interface CategoryDistributionResult {
  category: string
  amount: number
  percentage: number
  color: string
}

/**
 * Groups spending distribution by category.
 */
export function calculateCategoryDistribution(
  transactions: CalcTx[],
  categories: CalcCategory[]
): CategoryDistributionResult[] {
  const expenses = transactions.filter((t) => t.type === "expense")
  const totalExpenses = expenses.reduce((sum, t) => sum + t.amount, 0)

  const totalsMap: Record<string, number> = {}
  expenses.forEach((t) => {
    totalsMap[t.categoryId] = (totalsMap[t.categoryId] ?? 0) + t.amount
  })

  const results = categories.map((c) => {
    const amount = totalsMap[c.id] ?? 0
    const percentage = totalExpenses > 0 ? (amount / totalExpenses) * 100 : 0
    return {
      category: c.name,
      amount: amount / 100, // dollars
      percentage: parseFloat(percentage.toFixed(1)),
      color: c.color,
    }
  })

  return results.filter((r) => r.amount > 0).sort((a, b) => b.amount - a.amount)
}
