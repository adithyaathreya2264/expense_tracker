import test from "node:test"
import assert from "node:assert"
import {
  calculateMedianTransactionValue,
  calculateAverageDailySpending,
  calculateSavingsRate,
  calculateTransactionFrequency,
  calculateHeatmapData,
} from "../lib/analytics-utils"

test("analytics median transaction value calculations", () => {
  // Empty
  assert.strictEqual(calculateMedianTransactionValue([]), 0)

  // Odd length
  const oddExpenses = [
    { amount: 1000, type: "expense", date: new Date(), categoryId: "c1" },
    { amount: 5000, type: "expense", date: new Date(), categoryId: "c1" },
    { amount: 2000, type: "expense", date: new Date(), categoryId: "c1" },
  ]
  // sorted: [1000, 2000, 5000] -> median should be 2000
  assert.strictEqual(calculateMedianTransactionValue(oddExpenses), 2000)

  // Even length
  const evenExpenses = [
    { amount: 1000, type: "expense", date: new Date(), categoryId: "c1" },
    { amount: 4000, type: "expense", date: new Date(), categoryId: "c1" },
    { amount: 3000, type: "expense", date: new Date(), categoryId: "c1" },
    { amount: 2000, type: "expense", date: new Date(), categoryId: "c1" },
  ]
  // sorted: [1000, 2000, 3000, 4000] -> median should be average of (2000, 3000) = 2500
  assert.strictEqual(calculateMedianTransactionValue(evenExpenses), 2500)
})

test("analytics average daily spending calculations & future clamping", () => {
  // Use July (month = 6, fully in the past since today is August 3)
  const start = new Date(2026, 6, 1)  // July 1, 2026
  const end = new Date(2026, 6, 10)  // July 10, 2026
  
  const transactions = [
    { amount: 4500, type: "expense", date: new Date(2026, 6, 2), categoryId: "c1" },
    { amount: 5500, type: "expense", date: new Date(2026, 6, 5), categoryId: "c1" },
  ] // Total spent: 10000 cents ($100.00)

  const res = calculateAverageDailySpending(transactions, start, end)
  assert.strictEqual(res.totalDays, 9)
  assert.strictEqual(res.average, Math.round(10000 / 9))

  // Future clamp: if end date is far in the future, it gets clamped to today
  const futureEnd = new Date()
  futureEnd.setDate(futureEnd.getDate() + 30) // 30 days in future

  const startForClamp = new Date()
  startForClamp.setDate(startForClamp.getDate() - 10) // 10 days ago

  const resClamp = calculateAverageDailySpending(transactions, startForClamp, futureEnd)
  const today = new Date()
  const expectedDays = Math.max(Math.ceil((today.getTime() - startForClamp.getTime()) / (1000 * 60 * 60 * 24)), 1)
  assert.strictEqual(resClamp.totalDays, expectedDays)
})

test("analytics savings rate computations", () => {
  // Zero income edge case
  assert.strictEqual(calculateSavingsRate(0, 5000), 0)
  assert.strictEqual(calculateSavingsRate(-1000, 2000), 0)

  // Standard case
  assert.strictEqual(calculateSavingsRate(500000, 200000), 60.0) // (300000 / 500000) * 100
})

test("analytics transaction frequency rate calculations", () => {
  // Use July (month = 6, in the past)
  const start = new Date(2026, 6, 1)
  const end = new Date(2026, 6, 5) // 4 days span
  const txs = [
    { amount: 10, type: "expense", date: new Date(2026, 6, 2), categoryId: "c1" },
    { amount: 20, type: "expense", date: new Date(2026, 6, 3), categoryId: "c1" },
  ]

  const freq = calculateTransactionFrequency(txs, start, end)
  assert.strictEqual(freq, 2 / 4) // 0.5 txs/day
})

test("analytics spending heatmap grouping", () => {
  const year = 2026
  // Use July dates (month = 6) so they are in the past and not skipped
  const txs = [
    { amount: 1500, type: "expense", date: new Date(2026, 6, 2, 12, 0), categoryId: "c1" },
    { amount: 2500, type: "expense", date: new Date(2026, 6, 2, 18, 0), categoryId: "c1" },
    { amount: 3000, type: "expense", date: new Date(2026, 6, 5), categoryId: "c1" },
    { amount: 5000, type: "income", date: new Date(2026, 6, 2), categoryId: "c1" }, // should be ignored
    { amount: 10000, type: "expense", date: new Date(2027, 2, 2), categoryId: "c1" }, // wrong year
  ]

  const heatmap = calculateHeatmapData(txs, year)
  assert.strictEqual(heatmap["2026-07-02"], 4000) // 1500 + 2500
  assert.strictEqual(heatmap["2026-07-05"], 3000)
  assert.strictEqual(heatmap["2027-03-02"], undefined) // wrong year
})
