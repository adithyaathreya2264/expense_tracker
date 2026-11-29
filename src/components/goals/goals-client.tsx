"use client"

import React, { useRef, useState } from "react"
import PageWrapper from "@/components/layout/page-wrapper"
import { Plus, CheckCircle, Target } from "lucide-react"
import MoneyDisplay from "../ui/money-display"
import GoalModal from "./goal-modal"
import { cn } from "@/lib/utils"
import { motion, useReducedMotion, useInView, AnimatePresence } from "framer-motion"
import { staggerContainer, staggerItem } from "@/lib/motion"

interface GoalsClientProps {
  goals: any[]
}

// Animated progress bar that only fires when scrolled into view
function GoalProgressBar({
  percent,
  isCompleted,
  shouldReduceMotion,
}: {
  percent: number
  isCompleted: boolean
  shouldReduceMotion: boolean
}) {
  const ref = useRef<HTMLDivElement>(null)
  const isInView = useInView(ref, { once: true, margin: "0px 0px -20px 0px" })

  return (
    <div ref={ref}>
      <motion.div
        initial={{ width: 0 }}
        animate={isInView ? { width: `${Math.min(percent, 100)}%` } : { width: 0 }}
        transition={{
          duration: shouldReduceMotion ? 0 : 0.6,
          ease: [0.22, 1, 0.36, 1],
        }}
        className={cn("h-full rounded-full", isCompleted ? "bg-emerald-500" : "bg-primary")}
      />
    </div>
  )
}

