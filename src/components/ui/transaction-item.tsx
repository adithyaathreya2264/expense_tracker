import React from "react"
import { ArrowUpRight, ArrowDownRight } from "lucide-react"
import { cn } from "@/lib/utils"
import MoneyDisplay from "./money-display"

interface Transaction {
  id: string
  description: string
  category: string
  date: string
  amount: number
  type: "income" | "expense"
  status: "completed" | "pending"
  account: string
}

interface TransactionItemProps {
  transaction: Transaction
  className?: string
}

export default function TransactionItem({
  transaction,
  className,
}: TransactionItemProps) {
  const isIncome = transaction.type === "income"

  // Date formatting
  const formattedDate = new Date(transaction.date).toLocaleDateString(undefined, {
    month: "short",
    day: "numeric",
    year: "numeric",
  })

  return (
    <div className={cn("flex items-center justify-between py-3 px-4 hover:bg-muted/30 rounded-xl transition-all border border-transparent hover:border-border/30 select-none", className)}>
      <div className="flex items-center gap-3.5 min-w-0">
        {/* Status Indicator Icon */}
        <div
          className={cn(
            "w-8.5 h-8.5 rounded-lg flex items-center justify-center border",
            isIncome
              ? "bg-emerald-500/10 border-emerald-500/20 text-emerald-600 dark:text-emerald-500"
              : "bg-muted border-border text-muted-foreground"
          )}
        >
          {isIncome ? (
            <ArrowUpRight className="w-4 h-4" />
          ) : (
            <ArrowDownRight className="w-4 h-4" />
          )}
        </div>

        {/* Ledger Details */}
        <div className="min-w-0">
          <p className="text-xs font-semibold text-foreground truncate">
            {transaction.description}
          </p>
          <div className="flex items-center gap-1.5 mt-0.5 text-[10px] text-muted-foreground">
            <span className="font-semibold px-1.5 py-0.5 rounded bg-secondary border border-border/40 truncate">
              {transaction.category}
            </span>
            <span className="hidden sm:inline">•</span>
            <span className="hidden sm:inline">{transaction.account}</span>
          </div>
        </div>
      </div>

      {/* Date & Pricing */}
      <div className="text-right flex-shrink-0 ml-3">
        <MoneyDisplay
          amount={transaction.amount}
          showSign
          colorType="income-expense"
          className="text-xs font-bold font-sans"
        />
        <p className="text-[9px] text-muted-foreground mt-0.5">{formattedDate}</p>
      </div>
    </div>
  )
}
