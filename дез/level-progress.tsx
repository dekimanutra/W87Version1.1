"use client"

import { motion } from "framer-motion"
import { getLevelColor } from "@/lib/xp"

interface LevelProgressProps {
  level: number
  progress: number
  currentXp: number
  xpToNext: number
  className?: string
}

export function LevelProgress({
  level,
  progress,
  currentXp,
  xpToNext,
  className = "",
}: LevelProgressProps) {
  const color = getLevelColor(level)
  const glow =
    level >= 80
      ? `0 0 12px ${color}, 0 0 28px ${color}, 0 0 48px rgba(255, 68, 68, 0.35)`
      : `0 0 8px ${color}`

  return (
    <div className={`w-full ${className}`}>
      <div className="flex items-center justify-between mb-2">
        <span className="text-sm font-semibold" style={{ color }}>
          Level {level}
        </span>
        <span className="text-xs text-muted-foreground">
          {currentXp} / {xpToNext}
        </span>
      </div>
      <div className="rounded-3xl border border-white/10 bg-white/5 p-1 backdrop-blur-xl">
        <div className="h-1.5 w-full overflow-hidden rounded-full bg-white/5">
          <motion.div
            className="h-full rounded-full"
            initial={{ width: 0 }}
            animate={{ width: `${progress}%` }}
            transition={{ duration: 1, ease: "easeOut" }}
            style={{
              width: `${progress}%`,
              background: color,
              boxShadow: glow,
              transition: "width 0.8s ease-out, background-color 0.3s ease",
            }}
          />
        </div>
      </div>
    </div>
  )
}
