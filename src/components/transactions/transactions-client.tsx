"use client"

import React, { useState, useTransition } from "react"
import { useRouter, useSearchParams } from "next/navigation"
import PageWrapper from "@/components/layout/page-wrapper"
import {
  Search,
  SlidersHorizontal,
  ArrowUpDown,
  Plus,
  ArrowUpRight,
  ArrowDownRight,
  ChevronLeft,
  ChevronRight,
  Trash2,
  Copy,
  Edit2,
  Download,
  UploadCloud,
} from "lucide-react"
import { exportToCSV, exportToJSON } from "@/lib/export-utils"
import { exportAllTransactionsAction } from "@/lib/actions/transactions"
import { Category } from "@prisma/client"
import MoneyDisplay from "../ui/money-display"
import TransactionModal from "./transaction-modal"
import CSVImportModal from "./csv-import-modal"
import { deleteTransactionAction, duplicateTransactionAction } from "@/lib/actions/transactions"
import { cn } from "@/lib/utils"
import { useLayout } from "@/components/layout/layout-context"
import { useToast } from "@/components/ui/toast"
import { useConfirm } from "@/components/ui/confirm-dialog"

interface TransactionsClientProps {
  transactions: any[]
  categories: Category[]
  totalPages: number
  totalCount: number
}

