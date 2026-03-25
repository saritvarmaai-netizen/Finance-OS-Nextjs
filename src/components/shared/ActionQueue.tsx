'use client'

import { ActionQueueItem } from '@/types'
import { cn } from '@/lib/utils'

interface ActionQueueProps {
  items: ActionQueueItem[]
  className?: string
}

export function ActionQueue({ items, className }: ActionQueueProps) {
  if (items.length === 0) {
    return (
      <div className="card p-6 text-center text-[var(--text3)]">
        <p>All caught up! No pending actions.</p>
      </div>
    )
  }
  
  return (
    <div className={cn('space-y-3', className)}>
      {items.map((item) => (
        <div
          key={item.id}
          className={cn(
            'card p-4 flex items-start gap-3 cursor-pointer hover:border-[var(--gold)]',
            item.priority === 'HIGH' && 'border-l-2 border-l-[var(--red)]',
            item.priority === 'MEDIUM' && 'border-l-2 border-l-[var(--amber)]',
            item.priority === 'LOW' && 'border-l-2 border-l-[var(--blue)]',
            item.priority === 'OPPORTUNITY' && 'border-l-2 border-l-[var(--gold)]'
          )}
        >
          <span className="text-xl">{item.icon}</span>
          <div className="flex-1 min-w-0">
            <div className="flex items-center gap-2">
              <h4 className="text-sm font-medium text-[var(--text)]">{item.title}</h4>
              <PriorityBadge priority={item.priority} />
            </div>
            <p className="text-xs text-[var(--text3)] mt-0.5 line-clamp-1">
              {item.description}
            </p>
            <div className="flex items-center gap-4 mt-2">
              <span className="text-xs text-[var(--text2)]">
                <span className="text-[var(--gold)]">Impact:</span> {item.impact}
              </span>
              <span className="text-xs text-[var(--text3)]">
                ⏰ {item.deadline}
              </span>
            </div>
          </div>
        </div>
      ))}
    </div>
  )
}

function PriorityBadge({ priority }: { priority: string }) {
  const styles: Record<string, string> = {
    HIGH: 'bg-[rgba(244,63,94,0.15)] text-[var(--red)]',
    MEDIUM: 'bg-[rgba(251,191,36,0.15)] text-[var(--amber)]',
    LOW: 'bg-[rgba(56,189,248,0.15)] text-[var(--blue)]',
    OPPORTUNITY: 'bg-[rgba(240,165,0,0.15)] text-[var(--gold)]',
  }
  
  return (
    <span className={cn('badge text-[9px]', styles[priority] || styles.LOW)}>
      {priority}
    </span>
  )
}
