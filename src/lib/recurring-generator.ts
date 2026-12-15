import prisma from "@/lib/prisma"

/**
 * Iterates over active recurring transaction schedules, checks for due dates,
 * verifies duplicates, and generates ledger transactions within atomic write blocks.
 */
export async function generateRecurringTransactions(userId?: string): Promise<number> {
  const now = new Date()

  // Fetch active templates where nextOccurrence is due
  const dueRecurrings = await prisma.recurringTransaction.findMany({
    where: {
      isActive: true,
      nextOccurrence: {
        lte: now,
      },
      ...(userId ? { userId } : {}),
    },
  })

  if (dueRecurrings.length === 0) return 0

  let generatedCount = 0

  for (const rec of dueRecurrings) {
    let currentOccurrence = new Date(rec.nextOccurrence)

    // Handle caught-up sequences (in case of long intervals between checks)
    while (currentOccurrence <= now) {
      // 1. Check for duplicates: verify if matching transaction already exists on that calendar date
      const startOfDay = new Date(currentOccurrence)
      startOfDay.setHours(0, 0, 0, 0)
      const endOfDay = new Date(currentOccurrence)
      endOfDay.setHours(23, 59, 59, 999)

      const existingTx = await prisma.transaction.findFirst({
        where: {
          userId: rec.userId,
          categoryId: rec.categoryId,
          amount: rec.amount,
          description: rec.description,
          date: {
            gte: startOfDay,
            lte: endOfDay,
          },
        },
      })

      if (!existingTx) {
        // 2. Perform atomic database write transaction
        await prisma.$transaction(async (tx) => {
          // Create ledger transaction
          await tx.transaction.create({
            data: {
              amount: rec.amount,
              type: rec.type,
              description: rec.description,
              date: currentOccurrence,
              paymentMethod: rec.type === "expense" ? "Credit Card" : "Direct Deposit",
              notes: `Auto-generated from recurring template`,
              userId: rec.userId,
              categoryId: rec.categoryId,
            },
          })

          // Calculate next occurrence date
          const nextDate = calculateNextOccurrenceDate(currentOccurrence, rec.frequency)

          // Update recurring template next occurrence
          await tx.recurringTransaction.update({
            where: { id: rec.id },
            data: {
              lastGenerated: currentOccurrence,
              nextOccurrence: nextDate,
            },
          })

          currentOccurrence = nextDate
          generatedCount++
        })
      } else {
        // 3. Skip transaction to avoid duplication, but advance template cursor
        const nextDate = calculateNextOccurrenceDate(currentOccurrence, rec.frequency)
        await prisma.recurringTransaction.update({
          where: { id: rec.id },
          data: {
            lastGenerated: currentOccurrence,
            nextOccurrence: nextDate,
          },
        })
        currentOccurrence = nextDate
      }
    }
  }

  return generatedCount
}

/**
 * Calculates next date based on schedule frequency settings.
 * Accurately handles month-end clamping (e.g. Jan 31 -> Feb 28/29 instead of March).
 */
export function calculateNextOccurrenceDate(date: Date, frequency: string): Date {
  const next = new Date(date)
  if (frequency === "weekly") {
    next.setDate(next.getDate() + 7)
    return next
  }

  const originalDay = date.getDate()

  if (frequency === "monthly") {
    const targetMonth = next.getMonth() + 1
    next.setDate(1)
    next.setMonth(targetMonth)
    const maxDays = new Date(next.getFullYear(), next.getMonth() + 1, 0).getDate()
    next.setDate(Math.min(originalDay, maxDays))
  } else if (frequency === "quarterly") {
    const targetMonth = next.getMonth() + 3
    next.setDate(1)
    next.setMonth(targetMonth)
    const maxDays = new Date(next.getFullYear(), next.getMonth() + 1, 0).getDate()
    next.setDate(Math.min(originalDay, maxDays))
  } else if (frequency === "yearly") {
    const targetYear = next.getFullYear() + 1
    const targetMonth = next.getMonth()
    next.setDate(1)
    next.setFullYear(targetYear)
    next.setMonth(targetMonth)
    const maxDays = new Date(targetYear, targetMonth + 1, 0).getDate()
    next.setDate(Math.min(originalDay, maxDays))
  }

  return next
}
