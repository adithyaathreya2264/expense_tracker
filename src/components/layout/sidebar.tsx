"use client"

import React from "react"
import Link from "next/link"
import { usePathname, useRouter } from "next/navigation"
import { useLayout } from "./layout-context"
import { motion } from "framer-motion"
import {
  LayoutDashboard,
  ArrowLeftRight,
  PieChart,
  BarChart3,
  Target,
  Settings,
  ChevronLeft,
  ChevronRight,
  Wallet,
  LogOut,
} from "lucide-react"
import { usePreferences } from "@/components/preferences-provider"
import { logoutAction } from "@/lib/actions/auth"
import { useConfirm } from "@/components/ui/confirm-dialog"
import { cn } from "@/lib/utils"

export default function Sidebar() {
  const pathname = usePathname()
  const router = useRouter()
  const { sidebarCollapsed, setSidebarCollapsed } = useLayout()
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
      router.push("/login")
      router.refresh()
    }
  }

  return (
    <aside
      className={cn(
        "hidden md:flex flex-col h-screen sticky top-0 bg-card border-r border-border transition-all duration-300 ease-in-out z-20 motion-reduce:transition-none",
        sidebarCollapsed ? "w-16" : "w-64"
      )}
    >
      {/* Sidebar Header */}
      <div className="h-16 flex items-center justify-between px-4 border-b border-border">
        <Link href="/" className="flex items-center gap-3 overflow-hidden select-none">
          <div className="flex-shrink-0 w-8 h-8 rounded-lg bg-primary flex items-center justify-center text-primary-foreground font-semibold shadow-sm shadow-primary/20">
            <Wallet className="w-4 h-4" />
          </div>
          <span
            className={cn(
              "font-semibold text-lg tracking-tight transition-opacity duration-300 font-sans",
              sidebarCollapsed ? "opacity-0 w-0 pointer-events-none" : "opacity-100"
            )}
          >
            AeroSpend
          </span>
        </Link>

        {!sidebarCollapsed && (
          <button
            onClick={() => setSidebarCollapsed(true)}
            aria-label="Collapse sidebar"
            className="p-1 rounded-md text-muted-foreground hover:text-foreground hover:bg-muted transition-colors duration-150"
          >
            <ChevronLeft className="w-4 h-4" />
          </button>
        )}
      </div>

      {/* Navigation Links */}
      <nav className="flex-1 py-6 px-3 space-y-1 overflow-y-auto">
        {navItems.map((item) => {
          const isActive = pathname === item.href
          return (
            <motion.div
              key={item.href}
              whileTap={{ scale: 0.97 }}
              style={{ borderRadius: 8 }}
            >
              <Link
                href={item.href}
                className={cn(
                  "flex items-center gap-3 px-3 py-2.5 rounded-lg text-sm font-medium transition-all duration-200 group relative select-none",
                  "border-l-2",
                  isActive
                    ? "bg-secondary text-foreground font-semibold shadow-sm border-l-foreground"
                    : "text-muted-foreground hover:text-foreground hover:bg-muted/50 border-l-transparent"
                )}
              >
                <item.icon
                  className={cn(
                    "w-4 h-4 transition-transform duration-200 group-hover:scale-105",
                    isActive ? "text-foreground" : "text-muted-foreground group-hover:text-foreground"
                  )}
                />
                <span
                  className={cn(
                    "transition-all duration-300 whitespace-nowrap",
                    sidebarCollapsed ? "opacity-0 w-0 pointer-events-none" : "opacity-100"
                  )}
                >
                  {item.name}
                </span>

                {/* Tooltip on collapsed state */}
                {sidebarCollapsed && (
                  <div className="absolute left-14 invisible opacity-0 group-hover:visible group-hover:opacity-100 bg-popover text-popover-foreground text-xs px-2.5 py-1.5 rounded-md shadow-md border border-border transition-all duration-150 z-50 whitespace-nowrap pointer-events-none">
                    {item.name}
                  </div>
                )}
              </Link>
            </motion.div>
          )
        })}
      </nav>

      {/* Sidebar Footer / User section */}
      <div className="p-4 border-t border-border flex items-center justify-between">
        {sidebarCollapsed ? (
          <div className="mx-auto flex flex-col gap-1">
            {/* Expand toggle */}
            <button
              onClick={() => setSidebarCollapsed(false)}
              aria-label="Expand sidebar"
              className="p-2 rounded-lg text-muted-foreground hover:text-foreground hover:bg-muted transition-colors"
            >
              <ChevronRight className="w-4 h-4" />
            </button>
            {/* Sign out */}
            <button
              onClick={handleLogout}
              aria-label="Sign out"
              className="p-2 rounded-lg text-muted-foreground hover:text-rose-600 hover:bg-rose-500/10 transition-colors"
            >
              <LogOut className="w-4 h-4" />
            </button>
          </div>
        ) : (
          <div className="flex items-center gap-2.5 w-full">
            <div className="w-8 h-8 rounded-full bg-secondary text-foreground border border-border flex items-center justify-center font-bold text-xs select-none uppercase shrink-0">
              {getInitials(user?.name || "")}
            </div>
            <div className="flex-1 overflow-hidden min-w-0">
              <p className="text-xs font-bold truncate text-foreground">{user?.name || "Member"}</p>
              <p className="text-[10px] text-muted-foreground truncate">{user?.email || "user@aerospend.com"}</p>
            </div>
            <button
              onClick={handleLogout}
              className="p-1.5 rounded-lg text-muted-foreground hover:text-rose-600 hover:bg-rose-500/10 transition-colors shrink-0"
              title="Sign out"
            >
              <LogOut className="w-3.5 h-3.5" />
            </button>
          </div>
        )}
      </div>
    </aside>
  )
}
