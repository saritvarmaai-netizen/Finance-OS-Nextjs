'use client'

import { cn } from '@/lib/utils'

interface ProgressBarProps {
  value: number
  max?: number
  color?: string
  showLabel?: boolean
  size?: 'sm' | 'md' | 'lg'
  className?: string
}

export function ProgressBar({
  value,
  max = 100,
  color = 'var(--gold)',
  showLabel = false,
  size = 'md',
  className,
}: ProgressBarProps) {
  const percentage = Math.min(100, (value / max) * 100)
  
  const heights = {
    sm: '4px',
    md: '6px',
    lg: '8px',
  }
  
  return (
    <div className={cn('w-full', className)}>
      <div
        className="progress-bar"
        style={{ height: heights[size] }}
      >
        <div
          className="progress-bar-fill"
          style={{
            width: `${percentage}%`,
            backgroundColor: color,
          }}
        />
      </div>
      {showLabel && (
        <div className="flex justify-between mt-1 text-xs text-[var(--text3)]">
          <span>{percentage.toFixed(1)}%</span>
          <span>{value.toLocaleString('en-IN')} / {max.toLocaleString('en-IN')}</span>
        </div>
      )}
    </div>
  )
}

// Usage indicator for limits (like LTCG)
interface UsageBarProps {
  used: number
  limit: number
  label?: string
  color?: string
}

export function UsageBar({ used, limit, label, color }: UsageBarProps) {
  const percentage = (used / limit) * 100
  const remaining = Math.max(0, limit - used)
  
  const getBarColor = () => {
    if (percentage >= 100) return 'var(--red)'
    if (percentage >= 80) return 'var(--amber)'
    return color || 'var(--green)'
  }
  
  return (
    <div className="space-y-2">
      {label && (
        <div className="flex justify-between text-xs">
          <span className="text-[var(--text2)]">{label}</span>
          <span className="text-[var(--text3)]">
            {percentage.toFixed(1)}% used
          </span>
        </div>
      )}
      <ProgressBar value={used} max={limit} color={getBarColor()} />
      <div className="flex justify-between text-xs text-[var(--text3)]">
        <span>₹{used.toLocaleString('en-IN')} used</span>
        <span>₹{remaining.toLocaleString('en-IN')} remaining</span>
      </div>
    </div>
  )
}
