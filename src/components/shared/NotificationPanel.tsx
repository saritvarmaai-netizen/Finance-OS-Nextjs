'use client'

import { useState, useEffect, useRef } from 'react'
import Link from 'next/link'
import { Bell, X, RefreshCw, Settings, ExternalLink } from 'lucide-react'
import { cn } from '@/lib/utils'
import type { Notification, NotificationType, NotificationPriority } from '@/types'

// Notification metadata
const NOTIFICATION_META: Record<string, { 
  icon: string; 
  color: string; 
  bgColor: string;
  label: string;
}> = {
  fd_maturity: { icon: '🏦', color: 'var(--gold)', bgColor: 'rgba(240,165,0,0.15)', label: 'FD Maturity' },
  advance_tax: { icon: '🧾', color: 'var(--red)', bgColor: 'rgba(244,63,94,0.15)', label: 'Advance Tax' },
  ltcg_threshold: { icon: '📈', color: 'var(--green)', bgColor: 'rgba(34,197,94,0.15)', label: 'LTCG Alert' },
  idle_cash: { icon: '💰', color: 'var(--blue)', bgColor: 'rgba(56,189,248,0.15)', label: 'Idle Cash' },
  system: { icon: '⚙️', color: 'var(--amber)', bgColor: 'rgba(251,191,36,0.15)', label: 'System' }
}

const PRIORITY_COLORS: Record<string, string> = {
  high: 'var(--red)',
  medium: 'var(--amber)',
  low: 'var(--text2)'
}

interface NotificationPanelProps {
  notifications: Notification[]
  unreadCount: number
  loading?: boolean
  onRefresh: () => void
}

function TimeAgo({ date }: { date: Date | string }) {
  const timeAgo = useState(() => {
    const now = new Date()
    const then = new Date(date)
    const seconds = Math.floor((now.getTime() - then.getTime()) / 1000)
    
    if (seconds < 60) return 'Just now'
    if (seconds < 3600) return `${Math.floor(seconds / 60)}m ago`
    if (seconds < 86400) return `${Math.floor(seconds / 3600)}h ago`
    if (seconds < 604800) return `${Math.floor(seconds / 86400)}d ago`
    return then.toLocaleDateString('en-IN', { day: 'numeric', month: 'short' })
  })[0]

  return <span className="text-[10px] text-[var(--text3)]">{timeAgo}</span>
}

