"use server"

import { revalidatePath } from "next/cache"
import prisma from "@/lib/prisma"
import { transactionSchema } from "@/lib/zod-schemas"
import { getSessionUser } from "@/lib/auth-session"

export async function createTransactionAction(formData: any) {
  try {
    const user = await getSessionUser()
    if (!user) return { success: false, error: "Unauthorized access" }
    const userId = user.id

    // Validate inputs
    const validated = transactionSchema.parse({
      ...formData,
      amount: Number(formData.amount),
    })

    // Verify category ownership
    const categoryExists = await prisma.category.findFirst({
      where: { id: validated.categoryId, userId },
    })
    if (!categoryExists) return { success: false, error: "Invalid category selection" }

    // Convert dollar amount to cents integer
    const amountInCents = Math.round(validated.amount * 100)

    // Deduplicate and sanitize tag names
    const uniqueTagNames = Array.from(
      new Set((validated.tagNames || []).map((name: string) => name.trim().toLowerCase()).filter(Boolean))
    )

    const tagConnections = uniqueTagNames.map((name: string) => ({
      where: { name_userId: { name, userId } },
      create: { name, userId },
    }))

    const tx = await prisma.transaction.create({
      data: {
        amount: amountInCents,
        type: validated.type,
        description: validated.description,
        merchant: validated.merchant || null,
        date: new Date(validated.date),
        paymentMethod: validated.paymentMethod,
        notes: validated.notes || null,
        userId,
        categoryId: validated.categoryId,
        tags: {
          connectOrCreate: tagConnections,
        },
      },
    })

    revalidatePath("/")
    revalidatePath("/transactions")
    return { success: true, data: tx }
  } catch (error: any) {
    console.error("Create transaction error:", error)
    return { success: false, error: error.message || "Failed to create transaction" }
  }
}

export async function updateTransactionAction(id: string, formData: any) {
  try {
    const user = await getSessionUser()
    if (!user) return { success: false, error: "Unauthorized access" }
    const userId = user.id

    // Enforce record ownership check (anti-IDOR)
    const existingTx = await prisma.transaction.findFirst({
      where: { id, userId },
    })
    if (!existingTx) return { success: false, error: "Transaction not found or unauthorized" }

    // Validate inputs
    const validated = transactionSchema.parse({
      ...formData,
      amount: Number(formData.amount),
    })

    // Verify category ownership
    const categoryExists = await prisma.category.findFirst({
      where: { id: validated.categoryId, userId },
    })
    if (!categoryExists) return { success: false, error: "Invalid category selection" }

    // Convert dollar amount to cents integer
    const amountInCents = Math.round(validated.amount * 100)

    // Deduplicate and sanitize tag names
    const uniqueTagNames = Array.from(
      new Set((validated.tagNames || []).map((name: string) => name.trim().toLowerCase()).filter(Boolean))
    )

    const tagConnections = uniqueTagNames.map((name: string) => ({
      where: { name_userId: { name, userId } },
      create: { name, userId },
    }))

    // Execute atomic update with tag reset and re-association
    const tx = await prisma.$transaction(async (txPrisma) => {
      await txPrisma.transaction.update({
        where: { id },
        data: {
          tags: {
            set: [],
          },
        },
      })

      return await txPrisma.transaction.update({
        where: { id },
        data: {
          amount: amountInCents,
          type: validated.type,
          description: validated.description,
          merchant: validated.merchant || null,
          date: new Date(validated.date),
          paymentMethod: validated.paymentMethod,
          notes: validated.notes || null,
          categoryId: validated.categoryId,
          tags: {
            connectOrCreate: tagConnections,
          },
        },
      })
    })

    revalidatePath("/")
    revalidatePath("/transactions")
    return { success: true, data: tx }
  } catch (error: any) {
    console.error("Update transaction error:", error)
    return { success: false, error: error.message || "Failed to update transaction" }
  }
}

