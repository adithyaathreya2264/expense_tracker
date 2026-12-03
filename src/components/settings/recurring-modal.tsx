"use client"

import React, { useState, useEffect } from "react"
import { motion, AnimatePresence, useReducedMotion } from "framer-motion"
import { X, Calendar, Trash2, ShieldCheck } from "lucide-react"
import { Category } from "@prisma/client"
import { cn, getCurrencySymbol } from "@/lib/utils"
import { createRecurringAction, updateRecurringAction, deleteRecurringAction } from "@/lib/actions/recurrings"
import { useConfirm } from "@/components/ui/confirm-dialog"
import { usePreferences } from "@/components/preferences-provider"

interface RecurringModalProps {
  isOpen: boolean
  onClose: () => void
  categories: Category[]
  recurring?: any // if passed, we are editing
}

export default function RecurringModal({
  isOpen,
  onClose,
  categories,
  recurring,
}: RecurringModalProps) {
  const shouldReduceMotion = useReducedMotion()
  const { confirm } = useConfirm()
  const { preferences } = usePreferences()
  const currencySymbol = getCurrencySymbol(preferences.currency, preferences.locale)
  const isEdit = !!recurring

  const [type, setType] = useState<"income" | "expense">("expense")
  const [amount, setAmount] = useState("")
  const [description, setDescription] = useState("")
  const [categoryId, setCategoryId] = useState("")
  const [frequency, setFrequency] = useState<"weekly" | "monthly" | "quarterly" | "yearly">("monthly")
  const [nextOccurrence, setNextOccurrence] = useState("")
  const [isActive, setIsActive] = useState(true)
  const [isSubmitting, setIsSubmitting] = useState(false)
  const [error, setError] = useState("")

  useEffect(() => {
    if (isOpen) {
      if (recurring) {
        setType(recurring.type)
        setAmount((recurring.amount / 100).toString()) // convert cents to dollars
        setDescription(recurring.description)
        setCategoryId(recurring.categoryId)
        setFrequency(recurring.frequency)
        const d = new Date(recurring.nextOccurrence)
        setNextOccurrence(d.toISOString().split("T")[0])
        setIsActive(recurring.isActive)
      } else {
        setType("expense")
        setAmount("")
        setDescription("")
        setCategoryId(categories[0]?.id || "")
        setFrequency("monthly")
        setNextOccurrence(new Date().toISOString().split("T")[0])
        setIsActive(true)
      }
      setError("")
    }
  }, [isOpen, recurring, categories])

  if (!isOpen) return null

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    setIsSubmitting(true)
    setError("")

    const payload = {
      type,
      amount: parseFloat(amount),
      description,
      categoryId,
      frequency,
      nextOccurrence,
      isActive,
    }

    try {
      let res
      if (isEdit) {
        res = await updateRecurringAction(recurring.id, payload)
      } else {
        res = await createRecurringAction(payload)
      }

      if (res.success) {
        onClose()
      } else {
        setError(res.error || "An error occurred")
      }
    } catch (err: any) {
      setError(err.message || "Failed to save template")
    } finally {
      setIsSubmitting(false)
    }
  }

  const handleDelete = async () => {
    if (!recurring) return
    const confirmed = await confirm({
      title: "Delete Recurring Template",
      description: "Are you sure you want to delete this recurring transaction template?",
      confirmLabel: "Delete Template",
      cancelLabel: "Cancel",
      danger: true,
    })
    if (!confirmed) return

    setIsSubmitting(true)
    try {
      const res = await deleteRecurringAction(recurring.id)
      if (res.success) {
        onClose()
      } else {
        setError(res.error || "Failed to delete")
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
              {isEdit ? "Modify Recurring Schedule" : "New Recurring Schedule"}
            </h3>
            <button
              onClick={onClose}
              className="p-1 rounded-md text-muted-foreground hover:bg-muted hover:text-foreground transition-colors"
            >
              <X className="w-4.5 h-4.5" />
            </button>
          </div>

          {/* Form */}
          <form onSubmit={handleSubmit} className="p-6 space-y-4">
            {error && (
              <div className="p-3 bg-rose-500/10 border border-rose-500/20 rounded-xl text-rose-600 dark:text-rose-400 text-xs font-medium">
                {error}
              </div>
            )}

            {/* Type selector */}
            <div className="grid grid-cols-2 gap-2 bg-muted p-1 rounded-lg select-none">
              <button
                type="button"
                onClick={() => setType("expense")}
                className={cn(
                  "py-1.5 text-xs font-semibold rounded-md transition-all",
                  type === "expense"
                    ? "bg-card text-foreground shadow-sm"
                    : "text-muted-foreground hover:text-foreground"
                )}
              >
                Expense
              </button>
              <button
                type="button"
                onClick={() => setType("income")}
                className={cn(
                  "py-1.5 text-xs font-semibold rounded-md transition-all",
                  type === "income"
                    ? "bg-card text-foreground shadow-sm"
                    : "text-muted-foreground hover:text-foreground"
                )}
              >
                Income
              </button>
            </div>

            {/* Description & Amount */}
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
              <div className="sm:col-span-2 space-y-1.5">
                <label className="text-[10px] font-semibold uppercase tracking-wider text-muted-foreground">
                  Description / Payee
                </label>
                <input
                  type="text"
                  required
                  placeholder="e.g. Netflix Premium"
                  value={description}
                  onChange={(e) => setDescription(e.target.value)}
                  className="w-full text-xs px-3.5 py-2.5 bg-muted/40 border border-border rounded-xl focus:outline-none focus:ring-1 focus:ring-ring focus:bg-background transition-all"
                />
              </div>

              <div className="space-y-1.5">
                <label className="text-[10px] font-semibold uppercase tracking-wider text-muted-foreground">
                  Amount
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
                    placeholder="0.00"
                    value={amount}
                    onChange={(e) => setAmount(e.target.value)}
                    className="w-full text-xs pl-8 pr-3.5 py-2.5 bg-muted/40 border border-border rounded-xl focus:outline-none focus:ring-1 focus:ring-ring focus:bg-background transition-all font-semibold"
                  />
                </div>
              </div>
            </div>

            {/* Category & Frequency */}
            <div className="grid grid-cols-2 gap-4">
              <div className="space-y-1.5">
                <label className="text-[10px] font-semibold uppercase tracking-wider text-muted-foreground">
                  Category
                </label>
                <select
                  value={categoryId}
                  onChange={(e) => setCategoryId(e.target.value)}
                  className="w-full text-xs px-3.5 py-2.5 bg-muted/40 border border-border rounded-xl focus:outline-none focus:ring-1 focus:ring-ring focus:bg-background transition-all cursor-pointer capitalize font-semibold"
                >
                  {categories.map((cat) => (
                    <option key={cat.id} value={cat.id}>
                      {cat.name}
                    </option>
                  ))}
                </select>
              </div>

              <div className="space-y-1.5">
                <label className="text-[10px] font-semibold uppercase tracking-wider text-muted-foreground">
                  Frequency
                </label>
                <select
                  value={frequency}
                  onChange={(e) => setFrequency(e.target.value as any)}
                  className="w-full text-xs px-3.5 py-2.5 bg-muted/40 border border-border rounded-xl focus:outline-none focus:ring-1 focus:ring-ring focus:bg-background transition-all cursor-pointer font-semibold capitalize"
                >
                  <option value="weekly">Weekly</option>
                  <option value="monthly">Monthly</option>
                  <option value="quarterly">Quarterly</option>
                  <option value="yearly">Yearly</option>
                </select>
              </div>
            </div>

            {/* Next Occurrence Date */}
            <div className="space-y-1.5">
              <label className="text-[10px] font-semibold uppercase tracking-wider text-muted-foreground">
                Next Occurrence Date
              </label>
              <div className="relative">
                <Calendar className="w-4 h-4 text-muted-foreground/60 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
                <input
                  type="date"
                  required
                  value={nextOccurrence}
                  onChange={(e) => setNextOccurrence(e.target.value)}
                  className="w-full text-xs pl-9 pr-3.5 py-2.5 bg-muted/40 border border-border rounded-xl focus:outline-none focus:ring-1 focus:ring-ring focus:bg-background transition-all font-semibold cursor-pointer"
                />
              </div>
            </div>

            {/* Active Status Checkbox */}
            <div className="flex items-center gap-2 py-2 select-none">
              <input
                type="checkbox"
                id="isActive"
                checked={isActive}
                onChange={(e) => setIsActive(e.target.checked)}
                className="w-4 h-4 rounded bg-muted/40 border border-border focus:ring-0 focus:outline-none cursor-pointer"
              />
              <label htmlFor="isActive" className="text-xs font-semibold text-foreground cursor-pointer">
                Schedule Active (auto-generate transaction when due)
              </label>
            </div>

            {/* Safe Guard Label */}
            <div className="p-2.5 bg-muted/40 border border-border/80 rounded-xl flex items-start gap-1.5 text-[9px] text-muted-foreground leading-normal">
              <ShieldCheck className="w-4 h-4 text-emerald-500 shrink-0 mt-0.5" />
              <span>
                Double-execution protection is active. Transactions are generated inside secure atomic blocks, preventing duplicates on identical dates.
              </span>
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
                    title="Remove Schedule Template"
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
                  {isSubmitting ? "Saving..." : isEdit ? "Save Changes" : "Setup Schedule"}
                </button>
              </div>
            </div>
          </form>
        </motion.div>
      </div>
    </AnimatePresence>
  )
}
