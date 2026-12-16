"use server"

import { revalidatePath } from "next/cache"
import prisma from "@/lib/prisma"
import { z } from "zod"
import { getSessionUser } from "@/lib/auth-session"

const preferencesSchema = z.object({
  name: z.string().min(1, "Name is required").max(100),
  email: z.string().email("Invalid email address"),
  currency: z.enum(["USD", "EUR", "GBP", "JPY", "INR"]),
  locale: z.enum(["en-US", "en-GB", "ja-JP", "en-IN", "fr-FR"]),
  theme: z.enum(["light", "dark", "system"]),
  defaultType: z.enum(["income", "expense"]),
})

export async function updatePreferencesAction(formData: any) {
  try {
    const user = await getSessionUser()
    if (!user) return { success: false, error: "Unauthorized access" }
    const userId = user.id

    const validated = preferencesSchema.parse(formData)
    const newEmail = validated.email.trim().toLowerCase()

    // If changing email, ensure it is not taken by another user
    if (newEmail !== user.email.toLowerCase()) {
      const emailTaken = await prisma.user.findFirst({
        where: {
          email: newEmail,
          NOT: { id: userId },
        },
      })
      if (emailTaken) {
        return { success: false, error: "An account with this email address already exists" }
      }
    }

    // Update User Preference details
    await prisma.userPreference.update({
      where: { userId },
      data: {
        currency: validated.currency,
        theme: validated.theme,
        locale: validated.locale,
        defaultType: validated.defaultType,
      },
    })

    // Update User Profile details
    await prisma.user.update({
      where: { id: userId },
      data: {
        name: validated.name.trim(),
        email: newEmail,
      },
    })

    revalidatePath("/")
    revalidatePath("/settings")
    revalidatePath("/transactions")
    revalidatePath("/budgets")
    revalidatePath("/analytics")
    revalidatePath("/goals")

    return { success: true }
  } catch (error: any) {
    console.error("Update preferences error:", error)
    return { success: false, error: error.message || "Failed to update preferences" }
  }
}