export async function deleteTransactionAction(id: string) {
  try {
    const user = await getSessionUser()
    if (!user) return { success: false, error: "Unauthorized access" }
    const userId = user.id

    // Enforce record ownership check (anti-IDOR)
    const existingTx = await prisma.transaction.findFirst({
      where: { id, userId },
    })
    if (!existingTx) return { success: false, error: "Transaction not found or unauthorized" }

    await prisma.transaction.delete({
      where: { id },
    })

    revalidatePath("/")
    revalidatePath("/transactions")
    return { success: true }
  } catch (error: any) {
    console.error("Delete transaction error:", error)
    return { success: false, error: error.message || "Failed to delete transaction" }
  }
}

export async function duplicateTransactionAction(id: string) {
  try {
    const user = await getSessionUser()
    if (!user) return { success: false, error: "Unauthorized access" }
    const userId = user.id

    // Enforce record ownership check (anti-IDOR)
    const existing = await prisma.transaction.findFirst({
      where: { id, userId },
      include: { tags: true },
    })

    if (!existing) {
      return { success: false, error: "Transaction not found or unauthorized" }
    }

    const tx = await prisma.transaction.create({
      data: {
        amount: existing.amount,
        type: existing.type,
        description: `${existing.description} (Copy)`,
        merchant: existing.merchant,
        date: new Date(), // duplicate with today's date
        paymentMethod: existing.paymentMethod,
        notes: existing.notes,
        userId,
        categoryId: existing.categoryId,
        tags: {
          connect: existing.tags.map((t) => ({ id: t.id })),
        },
      },
    })

    revalidatePath("/")
    revalidatePath("/transactions")
    return { success: true, data: tx }
  } catch (error: any) {
    console.error("Duplicate transaction error:", error)
    return { success: false, error: error.message || "Failed to duplicate transaction" }
  }
}

export async function exportAllTransactionsAction() {
  try {
    const user = await getSessionUser()
    if (!user) return { success: false, error: "Unauthorized access" }
    const userId = user.id

    const transactions = await prisma.transaction.findMany({
      where: { userId },
      include: { category: true, tags: true },
      orderBy: { date: "desc" },
    })
    return { success: true, transactions }
  } catch (error: any) {
    console.error("Export all error:", error)
    return { success: false, error: error.message || "Failed to export transactions" }
  }
}

export async function importTransactionsAction(
  rows: Array<{
    date: string
    description: string
    amount: number // in dollars
    type: "income" | "expense"
    categoryId: string
    merchant?: string
    paymentMethod?: string
    notes?: string
  }>
) {
  try {
    const user = await getSessionUser()
    if (!user) return { success: false, error: "Unauthorized access" }
    const userId = user.id

    if (!Array.isArray(rows) || rows.length === 0) {
      return { success: false, error: "No transaction rows provided for import" }
    }

    if (rows.length > 500) {
      return { success: false, error: "Cannot import more than 500 rows in a single batch" }
    }

    // Verify categories belong to user
    const userCategories = await prisma.category.findMany({
      where: { userId },
      select: { id: true },
    })
    const categoryIds = new Set(userCategories.map((c) => c.id))

    // Fallback category if unspecified or invalid
    const defaultCategoryId = userCategories[0]?.id
    if (!defaultCategoryId) {
      return { success: false, error: "Please configure at least one category before importing" }
    }

    const records = rows.map((row) => ({
      amount: Math.max(1, Math.round(Math.abs(Number(row.amount)) * 100)),
      type: row.type === "income" ? "income" : "expense",
      description: (row.description || "Imported Transaction").trim().slice(0, 100),
      merchant: row.merchant ? row.merchant.trim().slice(0, 100) : null,
      date: row.date ? new Date(row.date) : new Date(),
      paymentMethod: (row.paymentMethod || "Other").trim().slice(0, 50),
      notes: row.notes ? row.notes.trim().slice(0, 500) : "Imported via CSV",
      userId,
      categoryId: categoryIds.has(row.categoryId) ? row.categoryId : defaultCategoryId,
    }))

    const result = await prisma.transaction.createMany({
      data: records,
    })

    revalidatePath("/")
    revalidatePath("/transactions")
    revalidatePath("/analytics")
    revalidatePath("/budgets")

    return { success: true, count: result.count }
  } catch (error: any) {
    console.error("Import transactions error:", error)
    return { success: false, error: error.message || "Failed to import transactions" }
  }
}

