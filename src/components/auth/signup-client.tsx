"use client"

import React, { useState } from "react"
import Link from "next/link"
import { useRouter } from "next/navigation"
import { motion } from "framer-motion"
import { Lock, Mail, User, Wallet, ArrowRight, ShieldCheck } from "lucide-react"
import { registerAction } from "@/lib/actions/auth"

export default function SignupClient() {
  const router = useRouter()
  const [name, setName] = useState("")
  const [email, setEmail] = useState("")
  const [password, setPassword] = useState("")
  const [isSubmitting, setIsSubmitting] = useState(false)
  const [error, setError] = useState("")

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    setIsSubmitting(true)
    setError("")

    try {
      const res = await registerAction({ name, email, password })
      if (res.success) {
        router.push("/")
        router.refresh()
      } else {
        setError(res.error || "Failed to create account")
      }
    } catch (err: any) {
      setError(err.message || "An error occurred during registration")
    } finally {
      setIsSubmitting(false)
    }
  }

  return (
    <div className="min-h-screen flex flex-col justify-center items-center px-4 bg-background transition-colors duration-200">
      <motion.div
        initial={{ opacity: 0, y: 15 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.4 }}
        className="w-full max-w-md bg-card border border-border shadow-2xl rounded-2xl p-8 space-y-6"
      >
        {/* Brand Logo */}
        <div className="flex flex-col items-center space-y-2 select-none">
          <div className="w-11 h-11 bg-primary rounded-xl flex items-center justify-center text-primary-foreground shadow-md">
            <Wallet className="w-5.5 h-5.5" />
          </div>
          <h2 className="text-xl font-bold tracking-tight text-foreground mt-2">
            Create an Account
          </h2>
          <p className="text-[11px] text-muted-foreground">
            Get started with premium budgeting tools in minutes.
          </p>
        </div>

        {/* Error notification */}
        {error && (
          <motion.div
            initial={{ opacity: 0, scale: 0.95 }}
            animate={{ opacity: 1, scale: 1 }}
            className="p-3 bg-rose-500/10 border border-rose-500/20 rounded-xl text-rose-600 dark:text-rose-400 text-xs font-semibold"
          >
            {error}
          </motion.div>
        )}

        {/* Form Fields */}
        <form onSubmit={handleSubmit} className="space-y-4">
          <div className="space-y-1.5">
            <label className="text-[10px] font-semibold uppercase tracking-wider text-muted-foreground">
              Full Name
            </label>
            <div className="relative">
              <User className="w-4 h-4 text-muted-foreground/60 absolute left-3 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                required
                placeholder=""
                value={name}
                onChange={(e) => setName(e.target.value)}
                className="w-full text-xs pl-9 pr-3.5 py-2.5 bg-muted/40 border border-border rounded-xl focus:outline-none focus:ring-1 focus:ring-ring focus:bg-background transition-all font-semibold capitalize"
              />
            </div>
          </div>

          <div className="space-y-1.5">
            <label className="text-[10px] font-semibold uppercase tracking-wider text-muted-foreground">
              Email Address
            </label>
            <div className="relative">
              <Mail className="w-4 h-4 text-muted-foreground/60 absolute left-3 top-1/2 -translate-y-1/2" />
              <input
                type="email"
                required
                placeholder="you@domain.com"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                className="w-full text-xs pl-9 pr-3.5 py-2.5 bg-muted/40 border border-border rounded-xl focus:outline-none focus:ring-1 focus:ring-ring focus:bg-background transition-all font-medium"
              />
            </div>
          </div>

          <div className="space-y-1.5">
            <label className="text-[10px] font-semibold uppercase tracking-wider text-muted-foreground">
              Password
            </label>
            <div className="relative">
              <Lock className="w-4 h-4 text-muted-foreground/60 absolute left-3 top-1/2 -translate-y-1/2" />
              <input
                type="password"
                required
                placeholder="Password (min 6 characters)"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                className="w-full text-xs pl-9 pr-3.5 py-2.5 bg-muted/40 border border-border rounded-xl focus:outline-none focus:ring-1 focus:ring-ring focus:bg-background transition-all font-semibold"
              />
            </div>
          </div>

          {/* Submit */}
          <button
            type="submit"
            disabled={isSubmitting}
            className="w-full py-2.5 bg-primary text-primary-foreground hover:bg-primary/95 font-semibold rounded-xl text-xs flex items-center justify-center gap-1.5 shadow-md disabled:opacity-50 transition-all select-none"
          >
            {isSubmitting ? "Creating account..." : "Register & Start Free"}
            <ArrowRight className="w-3.5 h-3.5" />
          </button>
        </form>

        {/* Redirect toggle */}
        <div className="pt-2 border-t border-border/60 text-center text-xs text-muted-foreground select-none">
          Already have an account?{" "}
          <Link href="/login" className="text-primary font-bold hover:underline">
            Sign in here
          </Link>
        </div>

        {/* Security badge footer */}
        <div className="flex justify-center items-center gap-1.5 text-[9px] text-muted-foreground/80 leading-normal select-none">
          <ShieldCheck className="w-3.5 h-3.5 text-emerald-500" />
          <span>Secured with cryptographic session cookies and encrypted credentials.</span>
        </div>
      </motion.div>
    </div>
  )
}
