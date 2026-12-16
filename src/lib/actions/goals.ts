"use server"

import { revalidatePath } from "next/cache"
import prisma from "@/lib/prisma"
import { z } from "zod"
import { getSessionUser } from "@/lib/auth-session"

const goalSchema = z.object({
  name: z.string().min(1, "Goal name is required").max(100),
  targetAmount: z.number().positive("Target amount must be greater than 0"),
  currentAmount: z.number().min(0, "Current amount cannot be negative"),
  targetDate: z.string().min(1, "Target date is required").or(z.date()),
  description: z.string().max(500).optional().or(z.literal("")),
})

export async function createGoalAction(formData: any) {
  try {
    const user = await getSessionUser()
    if (!user) return { success: false, error: "Unauthorized access" }
    const userId = user.id

    const validated = goalSchema.parse({
      ...formData,
      targetAmount: Number(formData.targetAmount),
      currentAmount: Number(formData.currentAmount),
    })

    const targetAmountCents = Math.round(validated.targetAmount * 100)
    const currentAmountCents = Math.round(validated.currentAmount * 100)

    const goal = await prisma.goal.create({
      data: {
        name: validated.name,
        targetAmount: targetAmountCents,
        currentAmount: currentAmountCents,
        targetDate: new Date(validated.targetDate),
        description: validated.description || null,
        userId,
      },
    })

    revalidatePath("/")
    revalidatePath("/goals")
    return { success: true, data: goal }
  } catch (error: any) {
    console.error("Create goal error:", error)
    return { success: false, error: error.message || "Failed to create savings goal" }
  }
}

export async function updateGoalAction(id: string, formData: any) {
  try {
    const user = await getSessionUser()
    if (!user) return { success: false, error: "Unauthorized access" }
    const userId = user.id

    // Enforce goal ownership check (anti-IDOR)
    const existing = await prisma.goal.findFirst({
      where: { id, userId },
    })
    if (!existing) return { success: false, error: "Savings goal not found or unauthorized" }

    const validated = goalSchema.parse({
      ...formData,
      targetAmount: Number(formData.targetAmount),
      currentAmount: Number(formData.currentAmount),
    })

    const targetAmountCents = Math.round(validated.targetAmount * 100)
    const currentAmountCents = Math.round(validated.currentAmount * 100)

    const goal = await prisma.goal.update({
      where: { id },
      data: {
        name: validated.name,
        targetAmount: targetAmountCents,
        currentAmount: currentAmountCents,
        targetDate: new Date(validated.targetDate),
        description: validated.description || null,
      },
    })

    revalidatePath("/")
    revalidatePath("/goals")
    return { success: true, data: goal }
  } catch (error: any) {
    console.error("Update goal error:", error)
    return { success: false, error: error.message || "Failed to update savings goal" }
  }
}

export async function deleteGoalAction(id: string) {
  try {
    const user = await getSessionUser()
    if (!user) return { success: false, error: "Unauthorized access" }
    const userId = user.id

    // Enforce goal ownership check (anti-IDOR)
    const existing = await prisma.goal.findFirst({
      where: { id, userId },
    })
    if (!existing) return { success: false, error: "Savings goal not found or unauthorized" }

    await prisma.goal.delete({
      where: { id },
    })

    revalidatePath("/")
    revalidatePath("/goals")
    return { success: true }
  } catch (error: any) {
    console.error("Delete goal error:", error)
    return { success: false, error: error.message || "Failed to delete savings goal" }
  }
}
