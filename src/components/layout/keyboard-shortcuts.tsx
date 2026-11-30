"use client"

import { useEffect } from "react"
import { useLayout } from "./layout-context"

/**
 * Global keyboard shortcuts. Mounted inside ShellContent (authenticated routes only).
 *
 * Shortcuts:
 *   N         → Open New Transaction modal
 *   /         → Focus the main search input
 *   Escape    → Close mobile nav drawer (modals handle their own Esc)
 *
 * All shortcuts are suppressed when the focused element is an input, textarea, or select.
 */
export default function KeyboardShortcuts() {
  const { setNewTransactionOpen, setMobileNavOpen, mobileNavOpen } = useLayout()

  useEffect(() => {
    const isTypingTarget = (el: EventTarget | null): boolean => {
      if (!el || !(el instanceof HTMLElement)) return false
      const tag = el.tagName.toLowerCase()
      return (
        tag === "input" ||
        tag === "textarea" ||
        tag === "select" ||
        el.isContentEditable
      )
    }

    const handleKeyDown = (e: KeyboardEvent) => {
      // Skip if modifier keys are held (avoid interfering with browser shortcuts)
      if (e.metaKey || e.ctrlKey || e.altKey) return
      // Skip when typing in an input-like element
      if (isTypingTarget(document.activeElement)) return

      switch (e.key) {
        case "n":
        case "N":
          e.preventDefault()
          setNewTransactionOpen(true)
          break

        case "/":
          e.preventDefault()
          // Focus the search input in the header or transactions page
          const searchInput = document.querySelector<HTMLInputElement>(
            "input[type='search'], input[placeholder*='Search']"
          )
          if (searchInput) {
            searchInput.focus()
            searchInput.select()
          }
          break

        case "Escape":
          // Close mobile nav if open (modals handle their own Esc internally)
          if (mobileNavOpen) {
            setMobileNavOpen(false)
          }
          break
      }
    }

    window.addEventListener("keydown", handleKeyDown)
    return () => window.removeEventListener("keydown", handleKeyDown)
  }, [mobileNavOpen, setMobileNavOpen, setNewTransactionOpen])

  return null
}
