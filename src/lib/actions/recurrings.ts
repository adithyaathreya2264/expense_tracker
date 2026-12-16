"use server"

import { revalidatePath } from "next/cache"
import prisma from "@/lib/prisma"
import { z } from "zod"
import { generateRecurringTransactions } from "@/lib/recurring-generator"
import { getSessionUser } from "@/lib/auth-session"

const recurringSchema = z.object({
  type: z.enum(["income", "expense"]),
  amount: z.number().positive("Amount must be greater than 0"),
  description: z.string().min(1, "Description is required").max(100),
  frequency: z.enum(["weekly", "monthly", "quarterly", "yearly"]),
  nextOccurrence: z.string().min(1, "Next occurrence date is required").or(z.date()),
  categoryId: z.string().min(1, "Category is required"),
  isActive: z.boolean().optional().default(true),
})

export async function createRecurringAction(formData: any) {
  try {
    const user = await getSessionUser()
    if (!user) return { success: false, error: "Unauthorized access" }
    const userId = user.id

    const validated = recurringSchema.parse({
      ...formData,
      amount: Number(formData.amount),
      isActive: formData.isActive === undefined ? true : Boolean(formData.isActive),
    })

    // Verify category ownership
    const categoryExists = await prisma.category.findFirst({
      where: { id: validated.categoryId, userId },
    })
    if (!categoryExists) return { success: false, error: "Invalid category selection" }

    const amountCents = Math.round(validated.amount * 100)

    const rec = await prisma.recurringTransaction.create({
      data: {
        type: validated.type,
        amount: amountCents,
        description: validated.description,
        frequency: validated.frequency,
        nextOccurrence: new Date(validated.nextOccurrence),
        categoryId: validated.categoryId,
        isActive: validated.isActive,
        userId,
      },
    })

    revalidatePath("/settings")
    return { success: true, data: rec }
  } catch (error: any) {
    console.error("Create recurring error:", error)
    return { success: false, error: error.message || "Failed to create recurring template" }
  }
}

export async function updateRecurringAction(id: string, formData: any) {
  try {
    const user = await getSessionUser()
    if (!user) return { success: false, error: "Unauthorized access" }
    const userId = user.id

    // Enforce record ownership check (anti-IDOR)
    const existing = await prisma.recurringTransaction.findFirst({
      where: { id, userId },
    })
    if (!existing) return { success: false, error: "Recurring template not found or unauthorized" }

    const validated = recurringSchema.parse({
      ...formData,
      amount: Number(formData.amount),
      isActive: formData.isActive === undefined ? true : Boolean(formData.isActive),
    })

    // Verify category ownership
    const categoryExists = await prisma.category.findFirst({
      where: { id: validated.categoryId, userId },
    })
    if (!categoryExists) return { success: false, error: "Invalid category selection" }

    const amountCents = Math.round(validated.amount * 100)

    const rec = await prisma.recurringTransaction.update({
      where: { id },
      data: {
        type: validated.type,
        amount: amountCents,
        description: validated.description,
        frequency: validated.frequency,
        nextOccurrence: new Date(validated.nextOccurrence),
        categoryId: validated.categoryId,
        isActive: validated.isActive,
      },
    })

    revalidatePath("/settings")
    return { success: true, data: rec }
  } catch (error: any) {
    console.error("Update recurring error:", error)
    return { success: false, error: error.message || "Failed to update recurring template" }
  }
}

export async function toggleRecurringActiveAction(id: string, isActive: boolean) {
  try {
    const user = await getSessionUser()
    if (!user) return { success: false, error: "Unauthorized access" }
    const userId = user.id

    // Enforce record ownership check (anti-IDOR)
    const existing = await prisma.recurringTransaction.findFirst({
      where: { id, userId },
    })
    if (!existing) return { success: false, error: "Recurring template not found or unauthorized" }

    const rec = await prisma.recurringTransaction.update({
      where: { id },
      data: { isActive },
    })

    revalidatePath("/settings")
    return { success: true, data: rec }
  } catch (error: any) {
    console.error("Toggle recurring error:", error)
    return { success: false, error: error.message || "Failed to toggle recurring template status" }
  }
}

export async function deleteRecurringAction(id: string) {
  try {
    const user = await getSessionUser()
    if (!user) return { success: false, error: "Unauthorized access" }
    const userId = user.id

    // Enforce record ownership check (anti-IDOR)
    const existing = await prisma.recurringTransaction.findFirst({
      where: { id, userId },
    })
    if (!existing) return { success: false, error: "Recurring template not found or unauthorized" }

    await prisma.recurringTransaction.delete({
      where: { id },
    })

    revalidatePath("/settings")
    return { success: true }
  } catch (error: any) {
    console.error("Delete recurring error:", error)
    return { success: false, error: error.message || "Failed to delete recurring template" }
  }
}

export async function triggerRecurringGenerationAction() {
  try {
    const user = await getSessionUser()
    if (!user) return { success: false, error: "Unauthorized access" }
    const userId = user.id

    const count = await generateRecurringTransactions(userId)
    
    // If any transactions were created, revalidate pages to sync display counts
    if (count > 0) {
      revalidatePath("/")
      revalidatePath("/transactions")
    }

    return { success: true, generatedCount: count }
  } catch (error: any) {
    console.error("Trigger recurring generation error:", error)
    return { success: false, error: error.message || "Failed to auto-generate scheduled transactions" }
  }
}