export default function GoalsClient({ goals }: GoalsClientProps) {
  const [modalOpen, setModalOpen] = useState(false)
  const [selectedGoal, setSelectedGoal] = useState<any | null>(null)
  const shouldReduceMotion = useReducedMotion()

  const handleEdit = (goal: any) => {
    setSelectedGoal(goal)
    setModalOpen(true)
  }

  const handleAdd = () => {
    setSelectedGoal(null)
    setModalOpen(true)
  }

  // Calculate overall aggregates
  const totalTarget = goals.reduce((sum, g) => sum + g.targetAmount, 0)
  const totalSaved = goals.reduce((sum, g) => sum + g.currentAmount, 0)
  const overallPercent = totalTarget > 0 ? (totalSaved / totalTarget) * 100 : 0

  return (
    <PageWrapper className="space-y-6">
      {/* Header Actions */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h2 className="text-xl font-bold tracking-tight">Savings Targets</h2>
          <p className="text-xs text-muted-foreground">
            Configure long-term savings goals, emergency fund reservoirs, and monitor deposits.
          </p>
        </div>

        <button
          onClick={handleAdd}
          className="flex items-center gap-1.5 px-3.5 py-2 text-xs font-bold bg-primary text-primary-foreground hover:bg-primary/90 rounded-lg shadow-sm transition-all active:scale-95 self-start sm:self-auto select-none"
        >
          <Plus className="w-4 h-4" />
          Create Goal
        </button>
      </div>

      {/* Aggregate Progress Banner */}
      {goals.length > 0 && (
        <div className="p-6 bg-card border border-border rounded-xl shadow-sm grid grid-cols-1 md:grid-cols-3 gap-6 select-none">
          <div className="space-y-1">
            <p className="text-[10px] font-semibold text-muted-foreground uppercase tracking-wider">
              Total Targets Value
            </p>
            <p className="text-2xl font-bold tracking-tight text-foreground">
              <MoneyDisplay amount={totalTarget} />
            </p>
          </div>

          <div className="space-y-1">
            <p className="text-[10px] font-semibold text-muted-foreground uppercase tracking-wider">
              Cumulative Savings
            </p>
            <p className="text-2xl font-bold tracking-tight text-foreground">
              <MoneyDisplay amount={totalSaved} />
            </p>
          </div>

          <div className="space-y-2">
            <div className="flex items-center justify-between text-[10px] font-semibold text-muted-foreground uppercase">
              <span>Overall Progress</span>
              <span className="text-foreground tabular-nums">{overallPercent.toFixed(1)}%</span>
            </div>
            <div className="w-full h-1.5 bg-muted rounded-full overflow-hidden">
              <GoalProgressBar
                percent={overallPercent}
                isCompleted={overallPercent >= 100}
                shouldReduceMotion={!!shouldReduceMotion}
              />
            </div>
          </div>
        </div>
      )}

      {/* Empty State */}
      {goals.length === 0 && (
        <div className="p-12 bg-muted/20 border border-border/80 rounded-xl text-center space-y-4 py-20 select-none">
          <div className="w-12 h-12 rounded-full bg-primary/10 flex items-center justify-center mx-auto text-primary">
            <Target className="w-6 h-6" />
          </div>
          <div className="space-y-1">
            <h3 className="text-sm font-semibold text-foreground">No active savings goals</h3>
            <p className="text-xs text-muted-foreground max-w-sm mx-auto leading-normal">
              Setup savings goals to track target balances for vehicles, houses, or emergency funds.
            </p>
          </div>
          <button
            onClick={handleAdd}
            className="inline-flex items-center gap-1.5 px-4 py-2 bg-primary text-primary-foreground hover:bg-primary/90 text-xs font-bold rounded-lg shadow-sm transition-all active:scale-95"
          >
            <Plus className="w-3.5 h-3.5" />
            Set Up Your First Goal
          </button>
        </div>
      )}

      {/* Goals Grid */}
      {goals.length > 0 && (
        <motion.div
          variants={shouldReduceMotion ? undefined : staggerContainer}
          initial="hidden"
          animate="visible"
          className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6"
        >
          <AnimatePresence>
            {goals.map((goal) => {
              const percent =
                goal.targetAmount > 0 ? (goal.currentAmount / goal.targetAmount) * 100 : 0
              const isCompleted = goal.currentAmount >= goal.targetAmount
              const remaining = Math.max(goal.targetAmount - goal.currentAmount, 0)

              return (
                <motion.div
                  key={goal.id}
                  variants={shouldReduceMotion ? undefined : staggerItem}
                  onClick={() => handleEdit(goal)}
                  className="p-6 bg-card border border-border hover:border-border/80 rounded-xl shadow-sm hover:shadow-md transition-all cursor-pointer space-y-4 flex flex-col justify-between"
                >
                  {/* Header title */}
                  <div className="flex items-center justify-between">
                    <h3 className="text-sm font-semibold tracking-tight text-foreground capitalize">
                      {goal.name}
                    </h3>

                    {/* Completion badge */}
                    <span
                      className={cn(
                        "flex items-center gap-1 px-2 py-0.5 rounded-full text-[9px] font-bold border select-none",
                        isCompleted
                          ? "text-emerald-600 bg-emerald-500/10 border-emerald-500/20"
                          : "text-blue-600 bg-blue-500/10 border-blue-500/20"
                      )}
                      role="status"
                      aria-label={isCompleted ? "Goal Completed" : "Goal In Progress"}
                    >
                      {isCompleted ? (
                        <>
                          <CheckCircle className="w-3 h-3 text-emerald-500" />
                          Completed
                        </>
                      ) : (
                        <>
                          <Target className="w-3 h-3 text-blue-500" />
                          Active
                        </>
                      )}
                    </span>
                  </div>

                  {/* Description */}
                  {goal.description && (
                    <p className="text-[11px] text-muted-foreground leading-normal line-clamp-2">
                      {goal.description}
                    </p>
                  )}

                  {/* Progress Math */}
                  <div className="space-y-1 select-none">
                    <div className="flex items-end justify-between">
                      <div>
                        <p className="text-[9px] text-muted-foreground uppercase font-semibold">
                          Saved Amount
                        </p>
                        <p className="text-sm font-bold text-foreground">
                          <MoneyDisplay amount={goal.currentAmount} />
                        </p>
                      </div>
                      <div className="text-right">
                        <p className="text-[9px] text-muted-foreground uppercase font-semibold">
                          Target Value
                        </p>
                        <p className="text-xs font-semibold text-muted-foreground">
                          <MoneyDisplay amount={goal.targetAmount} />
                        </p>
                      </div>
                    </div>

                    {/* Progress Line */}
                    <div className="w-full h-1.5 bg-muted rounded-full overflow-hidden">
                      <GoalProgressBar
                        percent={percent}
                        isCompleted={isCompleted}
                        shouldReduceMotion={!!shouldReduceMotion}
                      />
                    </div>
                  </div>

                  {/* Target date and missing sum */}
                  <div className="pt-2 border-t border-border/50 grid grid-cols-2 gap-2 text-xs select-none">
                    <div>
                      <p className="text-[9px] text-muted-foreground font-semibold uppercase">
                        Remaining
                      </p>
                      <p className="font-semibold text-xs text-foreground">
                        <MoneyDisplay amount={remaining} />
                      </p>
                    </div>

                    <div className="text-right">
                      <p className="text-[9px] text-muted-foreground font-semibold uppercase">
                        Target Calendar
                      </p>
                      <p className="font-semibold text-xs text-foreground">
                        {new Date(goal.targetDate).toLocaleDateString(undefined, {
                          month: "short",
                          year: "numeric",
                        })}
                      </p>
                    </div>
                  </div>
                </motion.div>
              )
            })}
          </AnimatePresence>
        </motion.div>
      )}

      {/* Goal Modal setup */}
      <GoalModal
        isOpen={modalOpen}
        onClose={() => {
          setModalOpen(false)
          setSelectedGoal(null)
        }}
        goal={selectedGoal}
      />
    </PageWrapper>
  )
}
