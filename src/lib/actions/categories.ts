"use server"

import { revalidatePath } from "next/cache"
import prisma from "@/lib/prisma"
import { z } from "zod"
import { getSessionUser } from "@/lib/auth-session"

const categorySchema = z.object({
  name: z.string().trim().min(1, "Category name is required").max(50, "Name too long"),
  color: z
    .string()
    .trim()
    .regex(/^#([0-9a-fA-F]{3}|[0-9a-fA-F]{6})$/, "Must be a valid hex color (e.g. #3b82f6)"),
})

export async function createCategoryAction(formData: { name: string; color: string }) {
  try {
    const user = await getSessionUser()
    if (!user) return { success: false, error: "Unauthorized access" }
    const userId = user.id

    const validated = categorySchema.parse(formData)
    const nameTrimmed = validated.name.trim()

    // Check for duplicate category name for this user
    const existing = await prisma.category.findFirst({
      where: {
        userId,
        name: { equals: nameTrimmed },
      },
    })
    if (existing) {
      return { success: false, error: "A category with this name already exists" }
    }

    const category = await prisma.category.create({
      data: {
        name: nameTrimmed,
        color: validated.color,
        userId,
      },
    })

    revalidatePath("/")
    revalidatePath("/settings")
    revalidatePath("/transactions")
    revalidatePath("/budgets")
    revalidatePath("/analytics")

    return { success: true, data: category }
  } catch (error: any) {
    console.error("Create category error:", error)
    return { success: false, error: error.message || "Failed to create category" }
  }
}

export async function updateCategoryAction(id: string, formData: { name: string; color: string }) {
  try {
    const user = await getSessionUser()
    if (!user) return { success: false, error: "Unauthorized access" }
    const userId = user.id

    const existing = await prisma.category.findFirst({
      where: { id, userId },
    })
    if (!existing) return { success: false, error: "Category not found or unauthorized" }

    const validated = categorySchema.parse(formData)
    const nameTrimmed = validated.name.trim()

    // Check duplicate name
    const duplicate = await prisma.category.findFirst({
      where: {
        userId,
        name: { equals: nameTrimmed },
        NOT: { id },
      },
    })
    if (duplicate) {
      return { success: false, error: "A category with this name already exists" }
    }

    const category = await prisma.category.update({
      where: { id },
      data: {
        name: nameTrimmed,
        color: validated.color,
      },
    })

    revalidatePath("/")
    revalidatePath("/settings")
    revalidatePath("/transactions")
    revalidatePath("/budgets")
    revalidatePath("/analytics")

    return { success: true, data: category }
  } catch (error: any) {
    console.error("Update category error:", error)
    return { success: false, error: error.message || "Failed to update category" }
  }
}

export async function deleteCategoryAction(id: string) {
  try {
    const user = await getSessionUser()
    if (!user) return { success: false, error: "Unauthorized access" }
    const userId = user.id

    const existing = await prisma.category.findFirst({
      where: { id, userId },
    })
    if (!existing) return { success: false, error: "Category not found or unauthorized" }

    // Check if category is currently in use by transactions or recurring templates
    const [txCount, recurringCount] = await Promise.all([
      prisma.transaction.count({ where: { categoryId: id } }),
      prisma.recurringTransaction.count({ where: { categoryId: id } }),
    ])

    if (txCount > 0) {
      return {
        success: false,
        error: `Cannot delete category: ${txCount} transaction(s) are assigned to it. Reassign them first.`,
      }
    }

    if (recurringCount > 0) {
      return {
        success: false,
        error: `Cannot delete category: ${recurringCount} recurring schedule(s) depend on it.`,
      }
    }

    // Delete category and any associated budgets
    await prisma.category.delete({
      where: { id },
    })

    revalidatePath("/")
    revalidatePath("/settings")
    revalidatePath("/transactions")
    revalidatePath("/budgets")
    revalidatePath("/analytics")

    return { success: true }
  } catch (error: any) {
    console.error("Delete category error:", error)
    return { success: false, error: error.message || "Failed to delete category" }
  }
}
