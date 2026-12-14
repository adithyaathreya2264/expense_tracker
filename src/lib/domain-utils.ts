export interface TransactionForCalc {
  amount: number // in cents
  type: "income" | "expense" | string
  categoryId: string
}

export interface CategoryForCalc {
  id: string
  name: string
  color: string
}

/**
 * Calculates total income in cents.
 */
export function calculateIncome(transactions: TransactionForCalc[]): number {
  return transactions
    .filter((tx) => tx.type === "income")
    .reduce((sum, tx) => sum + tx.amount, 0)
}

/**
 * Calculates total expenses in cents.
 */
export function calculateExpenses(transactions: TransactionForCalc[]): number {
  return transactions
    .filter((tx) => tx.type === "expense")
    .reduce((sum, tx) => sum + tx.amount, 0)
}

/**
 * Calculates net balance in cents (incomes - expenses).
 */
export function calculateBalance(transactions: TransactionForCalc[]): number {
  const income = calculateIncome(transactions)
  const expenses = calculateExpenses(transactions)
  return income - expenses
}

/**
 * Calculates net savings in cents (income - expenses).
 * Returns 0 if savings are negative.
 */
export function calculateSavings(transactions: TransactionForCalc[]): number {
  const income = calculateIncome(transactions)
  const expenses = calculateExpenses(transactions)
  const savings = income - expenses
  return Math.max(savings, 0)
}

/**
 * Calculates the savings rate percentage (savings / income * 100).
 * Safe guards against zero or negative incomes.
 */
export function calculateSavingsRate(transactions: TransactionForCalc[]): number {
  const income = calculateIncome(transactions)
  if (income <= 0) return 0.0

  const savings = calculateSavings(transactions)
  const rate = (savings / income) * 100
  return parseFloat(rate.toFixed(1))
}

export interface CategoryTotalResult {
  category: string
  amount: number // in cents
  percentage: number
  color: string
}

/**
 * Computes spending grouped by category.
 * Returns percentages relative to total expenses.
 */
export function calculateCategoryTotals(
  transactions: TransactionForCalc[],
  categories: CategoryForCalc[]
): CategoryTotalResult[] {
  const expenses = transactions.filter((tx) => tx.type === "expense")
  const totalExpenses = expenses.reduce((sum, tx) => sum + tx.amount, 0)

  // Map category ID to total spent
  const totalsMap: Record<string, number> = {}
  expenses.forEach((tx) => {
    totalsMap[tx.categoryId] = (totalsMap[tx.categoryId] ?? 0) + tx.amount
  })

  // Assemble list
  const results: CategoryTotalResult[] = categories.map((cat) => {
    const amount = totalsMap[cat.id] ?? 0
    const percentage = totalExpenses > 0 ? (amount / totalExpenses) * 100 : 0.0
    return {
      category: cat.name,
      amount,
      percentage: parseFloat(percentage.toFixed(1)),
      color: cat.color,
    }
  })

  // Sort descending by amount
  return results.sort((a, b) => b.amount - a.amount)
}

/**
 * Calculates remaining days in the calendar month of the given date.
 */
export function getRemainingDaysInMonth(date: Date): number {
  const year = date.getFullYear()
  const month = date.getMonth()
  const totalDays = new Date(year, month + 1, 0).getDate()
  return Math.max(totalDays - date.getDate(), 0)
}

/**
 * Predicts end-of-month spending based on velocity.
 * Returns null if the transaction dates cover less than 3 unique calendar days.
 */
export function calculateSpendingProjection(
  spent: number,
  currentDate: Date,
  transactionDates: Date[]
): number | null {
  const uniqueDays = new Set(transactionDates.map((d) => d.toDateString())).size
  if (uniqueDays < 3) {
    return null
  }

  const year = currentDate.getFullYear()
  const month = currentDate.getMonth()
  const totalDays = new Date(year, month + 1, 0).getDate()
  const currentDay = currentDate.getDate()

  if (currentDay <= 0) return spent

  const velocity = spent / currentDay
  return Math.round(velocity * totalDays)
}

