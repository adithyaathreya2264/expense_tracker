"use client"

import React, { useState, useTransition } from "react"
import PageWrapper from "@/components/layout/page-wrapper"
import {
  CreditCard,
  Plus,
  RefreshCw,
  Clock,
  ArrowUpRight,
  ArrowDownRight,
  Settings,
} from "lucide-react"
import { Category } from "@prisma/client"
import MoneyDisplay from "../ui/money-display"
import RecurringModal from "./recurring-modal"
import CategoryManager from "./category-manager"
import { toggleRecurringActiveAction, triggerRecurringGenerationAction } from "@/lib/actions/recurrings"
import { updatePreferencesAction } from "@/lib/actions/preferences"
import { usePreferences } from "@/components/preferences-provider"
import { useTheme } from "next-themes"
import { cn } from "@/lib/utils"

interface SettingsClientProps {
  recurrings: any[]
  categories: Category[]
  userPreference: any
  user: any
}

export default function SettingsClient({
  recurrings,
  categories,
  userPreference,
  user,
}: SettingsClientProps) {
  const { setTheme } = useTheme()
  const { updatePreferences } = usePreferences()

  const [modalOpen, setModalOpen] = useState(false)
  const [selectedRecurring, setSelectedRecurring] = useState<any | null>(null)
  const [isPending, startTransition] = useTransition()
  const [statusText, setStatusText] = useState<{ type: "success" | "error"; text: string } | null>(null)

  // Profile preferences state
  const [name, setName] = useState(user?.name || "")
  const [email, setEmail] = useState(user?.email || "")
  const [currency, setCurrency] = useState(userPreference?.currency || "USD")
  const [locale, setLocale] = useState(userPreference?.locale || "en-US")
  const [selectedTheme, setSelectedTheme] = useState(userPreference?.theme || "system")
  const [defaultType, setDefaultType] = useState(userPreference?.defaultType || "expense")
  const [isSavingPrefs, setIsSavingPrefs] = useState(false)

  const handleEdit = (rec: any) => {
    setSelectedRecurring(rec)
    setModalOpen(true)
  }

  const handleAdd = () => {
    setSelectedRecurring(null)
    setModalOpen(true)
  }

  const handleToggleActive = async (id: string, currentStatus: boolean, e: React.MouseEvent) => {
    e.stopPropagation()
    setStatusText(null)
    try {
      const res = await toggleRecurringActiveAction(id, !currentStatus)
      if (res.success) {
        setStatusText({
          type: "success",
          text: `Template status updated successfully.`,
        })
      } else {
        setStatusText({ type: "error", text: res.error || "Failed to update status" })
      }
    } catch (err: any) {
      setStatusText({ type: "error", text: err.message || "An error occurred" })
    }
  }

  const handleProcessRecurrings = async () => {
    setStatusText(null)
    startTransition(async () => {
      try {
        const res = await triggerRecurringGenerationAction()
        if (res.success) {
          setStatusText({
            type: "success",
            text: `Sync complete. Generated ${res.generatedCount} transaction(s) into the ledger.`,
          })
        } else {
          setStatusText({ type: "error", text: res.error || "Failed to process templates" })
        }
      } catch (err: any) {
        setStatusText({ type: "error", text: err.message || "An error occurred" })
      }
    })
  }

  const handleSavePreferences = async (e: React.FormEvent) => {
    e.preventDefault()
    setIsSavingPrefs(true)
    setStatusText(null)

    try {
      const res = await updatePreferencesAction({
        name,
        email,
        currency,
        locale,
        theme: selectedTheme,
        defaultType,
      })

      if (res.success) {
        updatePreferences({
          currency,
          locale,
          theme: selectedTheme,
          defaultType,
        })
        setTheme(selectedTheme)
        setStatusText({
          type: "success",
          text: "Preferences saved and synced successfully.",
        })
      } else {
        setStatusText({
          type: "error",
          text: res.error || "Failed to save preferences.",
        })
      }
    } catch (err: any) {
      setStatusText({
        type: "error",
        text: err.message || "An error occurred while saving.",
      })
    } finally {
      setIsSavingPrefs(false)
    }
  }

  return (
    <PageWrapper className="space-y-6">
      {/* Header Actions */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h2 className="text-xl font-bold tracking-tight">System Settings</h2>
          <p className="text-xs text-muted-foreground">
            Configure system parameters, currencies, theme options, and manage recurring transactions.
          </p>
        </div>
      </div>

      {/* Settings Grid */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Core preferences (1 col) */}
        <div className="space-y-6 lg:col-span-1">
          {/* Preferences Profile Card */}
          <form onSubmit={handleSavePreferences} className="p-6 bg-card border border-border rounded-xl shadow-sm space-y-4">
            <h3 className="text-sm font-semibold tracking-tight flex items-center gap-2">
              <Settings className="w-4 h-4 text-primary" />
              General Preferences
            </h3>

            <div className="space-y-3.5 text-xs">
              {/* Profile Name */}
              <div className="space-y-1">
                <label className="text-[10px] text-muted-foreground uppercase font-semibold">
                  Full Name
                </label>
                <input
                  type="text"
                  required
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  className="w-full px-3 py-2 bg-muted/40 border border-border rounded-lg focus:outline-none focus:ring-1 focus:ring-ring focus:bg-background transition-all font-semibold"
                />
              </div>

              {/* Profile Email */}
              <div className="space-y-1">
                <label className="text-[10px] text-muted-foreground uppercase font-semibold">
                  Email Address
                </label>
                <input
                  type="email"
                  required
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  className="w-full px-3 py-2 bg-muted/40 border border-border rounded-lg focus:outline-none focus:ring-1 focus:ring-ring focus:bg-background transition-all font-semibold"
                />
              </div>

              {/* Currency */}
              <div className="space-y-1">
                <label className="text-[10px] text-muted-foreground uppercase font-semibold">
                  Default Currency
                </label>
                <select
                  value={currency}
                  onChange={(e) => setCurrency(e.target.value)}
                  className="w-full px-3 py-2 bg-muted/40 border border-border rounded-lg focus:outline-none focus:ring-1 focus:ring-ring focus:bg-background transition-all cursor-pointer font-medium"
                >
                  <option value="USD">USD ($) - US Dollar</option>
                  <option value="EUR">EUR (€) - Euro</option>
                  <option value="GBP">GBP (£) - British Pound</option>
                  <option value="JPY">JPY (¥) - Japanese Yen</option>
                  <option value="INR">INR (₹) - Indian Rupee</option>
                </select>
              </div>

              {/* Locale */}
              <div className="space-y-1">
                <label className="text-[10px] text-muted-foreground uppercase font-semibold">
                  Regional Locale
                </label>
                <select
                  value={locale}
                  onChange={(e) => setLocale(e.target.value)}
                  className="w-full px-3 py-2 bg-muted/40 border border-border rounded-lg focus:outline-none focus:ring-1 focus:ring-ring focus:bg-background transition-all cursor-pointer font-medium"
                >
                  <option value="en-US">English (United States)</option>
                  <option value="en-GB">English (United Kingdom)</option>
                  <option value="ja-JP">Japanese (Japan)</option>
                  <option value="en-IN">English (India)</option>
                  <option value="fr-FR">French (France)</option>
                </select>
              </div>

              {/* Theme Selector */}
              <div className="space-y-1">
                <label className="text-[10px] text-muted-foreground uppercase font-semibold">
                  App Visual Theme
                </label>
                <select
                  value={selectedTheme}
                  onChange={(e) => setSelectedTheme(e.target.value)}
                  className="w-full px-3 py-2 bg-muted/40 border border-border rounded-lg focus:outline-none focus:ring-1 focus:ring-ring focus:bg-background transition-all cursor-pointer font-medium"
                >
                  <option value="light">Light Mode</option>
                  <option value="dark">Dark Mode</option>
                  <option value="system">System Preference</option>
                </select>
              </div>

              {/* Default Transaction Type */}
              <div className="space-y-1">
                <label className="text-[10px] text-muted-foreground uppercase font-semibold">
                  Default Transaction Type
                </label>
                <select
                  value={defaultType}
                  onChange={(e) => setDefaultType(e.target.value)}
                  className="w-full px-3 py-2 bg-muted/40 border border-border rounded-lg focus:outline-none focus:ring-1 focus:ring-ring focus:bg-background transition-all cursor-pointer font-medium"
                >
                  <option value="expense">Expense</option>
                  <option value="income">Income</option>
                </select>
              </div>

              {/* Submit Button */}
              <button
                type="submit"
                disabled={isSavingPrefs}
                className="w-full py-2.5 bg-primary text-primary-foreground hover:bg-primary/95 text-xs font-semibold rounded-lg shadow-sm transition-colors disabled:opacity-50 mt-2 select-none"
              >
                {isSavingPrefs ? "Saving..." : "Save Preferences"}
              </button>
            </div>
          </form>

          {/* Quick Info Box */}
          <div className="p-4 bg-muted/30 border border-border/80 rounded-xl flex items-start gap-2 text-xs leading-normal select-none">
            <Clock className="w-4 h-4 text-muted-foreground shrink-0 mt-0.5" />
            <div>
              <p className="font-semibold text-foreground">Schedules Catch-up</p>
              <p className="text-[11px] text-muted-foreground mt-0.5">
                Every time you visit Settings, active recurring occurrences are checked and auto-generated behind the scenes, ensuring the balances are always up to date.
              </p>
            </div>
          </div>
        </div>

        {/* Recurring Schedules list (2 cols) */}
        <div className="p-6 bg-card border border-border rounded-xl shadow-sm space-y-4 lg:col-span-2 relative overflow-hidden">
          {isPending && (
            <div className="absolute inset-0 bg-background/50 flex items-center justify-center z-10 backdrop-blur-[1px]">
              <RefreshCw className="w-6 h-6 animate-spin text-primary" />
            </div>
          )}

          <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3 select-none">
            <div>
              <h3 className="text-sm font-semibold tracking-tight flex items-center gap-2">
                <CreditCard className="w-4 h-4 text-primary" />
                Recurring Schedules
              </h3>
              <p className="text-[10px] md:text-xs text-muted-foreground mt-0.5">
                Variables/fixed salary, EMIs, or subscriptions.
              </p>
            </div>

            <div className="flex items-center gap-2">
              <button
                onClick={handleProcessRecurrings}
                className="px-3.5 py-1.5 bg-secondary hover:bg-muted border border-border text-xs font-semibold rounded-lg flex items-center gap-1.5 transition-colors"
                title="Process due schedules now"
              >
                <RefreshCw className="w-3.5 h-3.5" />
                Sync Schedules
              </button>
              <button
                onClick={handleAdd}
                className="px-3.5 py-1.5 bg-primary text-primary-foreground hover:bg-primary/95 text-xs font-semibold rounded-lg flex items-center gap-1.5 shadow-sm transition-colors"
              >
                <Plus className="w-3.5 h-3.5" />
                New Schedule
              </button>
            </div>
          </div>

          {/* Action notification */}
          {statusText && (
            <div
              className={cn(
                "p-3 rounded-lg border text-xs font-medium flex items-center justify-between",
                statusText.type === "success"
                  ? "bg-emerald-500/10 border-emerald-500/20 text-emerald-600 dark:text-emerald-400"
                  : "bg-rose-500/10 border-rose-500/20 text-rose-600 dark:text-rose-400"
              )}
            >
              <span>{statusText.text}</span>
              <button
                onClick={() => setStatusText(null)}
                className="text-[10px] underline font-bold"
              >
                Dismiss
              </button>
            </div>
          )}

          {/* Table list */}
          <div className="overflow-x-auto w-full">
            <table className="w-full text-left border-collapse text-xs select-none">
              <thead>
                <tr className="border-b border-border text-[10px] text-muted-foreground font-semibold uppercase tracking-wider">
                  <th className="py-2.5 px-3">Description</th>
                  <th className="py-2.5 px-3">Category</th>
                  <th className="py-2.5 px-3">Frequency</th>
                  <th className="py-2.5 px-3">Next occurrence</th>
                  <th className="py-2.5 px-3 text-right">Amount</th>
                  <th className="py-2.5 px-3 text-center">Status</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-border/60">
                {recurrings.length > 0 ? (
                  recurrings.map((rec) => (
                    <tr
                      key={rec.id}
                      onClick={() => handleEdit(rec)}
                      className="hover:bg-muted/10 transition-colors cursor-pointer"
                    >
                      <td className="py-3 px-3 font-semibold text-foreground">
                        <div className="flex items-center gap-2">
                          <div
                            className={cn(
                              "w-6 h-6 rounded-md flex items-center justify-center border",
                              rec.type === "income"
                                ? "bg-emerald-500/10 border-emerald-500/20 text-emerald-600 dark:text-emerald-500"
                                : "bg-muted border-border text-muted-foreground"
                            )}
                          >
                            {rec.type === "income" ? (
                              <ArrowUpRight className="w-3.5 h-3.5" />
                            ) : (
                              <ArrowDownRight className="w-3.5 h-3.5" />
                            )}
                          </div>
                          {rec.description}
                        </div>
                      </td>
                      <td className="py-3 px-3 capitalize">{rec.category.name}</td>
                      <td className="py-3 px-3 capitalize font-medium">{rec.frequency}</td>
                      <td className="py-3 px-3 text-muted-foreground">
                        {new Date(rec.nextOccurrence).toLocaleDateString(undefined, {
                          month: "short",
                          day: "numeric",
                          year: "numeric",
                        })}
                      </td>
                      <td
                        className={cn(
                          "py-3 px-3 text-right font-bold text-foreground",
                          rec.type === "income" ? "text-emerald-600" : "text-foreground"
                        )}
                      >
                        {rec.type === "income" ? "+" : "-"}
                        <MoneyDisplay amount={rec.amount} />
                      </td>
                      <td className="py-3 px-3 text-center">
                        <button
                          type="button"
                          onClick={(e) => handleToggleActive(rec.id, rec.isActive, e)}
                          className={cn(
                            "px-2 py-0.5 rounded text-[10px] font-semibold border select-none transition-colors",
                            rec.isActive
                              ? "text-emerald-600 bg-emerald-500/10 border-emerald-500/20 hover:bg-emerald-500/20"
                              : "text-muted-foreground bg-muted border-border hover:bg-muted/80"
                          )}
                          title={rec.isActive ? "Deactivate Schedule" : "Activate Schedule"}
                        >
                          {rec.isActive ? "Active" : "Inactive"}
                        </button>
                      </td>
                    </tr>
                  ))
                ) : (
                  <tr>
                    <td colSpan={6} className="py-12 text-center text-muted-foreground">
                      No recurring schedules setup yet.
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>
        </div>
      </div>

      {/* Category Management */}
      <CategoryManager categories={categories} />

      {/* Recurring Modal setup */}
      <RecurringModal
        isOpen={modalOpen}
        onClose={() => {
          setModalOpen(false)
          setSelectedRecurring(null)
        }}
        categories={categories}
        recurring={selectedRecurring}
      />
    </PageWrapper>
  )
}
