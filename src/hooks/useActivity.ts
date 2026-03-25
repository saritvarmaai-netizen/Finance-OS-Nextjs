'use client'

import { useState, useEffect, useCallback } from 'react'
import type { ActivityLog, ActivityAction, ActivityCategory, ApiResponse } from '@/types'

interface UseActivityOptions {
  page?: number
  limit?: number
  category?: ActivityCategory
  action?: ActivityAction
}

interface UseActivityReturn {
  data: ActivityLog[]
  loading: boolean
  error: string | null
  total: number
  page: number
  refetch: () => Promise<void>
  createLog: (data: { action: ActivityAction; category: ActivityCategory; description: string; before?: unknown; after?: unknown; impact?: string }) => Promise<ActivityLog | null>
  clearLogs: () => Promise<boolean>
}

export function useActivity(options: UseActivityOptions = {}): UseActivityReturn {
  const [data, setData] = useState<ActivityLog[]>([])
  const [total, setTotal] = useState(0)
  const [page, setPage] = useState(options.page || 1)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)

  const fetchData = useCallback(async () => {
    try {
      setLoading(true)
      setError(null)
      
      const params = new URLSearchParams()
      if (options.page) params.set('page', options.page.toString())
      if (options.limit) params.set('limit', options.limit.toString())
      if (options.category) params.set('category', options.category)
      if (options.action) params.set('action', options.action)
      
      const url = `/api/activity${params.toString() ? `?${params.toString()}` : ''}`
      const response = await fetch(url)
      const result: ApiResponse<{ logs: ActivityLog[]; total: number; page: number; limit: number }> = await response.json()
      
      if (result.error) {
        setError(result.error)
      } else if (result.data) {
        setData(result.data.logs)
        setTotal(result.data.total)
        setPage(result.data.page)
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to fetch activity logs')
    } finally {
      setLoading(false)
    }
  }, [options.page, options.limit, options.category, options.action])

  const createLog = useCallback(async (logData: { action: ActivityAction; category: ActivityCategory; description: string; before?: unknown; after?: unknown; impact?: string }): Promise<ActivityLog | null> => {
    try {
      setError(null)
      const response = await fetch('/api/activity', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(logData),
      })
      const result: ApiResponse<ActivityLog> = await response.json()
      
      if (result.error) {
        setError(result.error)
        return null
      }
      
      return result.data || null
    } catch (err) {
      const message = err instanceof Error ? err.message : 'Failed to create activity log'
      setError(message)
      return null
    }
  }, [])

  const clearLogs = useCallback(async (): Promise<boolean> => {
    try {
      setError(null)
      const response = await fetch('/api/activity', {
        method: 'DELETE',
      })
      const result: ApiResponse<{ success: boolean }> = await response.json()
      
      if (result.error) {
        setError(result.error)
        return false
      }
      
      await fetchData()
      return true
    } catch (err) {
      const message = err instanceof Error ? err.message : 'Failed to clear activity logs'
      setError(message)
      return false
    }
  }, [fetchData])

  useEffect(() => {
    fetchData()
  }, [fetchData])

  return {
    data,
    loading,
    error,
    total,
    page,
    refetch: fetchData,
    createLog,
    clearLogs,
  }
}
