"use client"

import React, { useEffect } from "react"
import Link from "next/link"
import { usePathname } from "next/navigation"
import { useLayout } from "./layout-context"
import { motion, AnimatePresence } from "framer-motion"
import {
  LayoutDashboard,
  ArrowLeftRight,
  PieChart,
  BarChart3,
  Target,
  Settings,
  X,
  Wallet,
  LogOut,
} from "lucide-react"
import { usePreferences } from "@/components/preferences-provider"
import { logoutAction } from "@/lib/actions/auth"
import { useConfirm } from "@/components/ui/confirm-dialog"
import { useRouter } from "next/navigation"
import { cn } from "@/lib/utils"

export default function MobileNav() {
  const pathname = usePathname()
  const router = useRouter()
  const { mobileNavOpen, setMobileNavOpen } = useLayout()
  const { preferences } = usePreferences()
  const { confirm } = useConfirm()
  const user = preferences.user

  const navItems = [
    { name: "Dashboard", href: "/", icon: LayoutDashboard },
    { name: "Transactions", href: "/transactions", icon: ArrowLeftRight },
    { name: "Budgets", href: "/budgets", icon: PieChart },
    { name: "Analytics", href: "/analytics", icon: BarChart3 },
    { name: "Goals", href: "/goals", icon: Target },
    { name: "Settings", href: "/settings", icon: Settings },
  ]

  const getInitials = (name: string | null) => {
    if (!name) return "US"
    return name
      .split(" ")
      .map((n) => n[0])
      .join("")
      .substring(0, 2)
      .toUpperCase()
  }

  const handleLogout = async () => {
    const confirmed = await confirm({
      title: "Sign out?",
      description: "You will be returned to the sign-in screen.",
      confirmLabel: "Sign Out",
      danger: false,
    })
    if (!confirmed) return
    const res = await logoutAction()
    if (res.success) {
      setMobileNavOpen(false)
      router.push("/login")
      router.refresh()
    }
  }

  // Close nav on navigation
  useEffect(() => {
    setMobileNavOpen(false)
  }, [pathname, setMobileNavOpen])

  // Prevent background scroll when menu is open
  useEffect(() => {
    if (mobileNavOpen) {
      document.body.style.overflow = "hidden"
    } else {
      document.body.style.overflow = "unset"
    }
    return () => {
      document.body.style.overflow = "unset"
    }
  }, [mobileNavOpen])

  // Close on Escape key press
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape" && mobileNavOpen) {
        setMobileNavOpen(false)
      }
    }
    window.addEventListener("keydown", handleKeyDown)
    return () => window.removeEventListener("keydown", handleKeyDown)
  }, [mobileNavOpen, setMobileNavOpen])

  return (
    <AnimatePresence>
      {mobileNavOpen && (
        <>
          {/* Backdrop */}
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 0.4 }}
            exit={{ opacity: 0 }}
            onClick={() => setMobileNavOpen(false)}
            className="fixed inset-0 bg-black z-40 md:hidden"
            aria-hidden="true"
          />

          {/* Drawer Panel */}
          <motion.div
            initial={{ x: "-100%" }}
            animate={{ x: 0 }}
            exit={{ x: "-100%" }}
            transition={{ type: "spring", damping: 25, stiffness: 200 }}
            className="fixed inset-y-0 left-0 w-3/4 max-w-sm bg-card border-r border-border shadow-2xl z-50 flex flex-col md:hidden"
            role="dialog"
            aria-modal="true"
            aria-label="Navigation menu"
          >
            {/* Header */}
            <div className="h-16 flex items-center justify-between px-4 border-b border-border">
              <Link
                href="/"
                className="flex items-center gap-3 select-none"
                onClick={() => setMobileNavOpen(false)}
              >
                <div className="w-8 h-8 rounded-lg bg-primary flex items-center justify-center text-primary-foreground font-semibold shadow-sm">
                  <Wallet className="w-4 h-4" />
                </div>
                <span className="font-semibold text-lg tracking-tight font-sans">
                  AeroSpend
                </span>
              </Link>

              <button
                onClick={() => setMobileNavOpen(false)}
                className="p-1.5 rounded-lg text-muted-foreground hover:bg-muted hover:text-foreground transition-colors"
                aria-label="Close menu"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            {/* Links */}
            <nav className="flex-1 py-6 px-4 space-y-1.5 overflow-y-auto">
              {navItems.map((item) => {
                const isActive = pathname === item.href
                return (
                  <Link
                    key={item.href}
                    href={item.href}
                    className={cn(
                      "flex items-center gap-3.5 px-4 py-3 rounded-xl text-sm font-medium transition-all duration-200",
                      isActive
                        ? "bg-secondary text-foreground font-semibold shadow-sm border border-border/50"
                        : "text-muted-foreground hover:text-foreground hover:bg-muted/40"
                    )}
                  >
                    <item.icon
                      className={cn(
                        "w-5 h-5",
                        isActive ? "text-foreground" : "text-muted-foreground"
                      )}
                    />
                    <span>{item.name}</span>
                  </Link>
                )
              })}
            </nav>

            {/* Footer */}
            <div className="p-4 border-t border-border flex items-center justify-between">
              <div className="flex items-center gap-2.5 overflow-hidden">
                <div className="w-9 h-9 rounded-full bg-secondary text-foreground border border-border flex items-center justify-center font-bold text-xs uppercase shrink-0">
                  {getInitials(user?.name || "")}
                </div>
                <div className="overflow-hidden min-w-0">
                  <p className="text-xs font-bold truncate text-foreground">{user?.name || "Member"}</p>
                  <p className="text-[10px] text-muted-foreground truncate">{user?.email || "user@aerospend.com"}</p>
                </div>
              </div>
              <button
                onClick={handleLogout}
                className="p-2 rounded-lg text-muted-foreground hover:text-rose-600 hover:bg-rose-500/10 transition-colors shrink-0"
                aria-label="Sign out"
              >
                <LogOut className="w-4 h-4" />
              </button>
            </div>
          </motion.div>
        </>
      )}
    </AnimatePresence>
  )
}
