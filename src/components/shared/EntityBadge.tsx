'use client'

import { Entity, ENTITY_MAP } from '@/types'
import { cn } from '@/lib/utils'

interface EntityBadgeProps {
  entity: Entity
  className?: string
  showDot?: boolean
}

export function EntityBadge({ entity, className, showDot = true }: EntityBadgeProps) {
  const info = ENTITY_MAP[entity]
  
  return (
    <span
      className={cn(
        'badge',
        entity === 'personal' && 'badge-personal',
        entity === 'huf' && 'badge-huf',
        entity === 'firm' && 'badge-firm',
        className
      )}
    >
      {showDot && (
        <span
          className="w-2 h-2 rounded-full"
          style={{ backgroundColor: info.color }}
        />
      )}
      {info.label}
    </span>
  )
}

// Select all button for entity filters
interface EntitySelectProps {
  value: Entity | 'all'
  onChange: (value: Entity | 'all') => void
}

export function EntitySelect({ value, onChange }: EntitySelectProps) {
  const options: Array<{ key: Entity | 'all'; label: string }> = [
    { key: 'all', label: 'All' },
    { key: 'personal', label: 'Self' },
    { key: 'huf', label: 'HUF' },
    { key: 'firm', label: 'Firm' },
  ]
  
  return (
    <div className="flex gap-1 p-1 bg-[var(--surface2)] rounded-lg">
      {options.map((opt) => (
        <button
          key={opt.key}
          onClick={() => onChange(opt.key)}
          className={cn(
            'px-3 py-1.5 text-xs font-medium rounded-md transition-all',
            value === opt.key
              ? 'bg-[var(--gold)] text-black'
              : 'text-[var(--text2)] hover:text-[var(--text)]'
          )}
        >
          {opt.label}
        </button>
      ))}
    </div>
  )
}
