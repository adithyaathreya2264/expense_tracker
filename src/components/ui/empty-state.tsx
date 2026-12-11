"use client"

import React from "react"
import { motion, useReducedMotion } from "framer-motion"
import { LucideIcon, Inbox } from "lucide-react"
import { cn } from "@/lib/utils"
import { fadeInUp } from "@/lib/motion"

interface EmptyStateProps {
  title: string
  description: string
  icon?: LucideIcon
  actionButton?: React.ReactNode
  className?: string
}

export default function EmptyState({
  title,
  description,
  icon: Icon = Inbox,
  actionButton,
  className,
}: EmptyStateProps) {
  const shouldReduceMotion = useReducedMotion()

  return (
    <motion.div
      variants={shouldReduceMotion ? undefined : fadeInUp}
      initial="hidden"
      animate="visible"
      className={cn(
        "flex flex-col items-center justify-center text-center p-8",
        "border border-dashed border-border rounded-xl bg-card/40 select-none",
        className
      )}
    >
      {/* Animated icon */}
      <motion.div
        animate={
          shouldReduceMotion
            ? {}
            : {
                y: [0, -5, 0],
                transition: {
                  duration: 3,
                  repeat: Infinity,
                  ease: "easeInOut",
                },
              }
        }
        className="w-12 h-12 rounded-xl bg-muted flex items-center justify-center text-muted-foreground/60 border border-border mb-4"
      >
        <Icon className="w-5 h-5" />
      </motion.div>

      <h4 className="text-sm font-semibold text-foreground tracking-tight">{title}</h4>
      <p className="text-xs text-muted-foreground/80 max-w-xs mt-1.5 leading-relaxed">
        {description}
      </p>
      {actionButton && <div className="mt-5">{actionButton}</div>}
    </motion.div>
  )
}