export default function TransactionsClient({
  transactions,
  categories,
  totalPages,
  totalCount,
}: TransactionsClientProps) {
  const router = useRouter()
  const searchParams = useSearchParams()
  const [isPending, startTransition] = useTransition()
  const { newTransactionOpen, setNewTransactionOpen } = useLayout()
  const { success, error: toastError } = useToast()
  const { confirm } = useConfirm()

  // Local edit modal state — for EDIT mode (new transaction uses layout context)
  const [selectedTx, setSelectedTx] = useState<any | null>(null)
  const [editModalOpen, setEditModalOpen] = useState(false)
  const [exportOpen, setExportOpen] = useState(false)
  const [importOpen, setImportOpen] = useState(false)

  // Local state mirroring query parameters for input controls
  const [search, setSearch] = useState(searchParams.get("q") || "")
  const [type, setType] = useState(searchParams.get("type") || "all")
  const [category, setCategory] = useState(searchParams.get("category") || "all")
  const [method, setMethod] = useState(searchParams.get("method") || "all")
  const [amountMin, setAmountMin] = useState(searchParams.get("amountMin") || "")
  const [amountMax, setAmountMax] = useState(searchParams.get("amountMax") || "")
  const [dateMin, setDateMin] = useState(searchParams.get("dateMin") || "")
  const [dateMax, setDateMax] = useState(searchParams.get("dateMax") || "")
  const [showAdvanceFilters, setShowAdvanceFilters] = useState(false)

  const activePage = Number(searchParams.get("page")) || 1
  const sortBy = searchParams.get("sortBy") || "date"
  const sortOrder = searchParams.get("sortOrder") || "desc"

  const applyFilters = () => {
    startTransition(() => {
      const params = new URLSearchParams()
      if (search) params.set("q", search)
      if (type !== "all") params.set("type", type)
      if (category !== "all") params.set("category", category)
      if (method !== "all") params.set("method", method)
      if (amountMin) params.set("amountMin", amountMin)
      if (amountMax) params.set("amountMax", amountMax)
      if (dateMin) params.set("dateMin", dateMin)
      if (dateMax) params.set("dateMax", dateMax)

      params.set("sortBy", sortBy)
      params.set("sortOrder", sortOrder)
      params.set("page", "1") // reset to page 1

      router.push(`/transactions?${params.toString()}`)
    })
  }

  const resetFilters = () => {
    setSearch("")
    setType("all")
    setCategory("all")
    setMethod("all")
    setAmountMin("")
    setAmountMax("")
    setDateMin("")
    setDateMax("")

    startTransition(() => {
      router.push("/transactions")
    })
  }

  const toggleSort = (field: string) => {
    startTransition(() => {
      const params = new URLSearchParams(searchParams.toString())
      const currentSort = params.get("sortBy") || "date"
      const currentOrder = params.get("sortOrder") || "desc"

      if (currentSort === field) {
        params.set("sortOrder", currentOrder === "asc" ? "desc" : "asc")
      } else {
        params.set("sortBy", field)
        params.set("sortOrder", "desc")
      }
      params.set("page", "1")

      router.push(`/transactions?${params.toString()}`)
    })
  }

  const changePage = (newPage: number) => {
    if (newPage < 1 || newPage > totalPages) return
    startTransition(() => {
      const params = new URLSearchParams(searchParams.toString())
      params.set("page", newPage.toString())
      router.push(`/transactions?${params.toString()}`)
    })
  }

  const handleEdit = (tx: any) => {
    setSelectedTx(tx)
    setEditModalOpen(true)
  }

  const handleAdd = () => {
    setSelectedTx(null)
    setNewTransactionOpen(true)
  }

  const handleDuplicate = async (id: string, e: React.MouseEvent) => {
    e.stopPropagation()
    try {
      const res = await duplicateTransactionAction(id)
      if (res.success) {
        success("Transaction duplicated", "A copy has been created.")
      } else {
        toastError("Duplicate failed", res.error)
      }
    } catch (err: any) {
      toastError("Duplicate failed", err.message)
    }
  }

  const handleDelete = async (id: string, e: React.MouseEvent) => {
    e.stopPropagation()
    const confirmed = await confirm({
      title: "Delete transaction?",
      description: "This action cannot be undone.",
      confirmLabel: "Delete",
      danger: true,
    })
    if (!confirmed) return
    try {
      const res = await deleteTransactionAction(id)
      if (res.success) {
        success("Transaction deleted", "The transaction has been removed.")
      } else {
        toastError("Delete failed", res.error)
      }
    } catch (err: any) {
      toastError("Delete failed", err.message)
    }
  }

  const handleExportFilteredCSV = () => {
    exportToCSV(transactions)
    setExportOpen(false)
  }

  const handleExportFilteredJSON = () => {
    exportToJSON(transactions)
    setExportOpen(false)
  }

  const handleExportAllCSV = async () => {
    const res = await exportAllTransactionsAction()
    if (res.success && res.transactions) {
      exportToCSV(res.transactions)
    } else {
      toastError("Export failed", "Could not export all transactions.")
    }
    setExportOpen(false)
  }

  const handleExportAllJSON = async () => {
    const res = await exportAllTransactionsAction()
    if (res.success && res.transactions) {
      exportToJSON(res.transactions)
    } else {
      toastError("Export failed", "Could not export all transactions.")
    }
    setExportOpen(false)
  }

  return (
    <PageWrapper className="space-y-6">
      {/* Header Actions */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h2 className="text-xl font-bold tracking-tight">Transactions Ledger</h2>
          <p className="text-xs text-muted-foreground">
            Search, filter, and modify historical transactions database entries.
          </p>
        </div>
        <div className="flex items-center gap-2 self-start sm:self-auto relative">
          <div className="relative">
            <button
              onClick={() => setExportOpen(!exportOpen)}
              className="flex items-center gap-1.5 px-3.5 py-1.5 text-xs font-semibold bg-secondary text-foreground hover:bg-muted border border-border rounded-lg shadow-sm transition-colors select-none"
            >
              <Download className="w-4 h-4" />
              Export
            </button>
            {exportOpen && (
              <>
                <div className="fixed inset-0 z-10" onClick={() => setExportOpen(false)} />
                <div className="absolute right-0 mt-1.5 w-48 bg-card border border-border shadow-xl rounded-xl py-1.5 z-20 text-xs">
                  <button
                    onClick={handleExportFilteredCSV}
                    className="w-full text-left px-3.5 py-2 hover:bg-muted font-medium transition-colors"
                  >
                    Export Filtered View (CSV)
                  </button>
                  <button
                    onClick={handleExportFilteredJSON}
                    className="w-full text-left px-3.5 py-2 hover:bg-muted font-medium transition-colors"
                  >
                    Export Filtered View (JSON)
                  </button>
                  <div className="border-t border-border/50 my-1" />
                  <button
                    onClick={handleExportAllCSV}
                    className="w-full text-left px-3.5 py-2 hover:bg-muted font-medium transition-colors"
                  >
                    Export All Ledger (CSV)
                  </button>
                  <button
                    onClick={handleExportAllJSON}
                    className="w-full text-left px-3.5 py-2 hover:bg-muted font-medium transition-colors"
                  >
                    Export All Ledger (JSON)
                  </button>
                </div>
              </>
            )}
          </div>

          <button
            onClick={() => setImportOpen(true)}
            className="flex items-center gap-1.5 px-3.5 py-1.5 text-xs font-semibold bg-secondary text-foreground hover:bg-muted border border-border rounded-lg shadow-sm transition-colors select-none"
          >
            <UploadCloud className="w-4 h-4" />
            Import CSV
          </button>

          <button
            onClick={handleAdd}
            className="flex items-center gap-1.5 px-3.5 py-1.5 text-xs font-semibold bg-primary text-primary-foreground hover:bg-primary/95 rounded-lg shadow-sm transition-colors select-none"
          >
            <Plus className="w-4 h-4" />
            New Transaction
          </button>
        </div>
      </div>

      {/* Filter and Search Panel */}
      <div className="p-4 bg-card border border-border rounded-xl shadow-sm space-y-4">
        {/* Core Search & Filters Row */}
        <div className="flex flex-col md:flex-row gap-3 items-center justify-between">
          {/* Search Input */}
          <div className="relative w-full md:max-w-xs">
            <Search className="w-4 h-4 absolute left-3 top-1/2 -translate-y-1/2 text-muted-foreground/60" />
            <input
              type="search"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search description or merchant..."
              className="w-full text-xs pl-9 pr-4 py-2 bg-muted/30 border border-border rounded-lg placeholder-muted-foreground/60 focus:outline-none focus:ring-1 focus:ring-ring focus:bg-background transition-all"
              onKeyDown={(e) => e.key === "Enter" && applyFilters()}
            />
          </div>

          {/* Quick selectors */}
          <div className="flex flex-wrap items-center gap-2 w-full md:w-auto">
            {/* Type */}
            <select
              value={type}
              onChange={(e) => setType(e.target.value)}
              className="text-xs px-2.5 py-2 bg-muted/30 border border-border rounded-lg text-foreground focus:outline-none"
            >
              <option value="all">All Types</option>
              <option value="income">Income</option>
              <option value="expense">Expense</option>
            </select>

            {/* Category */}
            <select
              value={category}
              onChange={(e) => setCategory(e.target.value)}
              className="text-xs px-2.5 py-2 bg-muted/30 border border-border rounded-lg text-foreground focus:outline-none capitalize"
            >
              <option value="all">All Categories</option>
              {categories.map((cat) => (
                <option key={cat.id} value={cat.id}>
                  {cat.name}
                </option>
              ))}
            </select>

            {/* Filter triggers */}
            <button
              onClick={() => setShowAdvanceFilters(!showAdvanceFilters)}
              className={cn(
                "flex items-center gap-1.5 px-3 py-2 border rounded-lg text-xs font-semibold select-none",
                showAdvanceFilters ? "bg-muted border-border" : "border-border/80 hover:bg-muted/50"
              )}
            >
              <SlidersHorizontal className="w-3.5 h-3.5" />
              More Filters
            </button>

            {/* Action Triggers */}
            <button
              onClick={applyFilters}
              disabled={isPending}
              className="px-4 py-2 bg-primary text-primary-foreground text-xs font-semibold rounded-lg hover:bg-primary/95 shadow-sm disabled:opacity-50"
            >
              Apply
            </button>
            <button
              onClick={resetFilters}
              className="px-3 py-2 bg-secondary text-foreground text-xs font-semibold rounded-lg hover:bg-muted border border-border"
            >
              Reset
            </button>
          </div>
        </div>

        {/* Expandable Advanced Filters */}
        {showAdvanceFilters && (
          <div className="pt-3 border-t border-border/60 grid grid-cols-1 sm:grid-cols-2 md:grid-cols-4 gap-4 text-xs">
            {/* Payment Method */}
            <div className="space-y-1.5">
              <label className="text-[10px] font-semibold text-muted-foreground uppercase">
                Payment Method
              </label>
              <select
                value={method}
                onChange={(e) => setMethod(e.target.value)}
                className="w-full px-2.5 py-2 bg-muted/30 border border-border rounded-lg focus:outline-none"
              >
                <option value="all">All Methods</option>
                <option value="Credit Card">Credit Card</option>
                <option value="Debit Card">Debit Card</option>
                <option value="Cash">Cash</option>
                <option value="Direct Deposit">Direct Deposit</option>
                <option value="ACH Transfer">ACH Transfer</option>
              </select>
            </div>

            {/* Amount Range */}
            <div className="space-y-1.5">
              <label className="text-[10px] font-semibold text-muted-foreground uppercase">
                Amount Range (USD)
              </label>
              <div className="flex gap-2 items-center">
                <input
                  type="number"
                  placeholder="Min"
                  value={amountMin}
                  onChange={(e) => setAmountMin(e.target.value)}
                  className="w-full px-2.5 py-1.5 bg-muted/30 border border-border rounded-lg focus:outline-none"
                />
                <span className="text-muted-foreground">—</span>
                <input
                  type="number"
                  placeholder="Max"
                  value={amountMax}
                  onChange={(e) => setAmountMax(e.target.value)}
                  className="w-full px-2.5 py-1.5 bg-muted/30 border border-border rounded-lg focus:outline-none"
                />
              </div>
            </div>

            {/* Date Range */}
            <div className="space-y-1.5 sm:col-span-2">
              <label className="text-[10px] font-semibold text-muted-foreground uppercase">
                Date Range
              </label>
              <div className="flex gap-2 items-center">
                <input
                  type="date"
                  value={dateMin}
                  onChange={(e) => setDateMin(e.target.value)}
                  className="w-full px-2.5 py-1.5 bg-muted/30 border border-border rounded-lg focus:outline-none cursor-pointer"
                />
                <span className="text-muted-foreground">—</span>
                <input
                  type="date"
                  value={dateMax}
                  onChange={(e) => setDateMax(e.target.value)}
                  className="w-full px-2.5 py-1.5 bg-muted/30 border border-border rounded-lg focus:outline-none cursor-pointer"
                />
              </div>
            </div>
          </div>
        )}
      </div>

      {/* Transactions Table Card */}
      <div className="bg-card border border-border rounded-xl shadow-sm overflow-hidden relative">
        {isPending && (
          <div className="absolute inset-0 bg-background/50 flex items-center justify-center z-10 backdrop-blur-[1px]">
            <RefreshCw className="w-6 h-6 animate-spin text-primary" />
          </div>
        )}

        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="border-b border-border bg-muted/20 text-muted-foreground text-[10px] font-semibold uppercase tracking-wider select-none">
                <th
                  onClick={() => toggleSort("description")}
                  className="py-3.5 px-6 cursor-pointer hover:text-foreground transition-colors"
                >
                  <div className="flex items-center gap-1">
                    Description
                    <ArrowUpDown className="w-3 h-3" />
                  </div>
                </th>
                <th className="py-3.5 px-6">Category</th>
                <th
                  onClick={() => toggleSort("date")}
                  className="py-3.5 px-6 cursor-pointer hover:text-foreground transition-colors"
                >
                  <div className="flex items-center gap-1">
                    Date
                    <ArrowUpDown className="w-3 h-3" />
                  </div>
                </th>
                <th className="py-3.5 px-6">Method</th>
                <th className="py-3.5 px-6">Tags</th>
                <th
                  onClick={() => toggleSort("amount")}
                  className="py-3.5 px-6 text-right cursor-pointer hover:text-foreground transition-colors"
                >
                  <div className="flex items-center justify-end gap-1">
                    Amount
                    <ArrowUpDown className="w-3 h-3" />
                  </div>
                </th>
                <th className="py-3.5 px-6 text-center">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-border/60 text-xs">
              {transactions.length > 0 ? (
                transactions.map((tx) => (
                  <tr
                    key={tx.id}
                    onClick={() => handleEdit(tx)}
                    className="hover:bg-muted/20 transition-colors cursor-pointer"
                  >
                    <td className="py-3.5 px-6 font-medium text-foreground">
                      <div className="flex items-center gap-2">
                        <div
                          className={cn(
                            "w-7 h-7 rounded-lg flex items-center justify-center border",
                            tx.type === "income"
                              ? "bg-emerald-500/10 border-emerald-500/20 text-emerald-600 dark:text-emerald-500"
                              : "bg-muted border-border text-muted-foreground"
                          )}
                        >
                          {tx.type === "income" ? (
                            <ArrowUpRight className="w-3.5 h-3.5" />
                          ) : (
                            <ArrowDownRight className="w-3.5 h-3.5" />
                          )}
                        </div>
                        {tx.description}
                      </div>
                    </td>
                    <td className="py-3.5 px-6">
                      <span className="px-2 py-0.5 rounded-full text-[10px] bg-secondary border border-border text-muted-foreground">
                        {tx.category.name}
                      </span>
                    </td>
                    <td className="py-3.5 px-6 text-muted-foreground">
                      {new Date(tx.date).toLocaleDateString(undefined, {
                        month: "short",
                        day: "numeric",
                        year: "numeric",
                      })}
                    </td>
                    <td className="py-3.5 px-6 text-muted-foreground">{tx.paymentMethod}</td>
                    <td className="py-3.5 px-6">
                      <div className="flex flex-wrap gap-1 max-w-[120px]">
                        {tx.tags?.map((tag: any) => (
                          <span
                            key={tag.id}
                            className="px-1.5 py-0.5 rounded text-[8px] bg-primary/5 text-primary border border-primary/10"
                          >
                            {tag.name}
                          </span>
                        ))}
                      </div>
                    </td>
                    <td
                      className={cn(
                        "py-3.5 px-6 text-right font-semibold",
                        tx.type === "income" ? "text-emerald-600" : "text-foreground"
                      )}
                    >
                      {tx.type === "income" ? "+" : "-"}
                      <MoneyDisplay amount={tx.amount} />
                    </td>
                    <td className="py-3.5 px-6 text-center">
                      <div className="flex items-center justify-center gap-1.5">
                        <button
                          onClick={(e) => {
                            e.stopPropagation()
                            handleEdit(tx)
                          }}
                          className="p-1 rounded text-muted-foreground hover:text-foreground hover:bg-muted transition-colors"
                          title="Edit"
                        >
                          <Edit2 className="w-3.5 h-3.5" />
                        </button>
                        <button
                          onClick={(e) => handleDuplicate(tx.id, e)}
                          className="p-1 rounded text-muted-foreground hover:text-foreground hover:bg-muted transition-colors"
                          title="Duplicate"
                        >
                          <Copy className="w-3.5 h-3.5" />
                        </button>
                        <button
                          onClick={(e) => handleDelete(tx.id, e)}
                          className="p-1 rounded text-rose-600 hover:bg-rose-500/10 transition-colors"
                          title="Delete"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    </td>
                  </tr>
                ))
              ) : (
                <tr>
                  <td colSpan={7} className="py-12 text-center text-muted-foreground select-none">
                    <p className="font-medium text-sm">No transactions found</p>
                    <p className="text-xs text-muted-foreground/80 mt-1">
                      Try adjusting your filters or search query.
                    </p>
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>

        {/* Pagination Info */}
        <div className="p-4 border-t border-border bg-muted/10 flex items-center justify-between text-xs text-muted-foreground select-none">
          <span>
            Showing {transactions.length} of {totalCount} records (Page {activePage} of {totalPages})
          </span>
          <div className="flex items-center gap-1.5">
            <button
              onClick={() => changePage(activePage - 1)}
              className="px-3 py-1 bg-secondary text-foreground hover:bg-muted border border-border/80 rounded transition-colors disabled:opacity-50"
              disabled={activePage <= 1 || isPending}
            >
              <ChevronLeft className="w-4 h-4 inline" />
              Previous
            </button>
            <button
              onClick={() => changePage(activePage + 1)}
              className="px-3 py-1 bg-secondary text-foreground hover:bg-muted border border-border/80 rounded transition-colors disabled:opacity-50"
              disabled={activePage >= totalPages || isPending}
            >
              Next
              <ChevronRight className="w-4 h-4 inline" />
            </button>
          </div>
        </div>
      </div>

      {/* Edit Modal */}
      <TransactionModal
        isOpen={editModalOpen}
        onClose={() => {
          setEditModalOpen(false)
          setSelectedTx(null)
        }}
        categories={categories}
        transaction={selectedTx}
      />

      {/* New Transaction Modal — opened by keyboard shortcut N or Add button */}
      <TransactionModal
        isOpen={newTransactionOpen && !selectedTx}
        onClose={() => setNewTransactionOpen(false)}
        categories={categories}
      />

      {/* CSV Import Modal */}
      <CSVImportModal
        isOpen={importOpen}
        onClose={() => setImportOpen(false)}
        categories={categories}
      />
    </PageWrapper>
  )
}

function RefreshCw({ className }: { className?: string }) {
  return (
    <svg
      xmlns="http://www.w3.org/2000/svg"
      width="24"
      height="24"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="2"
      strokeLinecap="round"
      strokeLinejoin="round"
      className={className}
    >
      <path d="M21 12a9 9 0 0 0-9-9 9.75 9.75 0 0 0-6.74 2.74L3 8" />
      <path d="M3 3v5h5" />
      <path d="M3 12a9 9 0 0 0 9 9 9.75 9.75 0 0 0 6.74-2.74L21 16" />
      <path d="M16 16h5v5" />
    </svg>
  )
}
