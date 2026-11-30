"use client"

import React, { createContext, useContext, useState, useEffect } from "react"

interface LayoutContextType {
  sidebarCollapsed: boolean
  setSidebarCollapsed: (value: boolean) => void
  mobileNavOpen: boolean
  setMobileNavOpen: (value: boolean) => void
  /** Global signal to open the New Transaction modal from anywhere in the app */
  newTransactionOpen: boolean
  setNewTransactionOpen: (value: boolean) => void
}

const LayoutContext = createContext<LayoutContextType | undefined>(undefined)

export function LayoutProvider({ children }: { children: React.ReactNode }) {
  const [sidebarCollapsed, setSidebarCollapsed] = useState(false)
  const [mobileNavOpen, setMobileNavOpen] = useState(false)
  const [newTransactionOpen, setNewTransactionOpen] = useState(false)

  // Retrieve sidebar state from localStorage on mount (client-side only)
  useEffect(() => {
    const saved = localStorage.getItem("sidebar-collapsed")
    if (saved) {
      setSidebarCollapsed(saved === "true")
    }
  }, [])

  const handleSetSidebarCollapsed = (value: boolean) => {
    setSidebarCollapsed(value)
    localStorage.setItem("sidebar-collapsed", String(value))
  }

  return (
    <LayoutContext.Provider
      value={{
        sidebarCollapsed,
        setSidebarCollapsed: handleSetSidebarCollapsed,
        mobileNavOpen,
        setMobileNavOpen,
        newTransactionOpen,
        setNewTransactionOpen,
      }}
    >
      {children}
    </LayoutContext.Provider>
  )
}

export function useLayout() {
  const context = useContext(LayoutContext)
  if (!context) {
    throw new Error("useLayout must be used within a LayoutProvider")
  }
  return context
}

