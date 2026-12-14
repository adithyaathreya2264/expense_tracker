import crypto from "crypto"

export const DEFAULT_ITERATIONS = 210000

/**
 * Hashes a plaintext password using PBKDF2 with 210,000 iterations and a unique salt.
 * Formatted as `${salt}:${iterations}:${hash}`.
 */
export function hashPassword(password: string): string {
  const salt = crypto.randomBytes(16).toString("hex")
  const hash = crypto.pbkdf2Sync(password, salt, DEFAULT_ITERATIONS, 64, "sha512").toString("hex")
  return `${salt}:${DEFAULT_ITERATIONS}:${hash}`
}

/**
 * Verifies a plaintext password against the stored salt and hash format using timingSafeEqual.
 * Supports legacy 2-part format (1,000 iterations) and 3-part format.
 */
export function verifyPassword(password: string, stored: string): boolean {
  try {
    const parts = stored.split(":")
    let salt: string
    let iterations = 1000
    let hash: string

    if (parts.length === 3) {
      salt = parts[0]
      iterations = parseInt(parts[1], 10) || DEFAULT_ITERATIONS
      hash = parts[2]
    } else if (parts.length === 2) {
      // Legacy format salt:hash (1000 iterations)
      salt = parts[0]
      hash = parts[1]
    } else {
      return false
    }

    if (!salt || !hash) return false
    const verifyHash = crypto.pbkdf2Sync(password, salt, iterations, 64, "sha512").toString("hex")

    const hashBuf = Buffer.from(hash, "hex")
    const verifyBuf = Buffer.from(verifyHash, "hex")
    if (hashBuf.length !== verifyBuf.length) return false

    return crypto.timingSafeEqual(hashBuf, verifyBuf)
  } catch {
    return false
  }
}

/**
 * Checks if a stored password hash is using outdated iterations (< 210,000).
 */
export function isLegacyPasswordHash(stored: string): boolean {
  const parts = stored.split(":")
  if (parts.length === 2) return true
  if (parts.length === 3) {
    const iters = parseInt(parts[1], 10)
    return isNaN(iters) || iters < DEFAULT_ITERATIONS
  }
  return false
}
