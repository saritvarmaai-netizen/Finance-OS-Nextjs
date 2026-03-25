'use client'

import { cn } from '@/lib/utils'
import { LucideIcon } from 'lucide-react'

interface StatBoxProps {
  label: string
  value: string | number
  subtitle?: string
  icon?: LucideIcon | string
  iconEmoji?: string
  trend?: 'up' | 'down' | 'neutral'
  trendValue?: string
  className?: string
  valueColor?: string
  onClick?: () => void
}

export function StatBox({
  label,
  value,
  subtitle,
  icon: Icon,
  iconEmoji,
  trend,
  trendValue,
  className,
  valueColor,
  onClick,
}: StatBoxProps) {
  return (
    <div
      className={cn(
        'card p-4',
        onClick && 'cursor-pointer hover:border-[var(--gold)]',
        className
      )}
      onClick={onClick}
    >
      <div className="flex items-start justify-between mb-2">
        <span className="section-label">{label}</span>
        {(Icon || iconEmoji) && (
          <div className="w-8 h-8 rounded-lg bg-[var(--surface2)] flex items-center justify-center">
            {Icon ? <Icon className="w-4 h-4 text-[var(--text2)]" /> : <span>{iconEmoji}</span>}
          </div>
        )}
      </div>
      
      <div
        className={cn(
          'text-2xl font-bold font-playfair',
          valueColor || 'text-[var(--gold)]'
        )}
      >
        {value}
      </div>
      
      {(subtitle || trend) && (
        <div className="flex items-center gap-2 mt-1">
          {trend && (
            <span
              className={cn(
                'text-xs font-medium',
                trend === 'up' && 'text-[var(--green)]',
                trend === 'down' && 'text-[var(--red)]',
                trend === 'neutral' && 'text-[var(--text2)]'
              )}
            >
              {trend === 'up' ? '↑' : trend === 'down' ? '↓' : '→'} {trendValue}
            </span>
          )}
          {subtitle && (
            <span className="text-xs text-[var(--text3)]">{subtitle}</span>
          )}
        </div>
      )}
    </div>
  )
}

// Compact stat for inline use
interface MiniStatProps {
  label: string
  value: string | number
  color?: string
}

export function MiniStat({ label, value, color }: MiniStatProps) {
  return (
    <div className="text-center">
      <div className={cn('text-lg font-bold font-playfair', color || 'text-[var(--text)]')}>
        {value}
      </div>
      <div className="text-[10px] text-[var(--text3)] uppercase tracking-wide">{label}</div>
    </div>
  )
}
