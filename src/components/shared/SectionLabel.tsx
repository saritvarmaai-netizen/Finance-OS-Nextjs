'use client'

import { cn } from '@/lib/utils'

interface SectionLabelProps {
  children: React.ReactNode
  className?: string
  badge?: string | number
  badgeColor?: string
}

export function SectionLabel({ children, className, badge, badgeColor }: SectionLabelProps) {
  return (
    <div className={cn('flex items-center gap-2', className)}>
      <span className="section-label">{children}</span>
      {badge !== undefined && (
        <span
          className={cn(
            'badge text-[9px]',
            badgeColor === 'red' && 'badge-red',
            badgeColor === 'green' && 'badge-green',
            badgeColor === 'amber' && 'badge-amber',
            badgeColor === 'gold' && 'badge-gold',
            badgeColor === 'blue' && 'badge-blue',
            !badgeColor && 'badge-blue'
          )}
        >
          {badge}
        </span>
      )}
    </div>
  )
}
