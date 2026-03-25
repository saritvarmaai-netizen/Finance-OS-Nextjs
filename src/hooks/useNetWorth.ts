'use client'

import { useState, useEffect, useCallback } from 'react'
import type { NetWorthData, ApiResponse } from '@/types'

interface UseNetWorthReturn {
  data: NetWorthData | null
  loading: boolean
  error: string | null
  refetch: () => Promise<void>
}

export function useNetWorth(): UseNetWorthReturn {
  const [data, setData] = useState<NetWorthData | null>(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)

  const fetchData = useCallback(async () => {
    try {
      setLoading(true)
      setError(null)
      const response = await fetch('/api/net-worth')
      const result: ApiResponse<NetWorthData> = await response.json()
      
      if (result.error) {
        setError(result.error)
      } else if (result.data) {
        setData(result.data)
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to calculate net worth')
    } finally {
      setLoading(false)
    }
  }, [])

  useEffect(() => {
    fetchData()
  }, [fetchData])

  return {
    data,
    loading,
    error,
    refetch: fetchData,
  }
}
