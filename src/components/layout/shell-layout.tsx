"use client"

import React from "react"
import { LayoutProvider, useLayout } from "./layout-context"
import Sidebar from "./sidebar"
import Header from "./header"
import MobileNav from "./mobile-nav"
import KeyboardShortcuts from "./keyboard-shortcuts"
import { cn } from "@/lib/utils"
import { ToastProvider } from "@/components/ui/toast"
import { ConfirmProvider } from "@/components/ui/confirm-dialog"

import { usePathname } from "next/navigation"

function ShellContent({ children }: { children: React.ReactNode }) {
  const { sidebarCollapsed } = useLayout()
  const pathname = usePathname()
  const isAuthRoute = pathname === "/login" || pathname === "/signup"

  if (isAuthRoute) {
    return <main className="min-h-screen w-full flex flex-col">{children}</main>
  }

  return (
    <div className="flex min-h-screen w-full bg-background text-foreground">
      {/* Desktop Sidebar */}
      <Sidebar />

      {/* Main Container */}
      <div
        className={cn(
          "flex-1 flex flex-col min-w-0 transition-all duration-300 ease-in-out motion-reduce:transition-none",
          sidebarCollapsed ? "md:pl-0" : "md:pl-0"
          // Flex layout handles sizing automatically — no pl margins needed.
        )}
      >
        {/* Top Header */}
        <Header />

        {/* Dynamic Content */}
        <main className="flex-1 overflow-x-hidden p-4 md:p-6 lg:p-8 max-w-7xl w-full mx-auto">
          {children}
        </main>
      </div>

      {/* Mobile Sidebar Navigation Drawer */}
      <MobileNav />

      {/* Global keyboard shortcuts */}
      <KeyboardShortcuts />
    </div>
  )
}

export default function ShellLayout({ children }: { children: React.ReactNode }) {
  return (
    <ToastProvider>
      <ConfirmProvider>
        <LayoutProvider>
          <ShellContent>{children}</ShellContent>
        </LayoutProvider>
      </ConfirmProvider>
    </ToastProvider>
  )
}

