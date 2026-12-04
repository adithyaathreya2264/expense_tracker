"use client"

import React, { useState, useEffect } from "react"
import { AnimatePresence, motion, useReducedMotion } from "framer-motion"
import { X, Calendar, Tag, CreditCard, FileText, Trash2, Copy } from "lucide-react"
import { Category } from "@prisma/client"
import { cn, getCurrencySymbol } from "@/lib/utils"
import {
  createTransactionAction,
  updateTransactionAction,
  deleteTransactionAction,
  duplicateTransactionAction,
} from "@/lib/actions/transactions"
import {
  overlayVariants,
} from "@/lib/motion"
import { useToast } from "@/components/ui/toast"
import { useConfirm } from "@/components/ui/confirm-dialog"
import { usePreferences } from "@/components/preferences-provider"

interface TransactionModalProps {
  isOpen: boolean
  onClose: () => void
  categories: Category[]
  transaction?: any // if passed, we are in EDIT mode
}

export default function TransactionModal({
  isOpen,
  onClose,
  categories,
  transaction,
}: TransactionModalProps) {
  const shouldReduceMotion = useReducedMotion()
  const { success, error: toastError } = useToast()
  const { confirm } = useConfirm()
  const { preferences } = usePreferences()
  const currencySymbol = getCurrencySymbol(preferences.currency, preferences.locale)
  const isEdit = !!transaction

  const [type, setType] = useState<"income" | "expense">("expense")
  const [description, setDescription] = useState("")
  const [amount, setAmount] = useState("")
  const [categoryId, setCategoryId] = useState("")
  const [merchant, setMerchant] = useState("")
  const [date, setDate] = useState("")
  const [paymentMethod, setPaymentMethod] = useState("Credit Card")
  const [notes, setNotes] = useState("")
  const [tags, setTags] = useState("")
  const [isSubmitting, setIsSubmitting] = useState(false)
  const [error, setError] = useState("")

  // Populate data when editing
  useEffect(() => {
    if (isOpen) {
      if (transaction) {
        setType(transaction.type)
        setDescription(transaction.description)
        setAmount((transaction.amount / 100).toString())
        setCategoryId(transaction.categoryId)
        setMerchant(transaction.merchant || "")
        const d = new Date(transaction.date)
        const dateStr = d.toISOString().split("T")[0]
        setDate(dateStr)
        setPaymentMethod(transaction.paymentMethod)
        setNotes(transaction.notes || "")
        setTags(transaction.tags?.map((t: any) => t.name).join(", ") || "")
      } else {
        setType((preferences.defaultType as "income" | "expense") || "expense")
        setDescription("")
        setAmount("")
        setCategoryId(categories[0]?.id || "")
        setMerchant("")
        setDate(new Date().toISOString().split("T")[0])
        setPaymentMethod("Credit Card")
        setNotes("")
        setTags("")
      }
      setError("")
    }
  }, [isOpen, transaction, categories, preferences.defaultType])

  // Keyboard: Esc to close
  useEffect(() => {
    if (!isOpen) return
    const handleKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose()
    }
    window.addEventListener("keydown", handleKey)
    return () => window.removeEventListener("keydown", handleKey)
  }, [isOpen, onClose])

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    setIsSubmitting(true)
    setError("")

    const tagNames = tags
      .split(",")
      .map((t) => t.trim().toLowerCase())
      .filter(Boolean)

    const payload = {
      type,
      description,
      amount: parseFloat(amount),
      categoryId,
      merchant,
      date,
      paymentMethod,
      notes,
      tagNames,
    }

    try {
      let res
      if (isEdit) {
        res = await updateTransactionAction(transaction.id, payload)
      } else {
        res = await createTransactionAction(payload)
      }

      if (res.success) {
        success(
          isEdit ? "Transaction updated" : "Transaction created",
          isEdit ? "Your changes have been saved." : `${description} has been added.`
        )
        onClose()
      } else {
        setError(res.error || "An error occurred")
      }
    } catch (err: any) {
      setError(err.message || "Failed to submit form")
    } finally {
      setIsSubmitting(false)
    }
  }

  const handleDelete = async () => {
    if (!transaction) return
    const confirmed = await confirm({
      title: "Delete transaction?",
      description: "This action cannot be undone. The transaction will be permanently removed.",
      confirmLabel: "Delete",
      danger: true,
    })
    if (!confirmed) return

    setIsSubmitting(true)
    try {
      const res = await deleteTransactionAction(transaction.id)
      if (res.success) {
        success("Transaction deleted", "The transaction has been removed.")
        onClose()
      } else {
        toastError("Delete failed", res.error || "Could not delete the transaction.")
        setError(res.error || "Failed to delete")
      }
    } catch (err: any) {
      toastError("Delete failed", err.message)
    } finally {
      setIsSubmitting(false)
    }
  }

  const handleDuplicate = async () => {
    if (!transaction) return
    setIsSubmitting(true)
    try {
      const res = await duplicateTransactionAction(transaction.id)
      if (res.success) {
        success("Transaction duplicated", "A copy has been created.")
        onClose()
      } else {
        toastError("Duplicate failed", res.error)
        setError(res.error || "Failed to duplicate")
      }
    } catch (err: any) {
      toastError("Duplicate failed", err.message)
    } finally {
      setIsSubmitting(false)
    }
  }

  // Pick variant based on viewport — default to mobile variant on small screens
  // We always render both so AnimatePresence can track them; CSS hides the unused one
  return (
    <AnimatePresence>
      {isOpen && (
        <div className="fixed inset-0 z-50 flex items-end md:items-center justify-center">
          {/* Backdrop overlay */}
          <motion.div
            key="backdrop"
            variants={shouldReduceMotion ? undefined : overlayVariants}
            initial="hidden"
            animate="visible"
            exit="exit"
            onClick={onClose}
            className="fixed inset-0 bg-black/50 backdrop-blur-[2px]"
          />

          {/* Modal content container */}
          <motion.div
            key="content"
            variants={
              shouldReduceMotion
                ? undefined
                : {
                    hidden: { opacity: 0, y: "100%", scale: 1 },
                    visible: {
                      opacity: 1,
                      y: 0,
                      scale: 1,
                      transition: { type: "spring", stiffness: 300, damping: 28 },
                    },
                    exit: {
                      opacity: 0,
                      y: "100%",
                      transition: { duration: 0.2, ease: "easeIn" },
                    },
                  }
            }
            initial="hidden"
            animate="visible"
            exit="exit"
            className={cn(
              "relative bg-card w-full md:max-w-lg border border-border shadow-2xl",
              "rounded-t-2xl md:rounded-2xl max-h-[92vh] md:max-h-[88vh]",
              "flex flex-col overflow-hidden z-10"
            )}
          >
            {/* Mobile drag handle */}
            <div className="w-10 h-1 bg-muted-foreground/20 rounded-full mx-auto my-3 md:hidden flex-shrink-0" />

            {/* Header */}
            <div className="flex items-center justify-between px-6 py-4 border-b border-border select-none flex-shrink-0">
              <h3 className="font-bold text-sm tracking-tight">
                {isEdit ? "Edit Transaction" : "New Transaction"}
              </h3>
              <button
                onClick={onClose}
                className="p-1.5 rounded-lg text-muted-foreground hover:bg-muted hover:text-foreground transition-colors"
                aria-label="Close"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            {/* Scrollable Form */}
            <form onSubmit={handleSubmit} className="flex-1 overflow-y-auto p-6 space-y-4">
              {error && (
                <motion.div
                  initial={{ opacity: 0, y: -4 }}
                  animate={{ opacity: 1, y: 0 }}
                  className="p-3 bg-rose-500/10 border border-rose-500/20 rounded-xl text-rose-600 dark:text-rose-400 text-xs font-medium"
                >
                  {error}
                </motion.div>
              )}

              {/* Type selector */}
              <div className="grid grid-cols-2 gap-1.5 bg-muted p-1 rounded-xl select-none">
                <button
                  type="button"
                  onClick={() => setType("expense")}
                  className={cn(
                    "py-2 text-xs font-semibold rounded-lg transition-all duration-150",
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
                    "py-2 text-xs font-semibold rounded-lg transition-all duration-150",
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
                    placeholder="e.g. Whole Foods"
                    value={description}
                    onChange={(e) => setDescription(e.target.value)}
                    className="w-full text-xs px-3.5 py-2.5 bg-muted/40 border border-border rounded-xl focus:outline-none focus:ring-1 focus:ring-ring focus:bg-background transition-all"
                  />
                </div>

                <div className="space-y-1.5">
                  <label className="text-[10px] font-semibold uppercase tracking-wider text-muted-foreground">
                    Amount ({preferences.currency})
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

              {/* Category & Date */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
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
                    Date
                  </label>
                  <div className="relative">
                    <Calendar className="w-4 h-4 text-muted-foreground/60 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
                    <input
                      type="date"
                      required
                      value={date}
                      onChange={(e) => setDate(e.target.value)}
                      className="w-full text-xs pl-9 pr-3.5 py-2.5 bg-muted/40 border border-border rounded-xl focus:outline-none focus:ring-1 focus:ring-ring focus:bg-background transition-all font-semibold cursor-pointer"
                    />
                  </div>
                </div>
              </div>

              {/* Merchant & Payment Method */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div className="space-y-1.5">
                  <label className="text-[10px] font-semibold uppercase tracking-wider text-muted-foreground">
                    Merchant (Optional)
                  </label>
                  <input
                    type="text"
                    placeholder="e.g. Whole Foods Inc."
                    value={merchant}
                    onChange={(e) => setMerchant(e.target.value)}
                    className="w-full text-xs px-3.5 py-2.5 bg-muted/40 border border-border rounded-xl focus:outline-none focus:ring-1 focus:ring-ring focus:bg-background transition-all"
                  />
                </div>

                <div className="space-y-1.5">
                  <label className="text-[10px] font-semibold uppercase tracking-wider text-muted-foreground">
                    Payment Method
                  </label>
                  <div className="relative">
                    <CreditCard className="w-4 h-4 text-muted-foreground/60 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
                    <select
                      value={paymentMethod}
                      onChange={(e) => setPaymentMethod(e.target.value)}
                      className="w-full text-xs pl-9 pr-3.5 py-2.5 bg-muted/40 border border-border rounded-xl focus:outline-none focus:ring-1 focus:ring-ring focus:bg-background transition-all cursor-pointer font-semibold"
                    >
                      <option value="Credit Card">Credit Card</option>
                      <option value="Debit Card">Debit Card</option>
                      <option value="Cash">Cash</option>
                      <option value="Direct Deposit">Direct Deposit</option>
                      <option value="ACH Transfer">ACH Transfer</option>
                      <option value="UPI">UPI</option>
                      <option value="Net Banking">Net Banking</option>
                    </select>
                  </div>
                </div>
              </div>

              {/* Tags */}
              <div className="space-y-1.5">
                <label className="text-[10px] font-semibold uppercase tracking-wider text-muted-foreground flex items-center gap-1">
                  <Tag className="w-3.5 h-3.5 text-muted-foreground/80" />
                  Tags (comma separated)
                </label>
                <input
                  type="text"
                  placeholder="e.g. groceries, monthly, essential"
                  value={tags}
                  onChange={(e) => setTags(e.target.value)}
                  className="w-full text-xs px-3.5 py-2.5 bg-muted/40 border border-border rounded-xl focus:outline-none focus:ring-1 focus:ring-ring focus:bg-background transition-all"
                />
              </div>

              {/* Notes */}
              <div className="space-y-1.5">
                <label className="text-[10px] font-semibold uppercase tracking-wider text-muted-foreground flex items-center gap-1">
                  <FileText className="w-3.5 h-3.5 text-muted-foreground/80" />
                  Notes
                </label>
                <textarea
                  rows={2}
                  placeholder="Add private memos or split details..."
                  value={notes}
                  onChange={(e) => setNotes(e.target.value)}
                  className="w-full text-xs px-3.5 py-2.5 bg-muted/40 border border-border rounded-xl focus:outline-none focus:ring-1 focus:ring-ring focus:bg-background transition-all resize-none"
                />
              </div>
            </form>

            {/* Action Footer */}
            <div className="px-6 py-4 bg-muted/30 border-t border-border flex flex-wrap gap-2 items-center justify-between flex-shrink-0 select-none">
              {/* Edit Mode actions */}
              <div className="flex gap-2">
                {isEdit && (
                  <>
                    <button
                      type="button"
                      disabled={isSubmitting}
                      onClick={handleDelete}
                      className="p-2 text-rose-600 hover:bg-rose-500/10 rounded-lg transition-all active:scale-95 border border-transparent hover:border-rose-500/10 disabled:opacity-50"
                      title="Delete Transaction"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                    <button
                      type="button"
                      disabled={isSubmitting}
                      onClick={handleDuplicate}
                      className="p-2 text-muted-foreground hover:bg-muted hover:text-foreground rounded-lg transition-all active:scale-95 border border-transparent hover:border-border disabled:opacity-50"
                      title="Duplicate Transaction"
                    >
                      <Copy className="w-4 h-4" />
                    </button>
                  </>
                )}
              </div>

              {/* Core Actions */}
              <div className="flex gap-2">
                <button
                  type="button"
                  onClick={onClose}
                  disabled={isSubmitting}
                  className="px-4 py-2 text-xs font-semibold hover:bg-muted rounded-lg border border-border/80 transition-all active:scale-95 disabled:opacity-50"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  onClick={handleSubmit}
                  disabled={isSubmitting}
                  className="px-4 py-2 text-xs font-bold bg-primary text-primary-foreground hover:bg-primary/90 rounded-lg shadow-sm transition-all active:scale-95 disabled:opacity-60"
                >
                  {isSubmitting ? (
                    <span className="flex items-center gap-1.5">
                      <span className="w-3 h-3 border-2 border-primary-foreground/30 border-t-primary-foreground rounded-full animate-spin" />
                      Saving...
                    </span>
                  ) : isEdit ? (
                    "Save Changes"
                  ) : (
                    "Create Transaction"
                  )}
                </button>
              </div>
            </div>
          </motion.div>
        </div>
      )}
    </AnimatePresence>
  )
}
