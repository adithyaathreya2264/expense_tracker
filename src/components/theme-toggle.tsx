"use client"

import React, { useEffect, useState } from "react"
import { useTheme } from "next-themes"
import { Sun, Moon, Laptop } from "lucide-react"
import { motion } from "framer-motion"

export default function ThemeToggle() {
  const { theme, setTheme } = useTheme()
  const [mounted, setMounted] = useState(false)

  // Prevent hydration mismatch
  useEffect(() => {
    setMounted(true)
  }, [])

  if (!mounted) {
    return (
      <div className="w-9 h-9 rounded-lg border border-border/40 bg-card flex items-center justify-center text-muted-foreground/50">
        <Sun className="w-[18px] h-[18px]" />
      </div>
    )
  }

  // Define cycle order: system -> light -> dark
  const handleToggle = () => {
    if (theme === "system") {
      setTheme("light")
    } else if (theme === "light") {
      setTheme("dark")
    } else {
      setTheme("system")
    }
  }

  return (
    <button
      onClick={handleToggle}
      className="w-9 h-9 rounded-lg border border-border bg-card hover:bg-muted/80 flex items-center justify-center text-muted-foreground hover:text-foreground transition-all duration-200 focus:outline-none focus:ring-1 focus:ring-ring relative group"
      aria-label={`Current theme: ${theme}. Toggle to change.`}
      title={`Theme: ${theme}`}
    >
      <div className="relative w-[18px] h-[18px] flex items-center justify-center">
        {theme === "system" && (
          <motion.div
            key="system"
            initial={{ opacity: 0, scale: 0.8 }}
            animate={{ opacity: 1, scale: 1 }}
            exit={{ opacity: 0, scale: 0.8 }}
            transition={{ duration: 0.15 }}
          >
            <Laptop className="w-[18px] h-[18px]" />
          </motion.div>
        )}

        {theme === "light" && (
          <motion.div
            key="light"
            initial={{ opacity: 0, scale: 0.8 }}
            animate={{ opacity: 1, scale: 1 }}
            exit={{ opacity: 0, scale: 0.8 }}
            transition={{ duration: 0.15 }}
          >
            <Sun className="w-[18px] h-[18px]" />
          </motion.div>
        )}

        {theme === "dark" && (
          <motion.div
            key="dark"
            initial={{ opacity: 0, scale: 0.8 }}
            animate={{ opacity: 1, scale: 1 }}
            exit={{ opacity: 0, scale: 0.8 }}
            transition={{ duration: 0.15 }}
          >
            <Moon className="w-[18px] h-[18px]" />
          </motion.div>
        )}
      </div>

      {/* Tooltip */}
      <span className="absolute top-11 invisible opacity-0 group-hover:visible group-hover:opacity-100 bg-popover text-popover-foreground text-[10px] px-2 py-1 rounded shadow-md border border-border transition-all duration-150 z-50 whitespace-nowrap pointer-events-none">
        Theme: {theme}
      </span>
    </button>
  )
}