export function NotificationPanel({
  notifications,
  unreadCount,
  loading = false,
  onRefresh
}: NotificationPanelProps) {
  const [isOpen, setIsOpen] = useState(false)
  const panelRef = useRef<HTMLDivElement>(null)
  const buttonRef = useRef<HTMLButtonElement>(null)

  // Close on outside click
  useEffect(() => {
    function handleClickOutside(event: MouseEvent) {
      if (
        panelRef.current && 
        buttonRef.current && 
        !panelRef.current.contains(event.target as Node) && 
        !buttonRef.current.contains(event.target as Node)
      ) {
        setIsOpen(false)
      }
    }

    document.addEventListener('mousedown', handleClickOutside)
    return () => document.removeEventListener('mousedown', handleClickOutside)
  }, [])

  // Close on escape key
  useEffect(() => {
    function handleEscape(event: KeyboardEvent) {
      if (event.key === 'Escape') {
        setIsOpen(false)
      }
    }

    document.addEventListener('keydown', handleEscape)
    return () => document.removeEventListener('keydown', handleEscape)
  }, [])

  return (
    <div className="relative">
      {/* Bell Button */}
      <button
        ref={buttonRef}
        onClick={() => setIsOpen(!isOpen)}
        className={cn(
          'relative p-2 rounded-lg transition-all',
          isOpen 
            ? 'bg-[var(--surface2)] text-[var(--gold)]' 
            : 'hover:bg-[var(--surface2)] text-[var(--text2)] hover:text-[var(--text)]'
        )}
      >
        <Bell className="w-4 h-4" />
        {unreadCount > 0 && (
          <span className="absolute -top-1 -right-1 min-w-[18px] h-[18px] flex items-center justify-center bg-[var(--red)] text-white text-[10px] font-bold rounded-full px-1">
            {unreadCount > 99 ? '99+' : unreadCount}
          </span>
        )}
      </button>

      {/* Dropdown Panel */}
      {isOpen && (
        <div
          ref={panelRef}
          className="absolute bottom-full right-0 mb-2 w-80 sm:w-96 bg-[var(--surface)] border border-[var(--border)] rounded-xl shadow-2xl overflow-hidden animate-in fade-in slide-in-from-bottom-2 duration-200"
        >
          {/* Header */}
          <div className="flex items-center justify-between p-3 border-b border-[var(--border)]">
            <div className="flex items-center gap-2">
              <h3 className="font-medium text-[var(--text)]">Alerts</h3>
              {unreadCount > 0 && (
                <span className="badge bg-[var(--red)] text-white text-[10px]">
                  {unreadCount} new
                </span>
              )}
            </div>
            <button
              onClick={onRefresh}
              disabled={loading}
              className="p-1.5 rounded-lg hover:bg-[var(--surface2)] text-[var(--text2)] hover:text-[var(--text)] transition-colors"
              title="Refresh"
            >
              <RefreshCw className={cn('w-3.5 h-3.5', loading && 'animate-spin')} />
            </button>
          </div>

          {/* Notifications List */}
          <div className="max-h-80 overflow-y-auto">
            {loading ? (
              <div className="flex items-center justify-center py-8">
                <RefreshCw className="w-5 h-5 animate-spin text-[var(--gold)]" />
              </div>
            ) : notifications.length === 0 ? (
              <div className="flex flex-col items-center justify-center py-8 px-4">
                <span className="text-3xl mb-2">🔔</span>
                <p className="text-sm text-[var(--text2)]">No alerts</p>
                <p className="text-xs text-[var(--text3)]">You're all caught up!</p>
              </div>
            ) : (
              <div className="divide-y divide-[var(--border)]">
                {notifications.map((notification) => {
                  const meta = NOTIFICATION_META[notification.type as string] || NOTIFICATION_META.system
                  const priorityColor = PRIORITY_COLORS[notification.priority as string] || PRIORITY_COLORS.low
                  
                  return (
                    <div
                      key={notification.id}
                      className="p-3 hover:bg-[var(--surface2)] transition-colors cursor-pointer"
                    >
                      <div className="flex items-start gap-3">
                        {/* Icon */}
                        <div 
                          className="w-8 h-8 rounded-lg flex items-center justify-center flex-shrink-0"
                          style={{ backgroundColor: meta.bgColor }}
                        >
                          <span className="text-sm">{meta.icon}</span>
                        </div>

                        {/* Content */}
                        <div className="flex-1 min-w-0">
                          <div className="flex items-start justify-between gap-2">
                            <div className="flex items-center gap-2">
                              <p className="text-sm text-[var(--text)] font-medium">
                                {notification.title}
                              </p>
                              <div 
                                className="w-1.5 h-1.5 rounded-full flex-shrink-0"
                                style={{ backgroundColor: priorityColor }}
                              />
                            </div>
                          </div>
                          
                          <p className="text-xs text-[var(--text3)] mt-0.5 line-clamp-2">
                            {notification.message}
                          </p>

                          <div className="flex items-center justify-between mt-2">
                            <TimeAgo date={notification.createdAt} />
                            
                            {notification.linkTo && (
                              <Link
                                href={notification.linkTo}
                                onClick={() => setIsOpen(false)}
                                className="flex items-center gap-1 text-[10px] text-[var(--gold)] hover:underline"
                              >
                                View <ExternalLink className="w-2.5 h-2.5" />
                              </Link>
                            )}
                          </div>
                        </div>
                      </div>
                    </div>
                  )
                })}
              </div>
            )}
          </div>

          {/* Footer */}
          <div className="p-2 border-t border-[var(--border)] bg-[var(--surface2)]">
            <Link
              href="/settings"
              onClick={() => setIsOpen(false)}
              className="flex items-center justify-center gap-2 w-full py-1.5 text-xs text-[var(--text2)] hover:text-[var(--text)] transition-colors"
            >
              <Settings className="w-3 h-3" />
              Alert Settings
            </Link>
          </div>
        </div>
      )}
    </div>
  )
}
