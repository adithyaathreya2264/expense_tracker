"use client"

import React, { useState, useRef } from "react"
import { motion, AnimatePresence } from "framer-motion"
import { X, UploadCloud, CheckCircle2, AlertCircle } from "lucide-react"
import { Category } from "@prisma/client"
import { importTransactionsAction } from "@/lib/actions/transactions"
import { useToast } from "@/components/ui/toast"

interface CSVImportModalProps {
  isOpen: boolean
  onClose: () => void
  categories: Category[]
}

interface ParsedRow {
  date: string
  description: string
  amount: number
  type: "income" | "expense"
  categoryId: string
  merchant?: string
  paymentMethod?: string
}

function parseCSVLine(line: string): string[] {
  const result: string[] = []
  let current = ""
  let inQuotes = false

  for (let i = 0; i < line.length; i++) {
    const char = line[i]
    if (char === '"') {
      if (inQuotes && line[i + 1] === '"') {
        current += '"'
        i++
      } else {
        inQuotes = !inQuotes
      }
    } else if (char === "," && !inQuotes) {
      result.push(current.trim())
      current = ""
    } else {
      current += char
    }
  }
  result.push(current.trim())
  return result
}

export default function CSVImportModal({ isOpen, onClose, categories }: CSVImportModalProps) {
  const { success, error: toastError } = useToast()
  const fileInputRef = useRef<HTMLInputElement>(null)

  const [fileName, setFileName] = useState("")
  const [parsedRows, setParsedRows] = useState<ParsedRow[]>([])
  const [defaultCategoryId, setDefaultCategoryId] = useState(categories[0]?.id || "")
  const [isSubmitting, setIsSubmitting] = useState(false)
  const [parseError, setParseError] = useState("")

  if (!isOpen) return null

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0]
    if (!file) return

    setFileName(file.name)
    setParseError("")
    const reader = new FileReader()

    reader.onload = (event) => {
      try {
        const text = event.target?.result as string
        if (!text) throw new Error("File is empty")

        const lines = text
          .split(/\r?\n/)
          .map((l) => l.trim())
          .filter(Boolean)

        if (lines.length < 2) {
          throw new Error("CSV file must contain a header and at least one transaction row")
        }

        const headers = parseCSVLine(lines[0]).map((h) => h.toLowerCase().replace(/['"]/g, ""))

        // Find column indices
        const descIdx = headers.findIndex((h) => h.includes("desc") || h.includes("name") || h.includes("payee"))
        const amountIdx = headers.findIndex((h) => h.includes("amount") || h.includes("price") || h.includes("value"))
        const dateIdx = headers.findIndex((h) => h.includes("date") || h.includes("time"))
        const typeIdx = headers.findIndex((h) => h.includes("type"))
        const catIdx = headers.findIndex((h) => h.includes("category"))

        if (amountIdx === -1) {
          throw new Error("Could not find an 'Amount' column in CSV header")
        }

        const rows: ParsedRow[] = []
        for (let i = 1; i < lines.length; i++) {
          const cols = parseCSVLine(lines[i])
          if (cols.length <= amountIdx) continue

          const rawAmount = parseFloat(cols[amountIdx].replace(/[^0-9.-]/g, ""))
          if (isNaN(rawAmount)) continue

          const desc = descIdx !== -1 && cols[descIdx] ? cols[descIdx] : "Imported Transaction"
          const rawDate = dateIdx !== -1 && cols[dateIdx] ? cols[dateIdx] : new Date().toISOString().split("T")[0]
          
          let rowType: "income" | "expense" = rawAmount < 0 ? "expense" : "expense"
          if (typeIdx !== -1 && cols[typeIdx]) {
            rowType = cols[typeIdx].toLowerCase().includes("inc") ? "income" : "expense"
          }

          // Check if category matches
          let matchedCatId = defaultCategoryId
          if (catIdx !== -1 && cols[catIdx]) {
            const found = categories.find((c) => c.name.toLowerCase() === cols[catIdx].toLowerCase())
            if (found) matchedCatId = found.id
          }

          rows.push({
            date: rawDate,
            description: desc,
            amount: Math.abs(rawAmount),
            type: rowType,
            categoryId: matchedCatId,
          })
        }

        if (rows.length === 0) {
          throw new Error("No valid transaction rows could be parsed from file")
        }

        setParsedRows(rows)
      } catch (err: any) {
        setParseError(err.message || "Failed to parse CSV file")
        setParsedRows([])
      }
    }

    reader.readAsText(file)
  }

  const handleImport = async () => {
    if (parsedRows.length === 0) return

    setIsSubmitting(true)
    try {
      const rowsToSubmit = parsedRows.map((r) => ({
        ...r,
        categoryId: r.categoryId || defaultCategoryId,
      }))

      const res = await importTransactionsAction(rowsToSubmit)
      if (res.success) {
        success("Import Successful", `Imported ${res.count} transactions into your ledger.`)
        onClose()
      } else {
        toastError("Import Failed", res.error)
      }
    } catch (err: any) {
      toastError("Error", err.message || "Import failed")
    } finally {
      setIsSubmitting(false)
    }
  }

  return (
    <AnimatePresence>
      <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
        {/* Backdrop */}
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 0.5 }}
          exit={{ opacity: 0 }}
          onClick={onClose}
          className="fixed inset-0 bg-black backdrop-blur-xs"
        />

        {/* Modal Container */}
        <motion.div
          initial={{ scale: 0.95, opacity: 0 }}
          animate={{ scale: 1, opacity: 1 }}
          exit={{ scale: 0.95, opacity: 0 }}
          className="relative bg-card w-full max-w-lg border border-border shadow-2xl rounded-2xl overflow-hidden z-10 font-sans"
        >
          {/* Header */}
          <div className="flex items-center justify-between px-6 py-4 border-b border-border">
            <div>
              <h3 className="font-bold text-sm md:text-base text-foreground">Import Transactions (CSV)</h3>
              <p className="text-[11px] text-muted-foreground">Upload bank statements or spreadsheet exports</p>
            </div>
            <button onClick={onClose} className="p-1 rounded-md text-muted-foreground hover:text-foreground">
              <X className="w-4 h-4" />
            </button>
          </div>

          <div className="p-6 space-y-4">
            {/* Upload Area */}
            <div
              onClick={() => fileInputRef.current?.click()}
              className="border-2 border-dashed border-border hover:border-primary/50 bg-muted/20 hover:bg-muted/40 rounded-xl p-6 text-center cursor-pointer transition-all space-y-2"
            >
              <input
                ref={fileInputRef}
                type="file"
                accept=".csv,text/csv"
                onChange={handleFileChange}
                className="hidden"
              />
              <div className="w-10 h-10 rounded-full bg-primary/10 text-primary flex items-center justify-center mx-auto">
                <UploadCloud className="w-5 h-5" />
              </div>
              <div>
                <p className="text-xs font-semibold text-foreground">
                  {fileName ? fileName : "Click to select a CSV statement"}
                </p>
                <p className="text-[10px] text-muted-foreground mt-0.5">
                  Supports CSV format with Date, Description, Amount, and Category
                </p>
              </div>
            </div>

            {parseError && (
              <div className="p-3 bg-rose-500/10 border border-rose-500/20 rounded-xl flex items-center gap-2 text-xs text-rose-600 dark:text-rose-400">
                <AlertCircle className="w-4 h-4 shrink-0" />
                <span>{parseError}</span>
              </div>
            )}

            {/* Preview Section */}
            {parsedRows.length > 0 && (
              <div className="space-y-3">
                <div className="flex items-center justify-between">
                  <span className="text-xs font-semibold text-foreground flex items-center gap-1.5">
                    <CheckCircle2 className="w-3.5 h-3.5 text-emerald-500" />
                    {parsedRows.length} transactions recognized
                  </span>

                  <div className="flex items-center gap-2">
                    <label className="text-[10px] font-semibold text-muted-foreground uppercase">
                      Fallback Category:
                    </label>
                    <select
                      value={defaultCategoryId}
                      onChange={(e) => setDefaultCategoryId(e.target.value)}
                      className="text-xs px-2 py-1 bg-muted border border-border rounded-md font-medium"
                    >
                      {categories.map((c) => (
                        <option key={c.id} value={c.id}>
                          {c.name}
                        </option>
                      ))}
                    </select>
                  </div>
                </div>

                {/* Preview table (first 4 items) */}
                <div className="border border-border rounded-lg overflow-hidden max-h-40 overflow-y-auto">
                  <table className="w-full text-[11px] text-left">
                    <thead className="bg-muted/50 text-muted-foreground uppercase text-[9px] border-b border-border">
                      <tr>
                        <th className="p-2">Date</th>
                        <th className="p-2">Description</th>
                        <th className="p-2 text-right">Amount</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-border">
                      {parsedRows.slice(0, 5).map((row, idx) => (
                        <tr key={idx} className="hover:bg-muted/20">
                          <td className="p-2 text-muted-foreground">{row.date}</td>
                          <td className="p-2 font-medium text-foreground truncate max-w-[150px]">{row.description}</td>
                          <td className="p-2 text-right font-bold text-foreground">
                            ${row.amount.toFixed(2)}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
                {parsedRows.length > 5 && (
                  <p className="text-[10px] text-muted-foreground text-center">
                    ...and {parsedRows.length - 5} more transactions
                  </p>
                )}
              </div>
            )}

            {/* Footer Buttons */}
            <div className="flex items-center justify-end gap-2 pt-2 border-t border-border">
              <button
                type="button"
                onClick={onClose}
                disabled={isSubmitting}
                className="px-3.5 py-1.5 text-xs font-semibold hover:bg-muted rounded-lg border border-border transition-colors"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={handleImport}
                disabled={isSubmitting || parsedRows.length === 0}
                className="px-4 py-1.5 text-xs font-semibold bg-primary text-primary-foreground hover:bg-primary/90 rounded-lg shadow-sm transition-colors disabled:opacity-50"
              >
                {isSubmitting ? "Importing..." : `Import ${parsedRows.length || ""} Transactions`}
              </button>
            </div>
          </div>
        </motion.div>
      </div>
    </AnimatePresence>
  )
}
