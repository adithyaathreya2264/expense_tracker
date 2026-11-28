"use client"

import React, { useState, useEffect } from "react"
import { motion, AnimatePresence, useReducedMotion } from "framer-motion"
import { X, Trash2 } from "lucide-react"
import { Category } from "@prisma/client"
import { cn, getCurrencySymbol } from "@/lib/utils"
import { createOrUpdateBudgetAction, deleteBudgetAction } from "@/lib/actions/budgets"
import { useConfirm } from "@/components/ui/confirm-dialog"
import { usePreferences } from "@/components/preferences-provider"

interface BudgetModalProps {
  isOpen: boolean
  onClose: () => void
  categories: Category[]
  budget?: any // if passed, we are editing
  month: number
  year: number
}

export default function BudgetModal({
  isOpen,
  onClose,
  categories,
  budget,
  month,
  year,
}: BudgetModalProps) {
  const shouldReduceMotion = useReducedMotion()
  const { confirm } = useConfirm()
  const { preferences } = usePreferences()
  const currencySymbol = getCurrencySymbol(preferences.currency, preferences.locale)
  const isEdit = !!budget

  const [categoryId, setCategoryId] = useState("")
  const [limit, setLimit] = useState("")
  const [isSubmitting, setIsSubmitting] = useState(false)
  const [error, setError] = useState("")

  useEffect(() => {
    if (isOpen) {
      if (budget) {
        setCategoryId(budget.categoryId)
        setLimit((budget.limit / 100).toString()) // convert cents to dollars
      } else {
        // Find first category not already budgeted if possible, or default
        setCategoryId(categories[0]?.id || "")
        setLimit("")
      }
      setError("")
    }
  }, [isOpen, budget, categories])

  if (!isOpen) return null

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    setIsSubmitting(true)
    setError("")

    try {
      const res = await createOrUpdateBudgetAction(categoryId, parseFloat(limit), month, year)
      if (res.success) {
        onClose()
      } else {
        setError(res.error || "An error occurred")
      }
    } catch (err: any) {
      setError(err.message || "Failed to save budget")
    } finally {
      setIsSubmitting(false)
    }
  }

  const handleDelete = async () => {
    if (!budget) return
    const confirmed = await confirm({
      title: "Delete Budget Limit",
      description: "Are you sure you want to delete this budget limit?",
      confirmLabel: "Delete Budget",
      cancelLabel: "Cancel",
      danger: true,
    })
    if (!confirmed) return

    setIsSubmitting(true)
    try {
      const res = await deleteBudgetAction(budget.id)
      if (res.success) {
        onClose()
      } else {
        setError(res.error || "Failed to delete budget")
      }
    } catch (err: any) {
      setError(err.message || "Deletion error")
    } finally {
      setIsSubmitting(false)
    }
  }

  const overlayVariants = {
    hidden: { opacity: 0 },
    visible: { opacity: 0.4 },
  }

  const contentVariants = {
    hidden: {
      y: shouldReduceMotion ? 0 : "100%",
      opacity: shouldReduceMotion ? 0 : 0.8,
      scale: 1,
    },
    visible: {
      y: 0,
      opacity: 1,
      scale: 1,
      transition: { type: "spring" as const, damping: 26, stiffness: 220 },
    },
    exit: {
      y: shouldReduceMotion ? 0 : "100%",
      opacity: 0,
      transition: { duration: 0.2 },
    },
  }

  return (
    <AnimatePresence>
      <div className="fixed inset-0 z-50 flex items-end md:items-center justify-center">
        {/* Backdrop overlay */}
        <motion.div
          variants={overlayVariants}
          initial="hidden"
          animate="visible"
          exit="hidden"
          onClick={onClose}
          className="fixed inset-0 bg-black"
        />

        {/* Modal content container */}
        <motion.div
          variants={contentVariants}
          initial="hidden"
          animate="visible"
          exit="exit"
          className={cn(
            "relative bg-card w-full md:max-w-md border border-border shadow-2xl rounded-t-2xl md:rounded-2xl max-h-[85vh] md:max-h-[90vh] flex flex-col overflow-hidden z-10 transition-colors"
          )}
        >
          {/* Top handle bar for mobile */}
          <div className="w-12 h-1 bg-muted rounded-full mx-auto my-3 md:hidden flex-shrink-0" />

          {/* Header */}
          <div className="flex items-center justify-between px-6 py-4 border-b border-border select-none flex-shrink-0">
            <h3 className="font-bold text-sm md:text-base">
              {isEdit ? "Modify Category Budget" : "Setup Category Budget"}
            </h3>
            <button
              onClick={onClose}
              className="p-1 rounded-md text-muted-foreground hover:bg-muted hover:text-foreground transition-colors"
            >
              <X className="w-4.5 h-4.5" />
            </button>
          </div>

          {/* Form */}
          <form onSubmit={handleSubmit} className="p-6 space-y-5">
            {error && (
              <div className="p-3 bg-rose-500/10 border border-rose-500/20 rounded-xl text-rose-600 dark:text-rose-400 text-xs font-medium">
                {error}
              </div>
            )}

            {/* Category Dropdown */}
            <div className="space-y-1.5">
              <label className="text-[10px] font-semibold uppercase tracking-wider text-muted-foreground">
                Category
              </label>
              <select
                disabled={isEdit}
                value={categoryId}
                onChange={(e) => setCategoryId(e.target.value)}
                className="w-full text-xs px-3.5 py-2.5 bg-muted/40 border border-border rounded-xl focus:outline-none focus:ring-1 focus:ring-ring focus:bg-background transition-all cursor-pointer capitalize font-semibold disabled:opacity-60 disabled:cursor-not-allowed"
              >
                {categories.map((cat) => (
                  <option key={cat.id} value={cat.id}>
                    {cat.name}
                  </option>
                ))}
              </select>
            </div>

            {/* Limit Amount */}
            <div className="space-y-1.5">
              <label className="text-[10px] font-semibold uppercase tracking-wider text-muted-foreground">
                Monthly Spend Limit ({preferences.currency})
              </label>
              <div className="relative">
                <span className="text-xs font-bold text-muted-foreground/80 absolute left-3 top-1/2 -translate-y-1/2 select-none">
                  {currencySymbol}
                </span>
                <input
                  type="number"
                  step="0.01"
                  min="0.01"
                  required
                  placeholder="e.g. 500.00"
                  value={limit}
                  onChange={(e) => setLimit(e.target.value)}
                  className="w-full text-xs pl-8 pr-3.5 py-2.5 bg-muted/40 border border-border rounded-xl focus:outline-none focus:ring-1 focus:ring-ring focus:bg-background transition-all font-semibold"
                />
              </div>
            </div>

            {/* Footer Buttons */}
            <div className="pt-2 flex items-center justify-between gap-3 select-none">
              <div>
                {isEdit && (
                  <button
                    type="button"
                    disabled={isSubmitting}
                    onClick={handleDelete}
                    className="p-2 text-rose-600 hover:bg-rose-500/10 rounded-lg transition-colors border border-transparent hover:border-rose-500/10 disabled:opacity-50"
                    title="Remove Budget Limit"
                  >
                    <Trash2 className="w-4.5 h-4.5" />
                  </button>
                )}
              </div>

              <div className="flex gap-2">
                <button
                  type="button"
                  onClick={onClose}
                  disabled={isSubmitting}
                  className="px-4 py-2 text-xs font-semibold hover:bg-muted rounded-lg border border-border/80 transition-colors disabled:opacity-50"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={isSubmitting}
                  className="px-4.5 py-2 text-xs font-semibold bg-primary text-primary-foreground hover:bg-primary/95 rounded-lg shadow-sm transition-colors disabled:opacity-50"
                >
                  {isSubmitting ? "Saving..." : isEdit ? "Save Changes" : "Setup Budget"}
                </button>
              </div>
            </div>
          </form>
        </motion.div>
      </div>
    </AnimatePresence>
  )
}
