"use server"

import { revalidatePath } from "next/cache"
import prisma from "@/lib/prisma"
import { getSessionUser } from "@/lib/auth-session"

export async function createOrUpdateBudgetAction(
  categoryId: string,
  limit: number,
  month: number,
  year: number
) {
  try {
    const user = await getSessionUser()
    if (!user) return { success: false, error: "Unauthorized access" }
    const userId = user.id

    if (!categoryId) return { success: false, error: "Category is required" }
    if (limit <= 0) return { success: false, error: "Limit must be greater than 0" }
    if (month < 1 || month > 12) return { success: false, error: "Invalid month" }

    // Enforce category ownership check (anti-IDOR)
    const categoryExists = await prisma.category.findFirst({
      where: { id: categoryId, userId },
    })
    if (!categoryExists) return { success: false, error: "Category not found or unauthorized" }

    const limitInCents = Math.round(limit * 100)

    const budget = await prisma.budget.upsert({
      where: {
        categoryId_month_year_userId: {
          categoryId,
          month,
          year,
          userId,
        },
      },
      update: {
        limit: limitInCents,
      },
      create: {
        categoryId,
        month,
        year,
        limit: limitInCents,
        userId,
      },
    })

    revalidatePath("/")
    revalidatePath("/budgets")
    return { success: true, data: budget }
  } catch (error: any) {
    console.error("Budget save error:", error)
    return { success: false, error: error.message || "Failed to save budget" }
  }
}

export async function deleteBudgetAction(id: string) {
  try {
    const user = await getSessionUser()
    if (!user) return { success: false, error: "Unauthorized access" }
    const userId = user.id

    // Enforce budget entry ownership check (anti-IDOR)
    const existing = await prisma.budget.findFirst({
      where: { id, userId },
    })
    if (!existing) return { success: false, error: "Budget entry not found or unauthorized" }

    await prisma.budget.delete({
      where: { id },
    })

    revalidatePath("/")
    revalidatePath("/budgets")
    return { success: true }
  } catch (error: any) {
    console.error("Budget delete error:", error)
    return { success: false, error: error.message || "Failed to delete budget" }
  }
}

export async function copyPreviousMonthBudgetsAction(targetMonth: number, targetYear: number) {
  try {
    const user = await getSessionUser()
    if (!user) return { success: false, error: "Unauthorized access" }
    const userId = user.id

    let prevMonth = targetMonth - 1
    let prevYear = targetYear
    if (targetMonth === 1) {
      prevMonth = 12
      prevYear = targetYear - 1
    }

    const previousBudgets = await prisma.budget.findMany({
      where: {
        userId,
        month: prevMonth,
        year: prevYear,
      },
    })

    if (previousBudgets.length === 0) {
      return {
        success: false,
        error: `No budgets found for the previous month (${prevMonth}/${prevYear}) to copy.`,
      }
    }

    for (const b of previousBudgets) {
      await prisma.budget.upsert({
        where: {
          categoryId_month_year_userId: {
            categoryId: b.categoryId,
            month: targetMonth,
            year: targetYear,
            userId,
          },
        },
        update: {
          limit: b.limit,
        },
        create: {
          categoryId: b.categoryId,
          month: targetMonth,
          year: targetYear,
          limit: b.limit,
          userId,
        },
      })
    }

    revalidatePath("/")
    revalidatePath("/budgets")
    return { success: true, copiedCount: previousBudgets.length }
  } catch (error: any) {
    console.error("Budget copy error:", error)
    return { success: false, error: error.message || "Failed to copy budgets" }
  }
}
