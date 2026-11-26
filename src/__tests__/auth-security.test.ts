import test from "node:test"
import assert from "node:assert"
import { hashPassword, verifyPassword } from "../lib/auth-crypto"
import { getSessionPayload } from "../lib/auth-session"

test("password hashing verification", () => {
  const secret = "AeroSpendSecure2026!"
  const hashed = hashPassword(secret)
  
  assert.ok(hashed.includes(":"), "Hash must contain delimiter")
  const parts = hashed.split(":")
  assert.equal(parts.length, 3, "New hash must have salt:iterations:hash format")
  const [salt, iterations, hash] = parts
  assert.ok(salt.length > 0, "Salt must be non-empty")
  assert.equal(iterations, "210000", "Iterations must be 210,000")
  assert.ok(hash.length > 0, "Hash must be non-empty")

  assert.equal(
    verifyPassword(secret, hashed),
    true,
    "Valid password must be verified successfully"
  )

  assert.equal(
    verifyPassword("WrongPassword123!", hashed),
    false,
    "Invalid password verification must fail"
  )

  // Test backward-compatibility with legacy 2-part format (1,000 iterations)
  const legacyHash = "a1b2c3d4e5f60718:3a6f7b8c9d0e1f2a3b4c5d6e7f8a9b0c1d2e3f4a5b6c7d8e9f0a1b2c3d4e5f60"
  // Should not throw on legacy format
  assert.equal(typeof verifyPassword("any", legacyHash), "boolean")
})

test("session token signature verification", async () => {
  // Generate a valid mock payload string
  const expiresAt = Date.now() + 10000
  const payload = { userId: "test-user-a", expiresAt }
  const payloadStr = btoa(JSON.stringify(payload))
  
  // Replicate signature creation locally using default secret
  const SESSION_SECRET = "aerospend-super-secret-key-that-is-at-least-32-bytes"
  const stringToBuffer = (str: string) => new TextEncoder().encode(str)
  
  const key = await globalThis.crypto.subtle.importKey(
    "raw",
    stringToBuffer(SESSION_SECRET),
    { name: "HMAC", hash: "SHA-256" },
    false,
    ["sign"]
  )
  const signature = await globalThis.crypto.subtle.sign(
    "HMAC",
    key,
    stringToBuffer(payloadStr)
  )
  
  const sigHex = Array.from(new Uint8Array(signature))
    .map((b) => b.toString(16).padStart(2, "0"))
    .join("")

  const validToken = `${payloadStr}.${sigHex}`
  const verified = await getSessionPayload(validToken)
  
  assert.ok(verified !== null, "Valid signed token must successfully verify")
  assert.equal(verified?.userId, "test-user-a", "Resolved payload userId must match")

  // Tampered signature test (IDOR check at token level)
  const tamperedToken = `${payloadStr}.deadbeef`
  const verifiedTampered = await getSessionPayload(tamperedToken)
  assert.equal(verifiedTampered, null, "Tampered signature verification must fail")

  // Expired session test
  const expiredPayload = { userId: "test-user-a", expiresAt: Date.now() - 5000 }
  const expiredPayloadStr = btoa(JSON.stringify(expiredPayload))
  
  const expKey = await globalThis.crypto.subtle.importKey(
    "raw",
    stringToBuffer(SESSION_SECRET),
    { name: "HMAC", hash: "SHA-256" },
    false,
    ["sign"]
  )
  const expSignature = await globalThis.crypto.subtle.sign(
    "HMAC",
    expKey,
    stringToBuffer(expiredPayloadStr)
  )
  const expSigHex = Array.from(new Uint8Array(expSignature))
    .map((b) => b.toString(16).padStart(2, "0"))
    .join("")

  const expiredToken = `${expiredPayloadStr}.${expSigHex}`
  const verifiedExpired = await getSessionPayload(expiredToken)
  assert.equal(verifiedExpired, null, "Expired token verification must fail")
})
