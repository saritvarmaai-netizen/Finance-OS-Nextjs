'use client'

import { cn } from '@/lib/utils'
import { TrendingUp, TrendingDown, Minus } from 'lucide-react'

interface GainDisplayProps {
  gain: number
  gainPct: number
  showIcon?: boolean
  showPercentage?: boolean
  size?: 'sm' | 'md' | 'lg'
  className?: string
}

export function GainDisplay({
  gain,
  gainPct,
  showIcon = true,
  showPercentage = true,
  size = 'md',
  className,
}: GainDisplayProps) {
  const isPositive = gain >= 0
  const isZero = gain === 0
  
  const sizes = {
    sm: { value: 'text-xs', pct: 'text-[10px]' },
    md: { value: 'text-sm', pct: 'text-xs' },
    lg: { value: 'text-base', pct: 'text-sm' },
  }
  
  const Icon = isZero ? Minus : isPositive ? TrendingUp : TrendingDown
  
  return (
    <div className={cn('flex items-center gap-1.5', className)}>
      {showIcon && (
        <Icon
          className={cn(
            'w-3 h-3',
            isZero ? 'text-[var(--text3)]' : isPositive ? 'text-[var(--green)]' : 'text-[var(--red)]'
          )}
        />
      )}
      <span
        className={cn(
          'font-mono font-medium',
          sizes[size].value,
          isZero ? 'text-[var(--text3)]' : isPositive ? 'text-[var(--green)]' : 'text-[var(--red)]'
        )}
      >
        {isPositive && gain !== 0 ? '+' : ''}₹{Math.abs(gain).toLocaleString('en-IN')}
      </span>
      {showPercentage && (
        <span
          className={cn(
            'font-mono',
            sizes[size].pct,
            isZero ? 'text-[var(--text3)]' : isPositive ? 'text-[var(--green)]' : 'text-[var(--red)]'
          )}
        >
          ({isPositive && gain !== 0 ? '+' : ''}{gainPct.toFixed(2)}%)
        </span>
      )}
    </div>
  )
}

// Simple positive/negative indicator
interface GainIndicatorProps {
  value: number
  className?: string
}

export function GainIndicator({ value, className }: GainIndicatorProps) {
  const isPositive = value >= 0
  
  return (
    <span
      className={cn(
        'text-sm font-mono',
        isPositive ? 'text-[var(--green)]' : 'text-[var(--red)]',
        className
      )}
    >
      {isPositive ? '▲' : '▼'} ₹{Math.abs(value).toLocaleString('en-IN')}
    </span>
  )
}
