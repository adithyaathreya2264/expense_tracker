"use client"

import React from "react"
import { usePathname } from "next/navigation"
import { useLayout } from "./layout-context"
import { Menu, Search, Bell, Wallet } from "lucide-react"
import ThemeToggle from "../theme-toggle"
import { usePreferences } from "@/components/preferences-provider"


export default function Header() {
  const pathname = usePathname()
  const { setMobileNavOpen, sidebarCollapsed, setSidebarCollapsed } = useLayout()
  const { preferences } = usePreferences()

  // Get Page Title from path
  const getPageTitle = () => {
    switch (pathname) {
      case "/":
        return "Overview"
      case "/transactions":
        return "Transactions"
      case "/budgets":
        return "Budgets"
      case "/analytics":
        return "Analytics"
      case "/goals":
        return "Goals"
      case "/settings":
        return "Settings"
      default:
        return "Dashboard"
    }
  }

  return (
    <header className="h-16 border-b border-border bg-card/85 backdrop-blur-md sticky top-0 flex items-center justify-between px-4 md:px-6 z-10 select-none">
      <div className="flex items-center gap-4">
        {/* Mobile Nav Toggle */}
        <button
          onClick={() => setMobileNavOpen(true)}
          className="md:hidden p-2 rounded-lg text-muted-foreground hover:bg-muted hover:text-foreground transition-colors"
          aria-label="Open navigation menu"
        >
          <Menu className="w-5 h-5" />
        </button>

        {/* Collapsed desktop sidebar indicator/toggle */}
        <button
          onClick={() => setSidebarCollapsed(!sidebarCollapsed)}
          className="hidden md:flex p-1.5 rounded-lg text-muted-foreground hover:bg-muted hover:text-foreground transition-colors"
          aria-label={sidebarCollapsed ? "Expand sidebar" : "Collapse sidebar"}
        >
          <Menu className="w-4 h-4" />
        </button>

        {/* Page Title */}
        <h1 className="text-base md:text-lg font-semibold tracking-tight text-foreground font-sans">
          {getPageTitle()}
        </h1>
      </div>

      {/* Middle Search Bar Mockup */}
      <div className="hidden sm:flex items-center max-w-xs md:max-w-sm w-full relative">
        <Search className="w-4 h-4 absolute left-3 text-muted-foreground/60" />
        <input
          type="search"
          placeholder="Search transactions, budgets..."
          className="w-full text-xs md:text-sm pl-9 pr-4 py-1.5 bg-muted/40 border border-border rounded-lg placeholder-muted-foreground/50 focus:outline-none focus:ring-1 focus:ring-ring focus:bg-background transition-all duration-200"
        />
      </div>

      {/* Actions */}
      <div className="flex items-center gap-2">
        {/* Mobile Logo Indicator */}
        <div className="flex sm:hidden items-center justify-center w-8 h-8 rounded-lg bg-primary text-primary-foreground font-semibold shadow-sm mr-1">
          <Wallet className="w-4 h-4" />
        </div>

        {/* Notifications Button */}
        <button
          className="w-9 h-9 rounded-lg border border-border/80 hover:bg-muted/80 flex items-center justify-center text-muted-foreground hover:text-foreground transition-colors relative group"
          aria-label="View notifications"
        >
          <Bell className="w-4.5 h-4.5" />
          <span className="absolute top-2 right-2.5 w-1.5 h-1.5 bg-red-500 rounded-full animate-pulse" />
          
          {/* Tooltip */}
          <span className="absolute top-11 invisible opacity-0 group-hover:visible group-hover:opacity-100 bg-popover text-popover-foreground text-[10px] px-2 py-1 rounded shadow-md border border-border transition-all duration-150 z-50 whitespace-nowrap pointer-events-none">
            Notifications
          </span>
        </button>

        {/* Theme Switching Button */}
        <ThemeToggle />

        {/* Profile Avatar */}
        <div className="w-9 h-9 rounded-lg bg-secondary text-secondary-foreground border border-border flex items-center justify-center font-bold text-xs select-none uppercase">
          {(() => {
            const user = preferences.user
            if (!user || !user.name) return "US"
            return user.name
              .split(" ")
              .map((n) => n[0])
              .join("")
              .substring(0, 2)
          })()}
        </div>
      </div>
    </header>
  )
}
