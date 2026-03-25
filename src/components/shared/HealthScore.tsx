'use client'

import { cn } from '@/lib/utils'

interface HealthScoreProps {
  score: number
  label?: string
  size?: 'sm' | 'md' | 'lg'
  className?: string
}

export function HealthScore({ score, label, size = 'md', className }: HealthScoreProps) {
  const radius = size === 'sm' ? 36 : size === 'md' ? 48 : 60
  const strokeWidth = size === 'sm' ? 4 : size === 'md' ? 6 : 8
  const normalizedRadius = radius - strokeWidth / 2
  const circumference = normalizedRadius * 2 * Math.PI
  const strokeDashoffset = circumference - (score / 100) * circumference
  
  const getColor = () => {
    if (score >= 75) return 'var(--green)'
    if (score >= 50) return 'var(--amber)'
    return 'var(--red)'
  }
  
  const sizes = {
    sm: { container: 'w-24 h-24', text: 'text-lg' },
    md: { container: 'w-32 h-32', text: 'text-2xl' },
    lg: { container: 'w-40 h-40', text: 'text-3xl' },
  }
  
  return (
    <div className={cn('flex flex-col items-center', className)}>
      <div className={cn('relative', sizes[size].container)}>
        <svg
          height={radius * 2}
          width={radius * 2}
          className="transform -rotate-90"
        >
          {/* Background circle */}
          <circle
            stroke="var(--surface3)"
            fill="transparent"
            strokeWidth={strokeWidth}
            r={normalizedRadius}
            cx={radius}
            cy={radius}
          />
          {/* Progress circle */}
          <circle
            stroke={getColor()}
            fill="transparent"
            strokeWidth={strokeWidth}
            strokeDasharray={`${circumference} ${circumference}`}
            style={{ strokeDashoffset }}
            strokeLinecap="round"
            r={normalizedRadius}
            cx={radius}
            cy={radius}
            className="transition-all duration-500"
          />
        </svg>
        
        {/* Score text */}
        <div className="absolute inset-0 flex items-center justify-center">
          <span className={cn('font-bold font-mono', sizes[size].text, `text-[${getColor()}]`)}
            style={{ color: getColor() }}>
            {score}
          </span>
        </div>
      </div>
      
      {label && (
        <span className="text-xs text-[var(--text2)] mt-2">{label}</span>
      )}
    </div>
  )
}

// Inline mini score
interface MiniScoreProps {
  score: number
  label: string
}

export function MiniScore({ score, label }: MiniScoreProps) {
  const getColor = () => {
    if (score >= 75) return 'var(--green)'
    if (score >= 50) return 'var(--amber)'
    return 'var(--red)'
  }
  
  return (
    <div className="flex items-center gap-2">
      <div
        className="w-8 h-8 rounded-lg flex items-center justify-center font-bold text-sm font-mono"
        style={{ backgroundColor: `${getColor()}20`, color: getColor() }}
      >
        {score}
      </div>
      <span className="text-xs text-[var(--text2)]">{label}</span>
    </div>
  )
}
