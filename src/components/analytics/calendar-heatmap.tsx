"use client"

import React, { useState, useMemo } from "react"
import { Info } from "lucide-react"
import MoneyDisplay from "../ui/money-display"
import { cn } from "@/lib/utils"

interface CalendarHeatmapProps {
  data: Record<string, number> // maps "YYYY-MM-DD" to cents spent
  year: number
}

interface HeatmapDay {
  dateStr: string
  dateLabel: string
  amount: number
  colIdx: number
  rowIdx: number
}

export default function CalendarHeatmap({ data, year }: CalendarHeatmapProps) {
  const [hovered, setHovered] = useState<HeatmapDay | null>(null)
  const [tooltipPos, setTooltipPos] = useState<{ x: number; y: number }>({ x: 0, y: 0 })

  const heatmapDays = useMemo(() => {
    const days: HeatmapDay[] = []
    const isLeap = (year % 4 === 0 && year % 100 !== 0) || year % 400 === 0
    const totalDays = isLeap ? 366 : 365

    const firstDay = new Date(year, 0, 1)
    const startDayOfWeek = firstDay.getDay() // 0 = Sunday, 6 = Saturday

    const months = [
      "Jan", "Feb", "Mar", "Apr", "May", "Jun",
      "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"
    ]

    for (let dayIdx = 0; dayIdx < totalDays; dayIdx++) {
      const d = new Date(year, 0, dayIdx + 1)
      const yStr = d.getFullYear()
      const mStr = String(d.getMonth() + 1).padStart(2, "0")
      const dStr = String(d.getDate()).padStart(2, "0")
      const dateStr = `${yStr}-${mStr}-${dStr}`

      const amount = data[dateStr] ?? 0
      const dateLabel = `${months[d.getMonth()]} ${d.getDate()}, ${yStr}`

      const totalOffset = dayIdx + startDayOfWeek
      const colIdx = Math.floor(totalOffset / 7)
      const rowIdx = totalOffset % 7

      days.push({
        dateStr,
        dateLabel,
        amount,
        colIdx,
        rowIdx,
      })
    }

    return days
  }, [data, year])

  // Get max spend for color scaling
  const maxSpend = useMemo(() => {
    const values = Object.values(data)
    return values.length > 0 ? Math.max(...values, 0) : 0
  }, [data])

  // Get color scale matching Tailwind and theme
  const getShadeClass = (amount: number) => {
    if (amount <= 0) return "fill-muted/40 stroke-border/40"
    if (maxSpend <= 0) return "fill-emerald-100 dark:fill-emerald-950/40 stroke-border/40"

    const ratio = amount / maxSpend
    if (ratio <= 0.25) return "fill-emerald-100 dark:fill-emerald-950/30 stroke-emerald-500/10"
    if (ratio <= 0.5) return "fill-emerald-300 dark:fill-emerald-800/60 stroke-emerald-500/20"
    if (ratio <= 0.75) return "fill-emerald-500 dark:fill-emerald-600/80 stroke-emerald-500/30"
    return "fill-emerald-700 dark:fill-emerald-400 stroke-emerald-500/40"
  };

  const handleMouseEnter = (e: React.MouseEvent<SVGRectElement>, day: HeatmapDay) => {
    const rect = e.currentTarget.getBoundingClientRect()
    const container = e.currentTarget.ownerSVGElement?.getBoundingClientRect()
    if (container) {
      setTooltipPos({
        x: rect.left - container.left + rect.width / 2,
        y: rect.top - container.top - 8,
      })
    }
    setHovered(day)
  }

  const handleMouseLeave = () => {
    setHovered(null)
  }

  // Grid dimensions
  const cellSize = 10
  const cellGap = 3
  const labelWidth = 30
  const headerHeight = 15

  const totalCols = 54
  const svgWidth = labelWidth + totalCols * (cellSize + cellGap)
  const svgHeight = headerHeight + 7 * (cellSize + cellGap)

  // Month header text coordinates
  const monthHeaders = useMemo(() => {
    const headers: { label: string; x: number }[] = []
    const months = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"]
    let lastMonth = -1

    const firstDay = new Date(year, 0, 1)
    const startDayOfWeek = firstDay.getDay()

    for (let dayIdx = 0; dayIdx < 365; dayIdx += 7) {
      const d = new Date(year, 0, dayIdx + 1)
      const currentMonth = d.getMonth()
      if (currentMonth !== lastMonth) {
        const totalOffset = dayIdx + startDayOfWeek
        const colIdx = Math.floor(totalOffset / 7)
        headers.push({
          label: months[currentMonth],
          x: labelWidth + colIdx * (cellSize + cellGap),
        })
        lastMonth = currentMonth
      }
    }

    return headers
  }, [year])

  return (
    <div className="p-6 bg-card border border-border rounded-xl shadow-sm space-y-4 flex flex-col justify-between">
      {/* Title */}
      <div className="flex items-center justify-between">
        <div>
          <h3 className="text-xs md:text-sm font-semibold tracking-tight text-foreground">
            Calendar Heatmap Spends
          </h3>
          <p className="text-[10px] md:text-xs text-muted-foreground mt-0.5">
            Overview of variable outflows throughout the year.
          </p>
        </div>
      </div>

      {/* Grid Container (Scrollable on Mobile) */}
      <div className="relative overflow-x-auto w-full scrollbar-thin select-none py-1">
        <svg
          viewBox={`0 0 ${svgWidth} ${svgHeight}`}
          width={svgWidth}
          height={svgHeight}
          className="overflow-visible"
          aria-label={`Spending Heatmap Calendar for Year ${year}`}
          role="img"
        >
          {/* Month labels */}
          {monthHeaders.map((header, idx) => (
            <text
              key={idx}
              x={header.x}
              y={10}
              className="text-[8px] fill-muted-foreground font-semibold"
            >
              {header.label}
            </text>
          ))}

          {/* Weekday labels */}
          {["Mon", "Wed", "Fri"].map((day, idx) => {
            const rowIdx = idx * 2 + 1 // Mon = 1, Wed = 3, Fri = 5
            return (
              <text
                key={day}
                x={10}
                y={headerHeight + rowIdx * (cellSize + cellGap) + 8}
                className="text-[8px] fill-muted-foreground font-semibold text-right"
              >
                {day}
              </text>
            )
          })}

          {/* Heatmap Cell Rectangles */}
          {heatmapDays.map((day) => {
            const x = labelWidth + day.colIdx * (cellSize + cellGap)
            const y = headerHeight + day.rowIdx * (cellSize + cellGap)
            return (
              <rect
                key={day.dateStr}
                x={x}
                y={y}
                width={cellSize}
                height={cellSize}
                rx={1.5}
                className={cn("transition-colors duration-150 cursor-pointer", getShadeClass(day.amount))}
                onMouseEnter={(e) => handleMouseEnter(e, day)}
                onMouseLeave={handleMouseLeave}
              />
            )
          })}
        </svg>

        {/* Floating Tooltip */}
        {hovered && (
          <div
            className="absolute z-30 pointer-events-none p-2 bg-popover border border-border shadow-xl rounded-lg text-[10px] leading-normal text-popover-foreground transition-all duration-75 whitespace-nowrap"
            style={{
              left: `${tooltipPos.x}px`,
              top: `${tooltipPos.y - 45}px`,
              transform: "translateX(-50%)",
            }}
          >
            <div className="font-semibold">{hovered.dateLabel}</div>
            <div className="text-muted-foreground mt-0.5">
              Outflow:{" "}
              <span className="font-bold text-foreground">
                <MoneyDisplay amount={hovered.amount} />
              </span>
            </div>
          </div>
        )}
      </div>

      {/* Heatmap Legend Footer */}
      <div className="pt-2 border-t border-border/50 flex flex-wrap gap-4 items-center justify-between text-[10px] text-muted-foreground select-none">
        <span className="flex items-center gap-1.5 leading-normal">
          <Info className="w-3.5 h-3.5 text-muted-foreground/80 shrink-0" />
          Color intensity scales relative to your peak daily spend this year (
          <MoneyDisplay amount={maxSpend} />).
        </span>
        <div className="flex items-center gap-1.5">
          <span>Less</span>
          <div className="w-3.5 h-3.5 rounded bg-muted/40 border border-border/40" />
          <div className="w-3.5 h-3.5 rounded bg-emerald-100 dark:bg-emerald-950/30 border border-emerald-500/10" />
          <div className="w-3.5 h-3.5 rounded bg-emerald-300 dark:bg-emerald-800/60 border border-emerald-500/20" />
          <div className="w-3.5 h-3.5 rounded bg-emerald-500 dark:bg-emerald-600/80 border border-emerald-500/30" />
          <div className="w-3.5 h-3.5 rounded bg-emerald-700 dark:bg-emerald-400 border border-emerald-500/40" />
          <span>More</span>
        </div>
      </div>
    </div>
  )
}
