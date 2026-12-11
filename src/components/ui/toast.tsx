"use client"

import React, { createContext, useCallback, useContext, useRef, useState } from "react"
import { AnimatePresence, motion, useReducedMotion } from "framer-motion"
import { CheckCircle2, XCircle, Info, X } from "lucide-react"
import { cn } from "@/lib/utils"
import { toastVariants } from "@/lib/motion"

// ---------------------------------------------------------------------------
// Types
// ---------------------------------------------------------------------------

export type ToastType = "success" | "error" | "info"

interface Toast {
  id: string
  type: ToastType
  title: string
  description?: string
}

interface ToastContextValue {
  toast: (type: ToastType, title: string, description?: string) => void
  success: (title: string, description?: string) => void
  error: (title: string, description?: string) => void
  info: (title: string, description?: string) => void
}

// ---------------------------------------------------------------------------
// Context
// ---------------------------------------------------------------------------

const ToastContext = createContext<ToastContextValue | undefined>(undefined)

export function useToast(): ToastContextValue {
  const ctx = useContext(ToastContext)
  if (!ctx) {
    // Graceful no-op if used outside provider
    const noop = () => {}
    return { toast: noop, success: noop, error: noop, info: noop }
  }
  return ctx
}

// ---------------------------------------------------------------------------
// Single Toast Item
// ---------------------------------------------------------------------------

function ToastItem({ toast: t, onDismiss }: { toast: Toast; onDismiss: () => void }) {
  const shouldReduceMotion = useReducedMotion()

  const icons: Record<ToastType, React.ReactNode> = {
    success: <CheckCircle2 className="w-4 h-4 text-emerald-500 shrink-0" />,
    error: <XCircle className="w-4 h-4 text-rose-500 shrink-0" />,
    info: <Info className="w-4 h-4 text-blue-500 shrink-0" />,
  }

  const borderColors: Record<ToastType, string> = {
    success: "border-l-emerald-500",
    error: "border-l-rose-500",
    info: "border-l-blue-500",
  }

  return (
    <motion.div
      layout
      variants={shouldReduceMotion ? undefined : toastVariants}
      initial="hidden"
      animate="visible"
      exit="exit"
      className={cn(
        "flex items-start gap-3 w-full max-w-sm bg-card border border-border shadow-lg rounded-xl p-3.5 select-none",
        "border-l-4",
        borderColors[t.type]
      )}
      role="alert"
      aria-live="polite"
    >
      {icons[t.type]}
      <div className="flex-1 min-w-0">
        <p className="text-xs font-bold text-foreground leading-tight">{t.title}</p>
        {t.description && (
          <p className="text-[10px] text-muted-foreground mt-0.5 leading-relaxed">{t.description}</p>
        )}
      </div>
      <button
        onClick={onDismiss}
        className="p-0.5 rounded text-muted-foreground hover:text-foreground transition-colors shrink-0 -mt-0.5"
        aria-label="Dismiss notification"
      >
        <X className="w-3.5 h-3.5" />
      </button>
    </motion.div>
  )
}

// ---------------------------------------------------------------------------
// Provider
// ---------------------------------------------------------------------------

export function ToastProvider({ children }: { children: React.ReactNode }) {
  const [toasts, setToasts] = useState<Toast[]>([])
  const timers = useRef<Map<string, ReturnType<typeof setTimeout>>>(new Map())

  const dismiss = useCallback((id: string) => {
    setToasts((prev) => prev.filter((t) => t.id !== id))
    const timer = timers.current.get(id)
    if (timer) {
      clearTimeout(timer)
      timers.current.delete(id)
    }
  }, [])

  const addToast = useCallback(
    (type: ToastType, title: string, description?: string) => {
      const id = `toast-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`
      setToasts((prev) => [...prev.slice(-4), { id, type, title, description }])

      const timer = setTimeout(() => {
        dismiss(id)
      }, 4000)
      timers.current.set(id, timer)
    },
    [dismiss]
  )

  const contextValue: ToastContextValue = {
    toast: addToast,
    success: (title, desc) => addToast("success", title, desc),
    error: (title, desc) => addToast("error", title, desc),
    info: (title, desc) => addToast("info", title, desc),
  }

  return (
    <ToastContext.Provider value={contextValue}>
      {children}

      {/* Toast Stack Portal */}
      <div
        aria-label="Notifications"
        className="fixed bottom-5 right-5 sm:right-5 left-5 sm:left-auto z-[200] flex flex-col gap-2 items-end pointer-events-none"
      >
        <AnimatePresence mode="popLayout">
          {toasts.map((t) => (
            <div key={t.id} className="pointer-events-auto w-full sm:w-auto">
              <ToastItem toast={t} onDismiss={() => dismiss(t.id)} />
            </div>
          ))}
        </AnimatePresence>
      </div>
    </ToastContext.Provider>
  )
}
