"use client"

import React, { useState } from "react"
import { CategorySpend } from "@/data/mock-dashboard"
import MoneyDisplay from "../ui/money-display"
import { cn } from "@/lib/utils"

interface CategoryDonutChartProps {
  data: CategorySpend[]
}

export default function CategoryDonutChart({ data }: CategoryDonutChartProps) {
  const [hoveredIdx, setHoveredIdx] = useState<number | null>(null)

  const totalSpent = data.reduce((acc, curr) => acc + curr.amount, 0)

  // Calculate cumulative percentages for drawing angles
  const segments = React.useMemo(() => {
    const circumference = 314.16 // 2 * PI * 50
    let accumulatedPercent = 0
    const result = []

    for (let i = 0; i < data.length; i++) {
      const item = data[i]
      const strokeLength = (item.percentage / 100) * circumference
      const strokeOffset = circumference - strokeLength
      const rotationAngle = -90 + (accumulatedPercent / 100) * 360

      result.push({
        ...item,
        strokeOffset,
        rotationAngle,
        idx: i,
      })
      accumulatedPercent += item.percentage
    }

    return result
  }, [data])

  return (
    <div className="flex flex-col sm:flex-row items-center justify-between gap-6 select-none font-sans">
      {/* SVG Donut Visual */}
      <div className="relative w-36 h-36 flex-shrink-0">
        <svg
          viewBox="0 0 128 128"
          className="w-full h-full transform overflow-visible"
        >
          {/* Base track */}
          <circle
            cx="64"
            cy="64"
            r="50"
            fill="transparent"
            stroke="var(--border)"
            strokeWidth="10"
            className="opacity-20"
          />

          {/* Slices */}
          {segments.map((seg) => {
            const isHovered = hoveredIdx === seg.idx
            return (
              <circle
                key={seg.category}
                cx="64"
                cy="64"
                r="50"
                fill="transparent"
                stroke={seg.color}
                strokeWidth={isHovered ? 13 : 10}
                strokeDasharray="314.16"
                strokeDashoffset={seg.strokeOffset}
                className="transition-all duration-200 cursor-pointer origin-center"
                style={{
                  transform: `rotate(${seg.rotationAngle}deg)`,
                }}
                onMouseEnter={() => setHoveredIdx(seg.idx)}
                onMouseLeave={() => setHoveredIdx(null)}
              />
            )
          })}
        </svg>

        {/* Central Display */}
        <div className="absolute inset-0 flex flex-col items-center justify-center pointer-events-none text-center p-2">
          {hoveredIdx !== null && data[hoveredIdx] ? (
            <>
              <span className="text-[10px] text-muted-foreground font-semibold truncate max-w-[85px] capitalize">
                {data[hoveredIdx].category}
              </span>
              <MoneyDisplay
                amount={data[hoveredIdx].amount}
                className="text-xs font-bold text-foreground mt-0.5"
              />
              <span className="text-[9px] font-medium text-muted-foreground mt-0.5">
                {data[hoveredIdx].percentage.toFixed(1)}%
              </span>
            </>
          ) : (
            <>
              <span className="text-[9px] text-muted-foreground uppercase font-semibold tracking-wider">
                Total spent
              </span>
              <MoneyDisplay
                amount={totalSpent}
                className="text-sm font-bold text-foreground mt-0.5"
              />
            </>
          )}
        </div>
      </div>

      {/* Legend list */}
      <div className="flex-1 w-full space-y-2 text-xs">
        {data.map((item, idx) => {
          const isHovered = hoveredIdx === idx
          return (
            <div
              key={item.category}
              className={cn(
                "flex items-center justify-between p-1.5 rounded-lg border border-transparent transition-all cursor-pointer",
                isHovered ? "bg-secondary border-border/60 shadow-sm font-semibold" : "hover:bg-muted/40"
              )}
              onMouseEnter={() => setHoveredIdx(idx)}
              onMouseLeave={() => setHoveredIdx(null)}
            >
              <div className="flex items-center gap-2 min-w-0">
                <span
                  className="w-2.5 h-2.5 rounded-full flex-shrink-0"
                  style={{ backgroundColor: item.color }}
                />
                <span className="text-muted-foreground truncate">{item.category}</span>
              </div>
              <div className="flex items-center gap-2 text-right">
                <MoneyDisplay amount={item.amount} className="text-foreground" />
                <span className="text-[10px] text-muted-foreground/80 min-w-[32px] text-right font-medium">
                  {item.percentage.toFixed(0)}%
                </span>
              </div>
            </div>
          )
        })}
      </div>
    </div>
  )
}
