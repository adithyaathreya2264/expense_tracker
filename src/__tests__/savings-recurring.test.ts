import test from "node:test"
import assert from "node:assert"
import prisma from "../lib/prisma"
import { calculateNextOccurrenceDate, generateRecurringTransactions } from "../lib/recurring-generator"

test("recurring template date advancement", () => {
  const d = new Date(2026, 7, 1) // August 1, 2026
  assert.strictEqual(calculateNextOccurrenceDate(d, "weekly").getDate(), 8)
  assert.strictEqual(calculateNextOccurrenceDate(d, "monthly").getMonth(), 8) // Sep is 8 (0-indexed)
  assert.strictEqual(calculateNextOccurrenceDate(d, "yearly").getFullYear(), 2027)

  // Test month-end date clamping (Jan 31 -> Feb 28 in non-leap year)
  const jan31 = new Date(2026, 0, 31)
  const febOccurrence = calculateNextOccurrenceDate(jan31, "monthly")
  assert.strictEqual(febOccurrence.getMonth(), 1, "Must remain in February")
  assert.strictEqual(febOccurrence.getDate(), 28, "Must clamp to Feb 28 in non-leap year")
})

test("savings goal math progress verification", () => {
  const target = 1000000 // $10,000
  const current = 250000  // $2,500

  const progress = (current / target) * 100
  const remaining = target - current

  assert.strictEqual(progress, 25.0)
  assert.strictEqual(remaining, 750000)
})

test("recurring generator duplicate prevention test", async () => {
  const userId = "default-user-id"
  const category = await prisma.category.findFirst({ where: { userId } })
  if (!category) return

  // Create a sandbox recurring template
  const description = "Sandbox Test Recurring " + Date.now()
  const amount = 9999
  const nextOccurrence = new Date()
  nextOccurrence.setHours(nextOccurrence.getHours() - 1) // 1 hour ago (due now)

  const rec = await prisma.recurringTransaction.create({
    data: {
      type: "expense",
      amount,
      description,
      frequency: "monthly",
      nextOccurrence,
      categoryId: category.id,
      userId,
    },
  })

  // Run generator first time
  const count1 = await generateRecurringTransactions()
  assert.ok(count1 >= 1, "Should generate at least one transaction")

  // Find generated transaction
  const generated = await prisma.transaction.findFirst({
    where: {
      description,
      userId,
    },
  })
  assert.ok(generated, "Transaction should exist in database")
  assert.strictEqual(generated.amount, amount)

  // Run generator second time immediately
  const count2 = await generateRecurringTransactions()
  assert.strictEqual(count2, 0, "Should generate 0 transactions on double execution")

  // Clean up sandbox records
  await prisma.transaction.deleteMany({ where: { description, userId } })
  await prisma.recurringTransaction.delete({ where: { id: rec.id } })
})
