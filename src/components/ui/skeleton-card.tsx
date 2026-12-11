import React from "react"
import { cn } from "@/lib/utils"

interface SkeletonCardProps {
  type?: "stat" | "chart" | "list" | "generic"
  className?: string
}

/** Individual shimmer line/block */
function Shimmer({ className, style }: { className?: string; style?: React.CSSProperties }) {
  return (
    <div
      className={cn(
        "rounded bg-muted relative overflow-hidden",
        "after:absolute after:inset-0 after:skeleton-shimmer",
        className
      )}
      style={style}
    />
  )
}

export default function SkeletonCard({ type = "generic", className }: SkeletonCardProps) {
  return (
    <div
      className={cn(
        "p-5 bg-card border border-border rounded-xl shadow-sm flex flex-col justify-between select-none",
        className
      )}
      aria-busy="true"
      aria-label="Loading..."
    >
      {type === "stat" && (
        <div className="space-y-4 w-full">
          <div className="flex items-center justify-between">
            <Shimmer className="h-2.5 w-1/3" />
            <Shimmer className="w-8 h-8 rounded-lg" />
          </div>
          <div className="space-y-2">
            <Shimmer className="h-6 w-2/3" />
            <Shimmer className="h-2 w-1/2" />
          </div>
        </div>
      )}

      {type === "chart" && (
        <div className="space-y-5 w-full h-full">
          <div className="flex items-center justify-between">
            <div className="space-y-1.5 w-1/3">
              <Shimmer className="h-3.5 w-3/4" />
              <Shimmer className="h-2 w-1/2" />
            </div>
            <Shimmer className="w-24 h-6" />
          </div>
          <div className="h-44 bg-muted/40 rounded-lg w-full flex items-end justify-around p-4 gap-2">
            {[32, 24, 40, 16, 28, 36, 20].map((h, i) => (
              <Shimmer
                key={i}
                className="flex-1 rounded-sm"
                style={{ height: `${h * 3}px` } as React.CSSProperties}
              />
            ))}
          </div>
        </div>
      )}

      {type === "list" && (
        <div className="space-y-4 w-full">
          <div className="flex items-center justify-between border-b border-border pb-3">
            <div className="space-y-1.5 w-1/3">
              <Shimmer className="h-3.5 w-3/4" />
              <Shimmer className="h-2 w-1/2" />
            </div>
            <Shimmer className="h-3 w-12" />
          </div>
          <div className="space-y-3.5">
            {[1, 2, 3, 4].map((i) => (
              <div key={i} className="flex items-center justify-between">
                <div className="flex items-center gap-3 w-2/3">
                  <Shimmer className="w-8 h-8 rounded-lg flex-shrink-0" />
                  <div className="space-y-1.5 w-full">
                    <Shimmer className="h-2.5 w-1/2" />
                    <Shimmer className="h-2 w-1/3" />
                  </div>
                </div>
                <div className="space-y-1.5 w-16 flex flex-col items-end">
                  <Shimmer className="h-2.5 w-full" />
                  <Shimmer className="h-2 w-2/3" />
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {type === "generic" && (
        <div className="space-y-3 w-full">
          <Shimmer className="h-3.5 w-1/4" />
          <Shimmer className="h-2.5 w-3/4" />
          <Shimmer className="h-2.5 w-1/2" />
        </div>
      )}
    </div>
  )
}
