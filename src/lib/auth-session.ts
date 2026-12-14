import { cookies } from "next/headers"
import { cache } from "react"
import crypto from "crypto"
import prisma from "@/lib/prisma"

const COOKIE_NAME = "session-token"

const SESSION_SECRET = process.env.SESSION_SECRET || "aerospend-super-secret-key-that-is-at-least-32-bytes"

if (process.env.NODE_ENV === "production" && !process.env.SESSION_SECRET) {
  console.warn(
    "[Security Notice]: SESSION_SECRET is not set in environment. Please provide a strong SESSION_SECRET in production."
  )
}

export interface SessionPayload {
  sessionId?: string
  userId: string
  expiresAt: number
}

// Convert string to Uint8Array
function stringToBuffer(str: string): Uint8Array {
  return new TextEncoder().encode(str)
}

// Convert ArrayBuffer to Hex string
function bufferToHex(buffer: ArrayBuffer): string {
  return Array.from(new Uint8Array(buffer))
    .map((b) => b.toString(16).padStart(2, "0"))
    .join("")
}

// Convert Hex string back to Uint8Array
function hexToBuffer(hex: string): Uint8Array {
  const bytes = new Uint8Array(hex.length / 2)
  for (let i = 0; i < hex.length; i += 2) {
    bytes[i / 2] = parseInt(hex.substring(i, i + 2), 16)
  }
  return bytes
}

// Generate HMAC signature using Web Crypto subtle
async function signPayload(payloadStr: string): Promise<string> {
  const cryptoObj = typeof window !== "undefined" ? window.crypto : globalThis.crypto
  const key = await cryptoObj.subtle.importKey(
    "raw",
    stringToBuffer(SESSION_SECRET) as any,
    { name: "HMAC", hash: "SHA-256" },
    false,
    ["sign"]
  )
  const signature = await cryptoObj.subtle.sign(
    "HMAC",
    key,
    stringToBuffer(payloadStr) as any
  )
  return bufferToHex(signature)
}

// Verify HMAC signature using Web Crypto subtle
async function verifyPayload(payloadStr: string, signatureHex: string): Promise<boolean> {
  try {
    const cryptoObj = typeof window !== "undefined" ? window.crypto : globalThis.crypto
    const key = await cryptoObj.subtle.importKey(
      "raw",
      stringToBuffer(SESSION_SECRET) as any,
      { name: "HMAC", hash: "SHA-256" },
      false,
      ["verify"]
    )
    return await cryptoObj.subtle.verify(
      "HMAC",
      key,
      hexToBuffer(signatureHex) as any,
      stringToBuffer(payloadStr) as any
    )
  } catch {
    return false
  }
}

/**
 * Encrypts and sets a signed session cookie backed by database Session model for revocation.
 */
export async function createSession(userId: string): Promise<string> {
  const expiresAt = Date.now() + 7 * 24 * 60 * 60 * 1000 // 7 days
  const sessionId = crypto.randomUUID ? crypto.randomUUID() : Math.random().toString(36).substring(2) + Date.now().toString(36)

  // Persist session to database for server-side revocation
  await prisma.session.create({
    data: {
      id: sessionId,
      userId,
      expiresAt: new Date(expiresAt),
    },
  })

  const payload: SessionPayload = { sessionId, userId, expiresAt }
  const payloadStr = Buffer.from(JSON.stringify(payload), "utf-8").toString("base64url")
  const sig = await signPayload(payloadStr)
  const token = `${payloadStr}.${sig}`

  const cookieStore = await cookies()
  cookieStore.set(COOKIE_NAME, token, {
    httpOnly: true,
    secure: process.env.NODE_ENV === "production",
    sameSite: "lax",
    expires: new Date(expiresAt),
    path: "/",
  })

  return token
}

/**
 * Parses and verifies a signed token. Returns null if invalid or expired.
 */
export async function getSessionPayload(token: string): Promise<SessionPayload | null> {
  try {
    const parts = token.split(".")
    if (parts.length !== 2) return null
    const [payloadStr, sig] = parts
    const isValid = await verifyPayload(payloadStr, sig)
    if (!isValid) return null

    // Decode base64url or fallback to base64/atob for legacy compatibility
    let decodedJson: string
    try {
      decodedJson = Buffer.from(payloadStr, "base64url").toString("utf-8")
    } catch {
      decodedJson = atob(payloadStr)
    }

    const payload: SessionPayload = JSON.parse(decodedJson)
    if (Date.now() > payload.expiresAt) return null

    return payload
  } catch {
    return null
  }
}

/**
 * Resolves active user from preferences session.
 * Uses React cache() for request-scoped deduplication across components and layouts.
 */
export const getSessionUser = cache(async () => {
  try {
    const cookieStore = await cookies()
    const token = cookieStore.get(COOKIE_NAME)?.value
    if (!token) return null

    const payload = await getSessionPayload(token)
    if (!payload) return null

    // If session ID exists, verify revocation in database
    if (payload.sessionId) {
      const dbSession = await prisma.session.findUnique({
        where: { id: payload.sessionId },
      })
      if (!dbSession || dbSession.expiresAt.getTime() < Date.now()) {
        return null
      }
    }

    const user = await prisma.user.findUnique({
      where: { id: payload.userId },
    })

    return user
  } catch {
    return null
  }
})

/**
 * Deletes session cookie and revokes session record in database.
 */
export async function deleteSession() {
  try {
    const cookieStore = await cookies()
    const token = cookieStore.get(COOKIE_NAME)?.value
    if (token) {
      const payload = await getSessionPayload(token)
      if (payload?.sessionId) {
        await prisma.session.deleteMany({
          where: { id: payload.sessionId },
        })
      }
    }
    cookieStore.delete(COOKIE_NAME)
  } catch (error) {
    console.error("deleteSession error:", error)
  }
}

