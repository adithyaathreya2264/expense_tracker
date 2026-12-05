"use client"

import React, { useCallback, useEffect, useState } from "react"
import { AnimatePresence, motion, useReducedMotion } from "framer-motion"
import { AlertTriangle } from "lucide-react"
import { cn } from "@/lib/utils"
import { confirmDialogVariants, overlayVariants } from "@/lib/motion"

// ---------------------------------------------------------------------------
// Types
// ---------------------------------------------------------------------------

interface ConfirmOptions {
  title?: string
  description?: string
  confirmLabel?: string
  cancelLabel?: string
  danger?: boolean
}

interface ConfirmState extends ConfirmOptions {
  resolve: (value: boolean) => void
}

interface ConfirmContextValue {
  confirm: (options?: ConfirmOptions) => Promise<boolean>
}

// ---------------------------------------------------------------------------
// Context
// ---------------------------------------------------------------------------

import { createContext, useContext } from "react"
const ConfirmContext = createContext<ConfirmContextValue | undefined>(undefined)

export function useConfirm(): ConfirmContextValue {
  const ctx = useContext(ConfirmContext)
  if (!ctx) {
    return {
      confirm: () => Promise.resolve(window.confirm("Are you sure?")),
    }
  }
  return ctx
}

// ---------------------------------------------------------------------------
// Dialog UI
// ---------------------------------------------------------------------------

function ConfirmDialog({
  state,
  onConfirm,
  onCancel,
}: {
  state: ConfirmState
  onConfirm: () => void
  onCancel: () => void
}) {
  const shouldReduceMotion = useReducedMotion()

  // Keyboard: Enter = confirm, Esc = cancel
  useEffect(() => {
    const handleKey = (e: KeyboardEvent) => {
      if (e.key === "Enter") {
        e.preventDefault()
        onConfirm()
      } else if (e.key === "Escape") {
        onCancel()
      }
    }
    window.addEventListener("keydown", handleKey)
    return () => window.removeEventListener("keydown", handleKey)
  }, [onConfirm, onCancel])

  return (
    <div className="fixed inset-0 z-[150] flex items-center justify-center p-4">
      {/* Backdrop */}
      <motion.div
        variants={shouldReduceMotion ? undefined : overlayVariants}
        initial="hidden"
        animate="visible"
        exit="exit"
        onClick={onCancel}
        className="absolute inset-0 bg-black/50 backdrop-blur-[2px]"
        aria-hidden="true"
      />

      {/* Dialog */}
      <motion.div
        variants={shouldReduceMotion ? undefined : confirmDialogVariants}
        initial="hidden"
        animate="visible"
        exit="exit"
        role="alertdialog"
        aria-modal="true"
        aria-labelledby="confirm-title"
        aria-describedby="confirm-desc"
        className="relative z-10 w-full max-w-sm bg-card border border-border shadow-2xl rounded-2xl p-6 space-y-4"
      >
        {/* Icon + Title */}
        <div className="flex items-start gap-3">
          {state.danger && (
            <div className="w-9 h-9 rounded-lg bg-rose-500/10 border border-rose-500/20 flex items-center justify-center shrink-0">
              <AlertTriangle className="w-4.5 h-4.5 text-rose-500" />
            </div>
          )}
          <div>
            <h3
              id="confirm-title"
              className="text-sm font-bold text-foreground tracking-tight"
            >
              {state.title || "Are you sure?"}
            </h3>
            {state.description && (
              <p id="confirm-desc" className="text-xs text-muted-foreground mt-1 leading-relaxed">
                {state.description}
              </p>
            )}
          </div>
        </div>

        {/* Actions */}
        <div className="flex items-center justify-end gap-2 pt-1">
          <button
            onClick={onCancel}
            className="px-4 py-2 text-xs font-semibold rounded-lg border border-border hover:bg-muted transition-colors"
            autoFocus
          >
            {state.cancelLabel || "Cancel"}
          </button>
          <button
            onClick={onConfirm}
            className={cn(
              "px-4 py-2 text-xs font-bold rounded-lg shadow-sm transition-all active:scale-95",
              state.danger
                ? "bg-rose-600 text-white hover:bg-rose-700"
                : "bg-primary text-primary-foreground hover:bg-primary/90"
            )}
          >
            {state.confirmLabel || "Confirm"}
          </button>
        </div>
      </motion.div>
    </div>
  )
}

// ---------------------------------------------------------------------------
// Provider
// ---------------------------------------------------------------------------

export function ConfirmProvider({ children }: { children: React.ReactNode }) {
  const [dialogState, setDialogState] = useState<ConfirmState | null>(null)

  const confirm = useCallback((options?: ConfirmOptions): Promise<boolean> => {
    return new Promise((resolve) => {
      setDialogState({ ...options, resolve })
    })
  }, [])

  const handleConfirm = useCallback(() => {
    dialogState?.resolve(true)
    setDialogState(null)
  }, [dialogState])

  const handleCancel = useCallback(() => {
    dialogState?.resolve(false)
    setDialogState(null)
  }, [dialogState])

  return (
    <ConfirmContext.Provider value={{ confirm }}>
      {children}
      <AnimatePresence>
        {dialogState && (
          <ConfirmDialog
            state={dialogState}
            onConfirm={handleConfirm}
            onCancel={handleCancel}
          />
        )}
      </AnimatePresence>
    </ConfirmContext.Provider>
  )
}
