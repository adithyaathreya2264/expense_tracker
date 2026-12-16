"use server"

import { revalidatePath } from "next/cache"
import prisma from "@/lib/prisma"
import { z } from "zod"
import { hashPassword, verifyPassword, isLegacyPasswordHash } from "@/lib/auth-crypto"
import { createSession, deleteSession } from "@/lib/auth-session"

const registerSchema = z.object({
  name: z.string().min(1, "Full name is required").max(100),
  email: z.string().email("Invalid email address"),
  password: z.string().min(6, "Password must be at least 6 characters"),
})

const loginSchema = z.object({
  email: z.string().email("Invalid email address"),
  password: z.string().min(1, "Password is required"),
})

// In-memory rate limiting map: email -> { count, resetTime }
const loginAttempts = new Map<string, { count: number; resetTime: number }>()

function checkRateLimit(key: string, maxAttempts = 5, windowMs = 15 * 60 * 1000): { allowed: boolean; remainingSec?: number } {
  const now = Date.now()
  const record = loginAttempts.get(key)
  if (!record || now > record.resetTime) {
    loginAttempts.set(key, { count: 1, resetTime: now + windowMs })
    return { allowed: true }
  }
  if (record.count >= maxAttempts) {
    const remainingSec = Math.ceil((record.resetTime - now) / 1000)
    return { allowed: false, remainingSec }
  }
  record.count++
  return { allowed: true }
}

function clearRateLimit(key: string) {
  loginAttempts.delete(key)
}

const DEFAULT_CATEGORIES = [
  { name: "Housing", color: "#3b82f6" },      // Blue
  { name: "Groceries", color: "#10b981" },     // Emerald
  { name: "Utilities", color: "#f59e0b" },     // Amber
  { name: "Entertainment", color: "#8b5cf6" }, // Violet
  { name: "Transport", color: "#ec4899" },     // Pink
  { name: "Salary", color: "#14b8a6" },        // Teal
]

export async function registerAction(formData: any) {
  try {
    const validated = registerSchema.parse(formData)
    const emailLower = validated.email.trim().toLowerCase()

    // Rate limit registration attempts
    const rateCheck = checkRateLimit(`reg:${emailLower}`, 5, 15 * 60 * 1000)
    if (!rateCheck.allowed) {
      return {
        success: false,
        error: `Too many registration attempts. Please try again in ${rateCheck.remainingSec} seconds.`,
      }
    }

    // Check if user already exists
    const existing = await prisma.user.findUnique({
      where: { email: emailLower },
    })

    if (existing) {
      return { success: false, error: "An account with this email already exists" }
    }

    const hashed = hashPassword(validated.password)

    // Create User, Preferences, and default Categories
    const user = await prisma.$transaction(async (tx) => {
      const newUser = await tx.user.create({
        data: {
          name: validated.name.trim(),
          email: emailLower,
          passwordHash: hashed,
        },
      })

      // Create preferences
      await tx.userPreference.create({
        data: {
          userId: newUser.id,
          currency: "USD",
          theme: "system",
          locale: "en-US",
          defaultType: "expense",
        },
      })

      // Seed default categories
      await tx.category.createMany({
        data: DEFAULT_CATEGORIES.map((cat) => ({
          name: cat.name,
          color: cat.color,
          userId: newUser.id,
        })),
      })

      return newUser
    })

    // Clear rate limiter
    clearRateLimit(`reg:${emailLower}`)

    // Establish session cookie
    await createSession(user.id)

    revalidatePath("/")
    return { success: true }
  } catch (error: any) {
    console.error("Register error:", error)
    return { success: false, error: error.message || "Registration failed" }
  }
}

export async function loginAction(formData: any) {
  try {
    const validated = loginSchema.parse(formData)
    const emailLower = validated.email.trim().toLowerCase()

    // Check rate limiter
    const rateCheck = checkRateLimit(`login:${emailLower}`, 5, 15 * 60 * 1000)
    if (!rateCheck.allowed) {
      return {
        success: false,
        error: `Too many failed login attempts. Please try again in ${rateCheck.remainingSec} seconds.`,
      }
    }

    // Look up user
    const user = await prisma.user.findUnique({
      where: { email: emailLower },
    })

    if (!user || !user.passwordHash) {
      return { success: false, error: "Invalid email or password" }
    }

    // Verify password hash
    const isValid = verifyPassword(validated.password, user.passwordHash)
    if (!isValid) {
      return { success: false, error: "Invalid email or password" }
    }

    // Password is valid - clear rate limit counter
    clearRateLimit(`login:${emailLower}`)

    // Transparently upgrade legacy password hashes to 210,000 iterations
    if (isLegacyPasswordHash(user.passwordHash)) {
      const upgradedHash = hashPassword(validated.password)
      await prisma.user.update({
        where: { id: user.id },
        data: { passwordHash: upgradedHash },
      })
    }

    // Establish session cookie
    await createSession(user.id)

    revalidatePath("/")
    return { success: true }
  } catch (error: any) {
    console.error("Login error:", error)
    return { success: false, error: error.message || "Sign in failed" }
  }
}


export async function logoutAction() {
  try {
    await deleteSession()
    revalidatePath("/login")
    return { success: true }
  } catch (error: any) {
    console.error("Logout error:", error)
    return { success: false, error: "Logout failed" }
  }
}
