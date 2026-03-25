'use client'

import { useState, useEffect, useCallback } from 'react'
import type { Notification } from '@/types'

interface UseNotificationsReturn {
  notifications: Notification[]
  unreadCount: number
  loading: boolean
  error: string | null
  refetch: () => Promise<void>
}

export function useNotifications(): UseNotificationsReturn {
  const [notifications, setNotifications] = useState<Notification[]>([])
  const [unreadCount, setUnreadCount] = useState(0)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)

  const fetchNotifications = useCallback(async () => {
    try {
      setError(null)
      setLoading(true)
      const response = await fetch('/api/notifications')
      const data = await response.json()
      
      if (response.ok) {
        setNotifications(data.data || [])
        setUnreadCount(data.unreadCount || 0)
      } else {
        setError(data.error || 'Failed to fetch notifications')
      }
    } catch (err) {
      setError('Failed to fetch notifications')
      console.error('Error fetching notifications:', err)
    } finally {
      setLoading(false)
    }
  }, [])

  useEffect(() => {
    fetchNotifications()
    // Refresh every 5 minutes
    const interval = setInterval(fetchNotifications, 5 * 60 * 1000)
    return () => clearInterval(interval)
  }, [fetchNotifications])

  return {
    notifications,
    unreadCount,
    loading,
    error,
    refetch: fetchNotifications
  }
}

// Notification type metadata
export const NOTIFICATION_META: Record<string, { 
  icon: string; 
  color: string; 
  bgColor: string;
  label: string;
}> = {
  fd_maturity: {
    icon: '🏦',
    color: 'var(--gold)',
    bgColor: 'rgba(240,165,0,0.15)',
    label: 'FD Maturity'
  },
  advance_tax: {
    icon: '🧾',
    color: 'var(--red)',
    bgColor: 'rgba(244,63,94,0.15)',
    label: 'Advance Tax'
  },
  ltcg_threshold: {
    icon: '📈',
    color: 'var(--green)',
    bgColor: 'rgba(34,197,94,0.15)',
    label: 'LTCG Alert'
  },
  idle_cash: {
    icon: '💰',
    color: 'var(--blue)',
    bgColor: 'rgba(56,189,248,0.15)',
    label: 'Idle Cash'
  },
  system: {
    icon: '⚙️',
    color: 'var(--amber)',
    bgColor: 'rgba(251,191,36,0.15)',
    label: 'System'
  }
}
