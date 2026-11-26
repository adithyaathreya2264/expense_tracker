import test from "node:test"
import assert from "node:assert"
import {
  calculateIncome,
  calculateExpenses,
  calculateBalance,
  calculateSavings,
  calculateSavingsRate,
  calculateCategoryTotals,
  getRemainingDaysInMonth,
  calculateSpendingProjection,
} from "../lib/domain-utils"

test("financial math logic tests", () => {
  const mockTransactions = [
    { amount: 500000, type: "income", categoryId: "c1" }, // $5000.00
    { amount: 150000, type: "income", categoryId: "c2" }, // $1500.00
    { amount: 200000, type: "expense", categoryId: "c3" }, // $2000.00
    { amount: 50000, type: "expense", categoryId: "c4" },  // $500.00
  ]

  // Test Income
  assert.strictEqual(calculateIncome(mockTransactions), 650000)

  // Test Expenses
  assert.strictEqual(calculateExpenses(mockTransactions), 250000)

  // Test Balance
  assert.strictEqual(calculateBalance(mockTransactions), 400000)

  // Test Savings
  assert.strictEqual(calculateSavings(mockTransactions), 400000)

  // Test Savings Rate: 400000 / 650000 * 100 = 61.5%
  assert.strictEqual(calculateSavingsRate(mockTransactions), 61.5)
})

test("edge cases and clamping", () => {
  // Test empty state inputs
  assert.strictEqual(calculateIncome([]), 0)
  assert.strictEqual(calculateExpenses([]), 0)
  assert.strictEqual(calculateBalance([]), 0)
  assert.strictEqual(calculateSavings([]), 0)
  assert.strictEqual(calculateSavingsRate([]), 0)

  // Net loss case (expenses exceed income)
  const lossTransactions = [
    { amount: 100000, type: "income", categoryId: "c1" }, // $1000.00
    { amount: 150000, type: "expense", categoryId: "c2" }, // $1500.00
  ]
  assert.strictEqual(calculateBalance(lossTransactions), -50000)
  assert.strictEqual(calculateSavings(lossTransactions), 0) // Clamps at 0
  assert.strictEqual(calculateSavingsRate(lossTransactions), 0)
})

test("category totals percentage splits", () => {
  const categories = [
    { id: "c3", name: "Rent", color: "#000" },
    { id: "c4", name: "Food", color: "#fff" },
  ]
  const transactions = [
    { amount: 200000, type: "expense", categoryId: "c3" },
    { amount: 50000, type: "expense", categoryId: "c4" },
  ]

  const totals = calculateCategoryTotals(transactions, categories)
  assert.strictEqual(totals.length, 2)
  assert.strictEqual(totals[0].category, "Rent")
  assert.strictEqual(totals[0].amount, 200000)
  assert.strictEqual(totals[0].percentage, 80)
  assert.strictEqual(totals[1].category, "Food")
  assert.strictEqual(totals[1].amount, 50000)
  assert.strictEqual(totals[1].percentage, 20)
})

test("budget remaining days calculations", () => {
  const d1 = new Date(2026, 7, 15) // Aug 15
  assert.strictEqual(getRemainingDaysInMonth(d1), 16) // 31 - 15 = 16

  const d2 = new Date(2026, 7, 31) // Aug 31
  assert.strictEqual(getRemainingDaysInMonth(d2), 0) // 31 - 31 = 0

  const leapFeb = new Date(2024, 1, 20) // Feb 20, 2024 (29 days)
  assert.strictEqual(getRemainingDaysInMonth(leapFeb), 9) // 29 - 20 = 9

  const standardFeb = new Date(2025, 1, 20) // Feb 20, 2025 (28 days)
  assert.strictEqual(getRemainingDaysInMonth(standardFeb), 8) // 28 - 20 = 8
})

test("budget velocity projections", () => {
  const currentDate = new Date(2026, 7, 10) // Day 10 of August
  const spent = 10000 // $100

  // Insufficient data (< 3 unique days)
  const datesInsufficient = [
    new Date(2026, 7, 2),
    new Date(2026, 7, 2),
  ]
  assert.strictEqual(calculateSpendingProjection(spent, currentDate, datesInsufficient), null)

  // Sufficient data (3 unique days)
  const datesSufficient = [
    new Date(2026, 7, 1),
    new Date(2026, 7, 5),
    new Date(2026, 7, 8),
  ]
  assert.strictEqual(calculateSpendingProjection(spent, currentDate, datesSufficient), 31000)
})

