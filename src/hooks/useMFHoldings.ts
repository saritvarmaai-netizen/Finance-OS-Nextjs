'use client'

import { useState, useEffect, useCallback } from 'react'
import type { MFHolding, MFFormData, ApiResponse } from '@/types'

interface NAVRefreshResult {
  schemeCode: string
  fundName: string
  oldNAV: number
  newNAV: number
  status: 'success' | 'failed'
  error?: string
}

interface UseMFHoldingsReturn {
  data: MFHolding[]
  loading: boolean
  error: string | null
  refetch: () => Promise<void>
  createHolding: (data: MFFormData) => Promise<MFHolding | null>
  updateHolding: (id: string, data: Partial<MFFormData & { xirr?: number }>) => Promise<MFHolding | null>
  deleteHolding: (id: string) => Promise<boolean>
  refreshNAV: () => Promise<{ updated: number; total: number; results: NAVRefreshResult[] } | null>
}

export function useMFHoldings(): UseMFHoldingsReturn {
  const [data, setData] = useState<MFHolding[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)

  const fetchData = useCallback(async () => {
    try {
      setLoading(true)
      setError(null)
      const response = await fetch('/api/mf-holdings')
      const result: ApiResponse<MFHolding[]> = await response.json()
      
      if (result.error) {
        setError(result.error)
      } else if (result.data) {
        setData(result.data)
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to fetch MF holdings')
    } finally {
      setLoading(false)
    }
  }, [])

  const createHolding = useCallback(async (holdingData: MFFormData): Promise<MFHolding | null> => {
    try {
      setError(null)
      const response = await fetch('/api/mf-holdings', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(holdingData),
      })
      const result: ApiResponse<MFHolding> = await response.json()
      
      if (result.error) {
        setError(result.error)
        return null
      }
      
      if (result.data) {
        await fetchData()
        return result.data
      }
      return null
    } catch (err) {
      const message = err instanceof Error ? err.message : 'Failed to create MF holding'
      setError(message)
      return null
    }
  }, [fetchData])

  const updateHolding = useCallback(async (id: string, holdingData: Partial<MFFormData & { xirr?: number }>): Promise<MFHolding | null> => {
    try {
      setError(null)
      const response = await fetch(`/api/mf-holdings/${id}`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(holdingData),
      })
      const result: ApiResponse<MFHolding> = await response.json()
      
      if (result.error) {
        setError(result.error)
        return null
      }
      
      if (result.data) {
        await fetchData()
        return result.data
      }
      return null
    } catch (err) {
      const message = err instanceof Error ? err.message : 'Failed to update MF holding'
      setError(message)
      return null
    }
  }, [fetchData])

  const deleteHolding = useCallback(async (id: string): Promise<boolean> => {
    try {
      setError(null)
      const response = await fetch(`/api/mf-holdings/${id}`, {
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
      const message = err instanceof Error ? err.message : 'Failed to delete MF holding'
      setError(message)
      return false
    }
  }, [fetchData])

  const refreshNAV = useCallback(async (): Promise<{ updated: number; total: number; results: NAVRefreshResult[] } | null> => {
    try {
      setError(null)
      const response = await fetch('/api/mf-holdings/refresh-nav', {
        method: 'POST',
      })
      const result: ApiResponse<{ updated: number; total: number; results: NAVRefreshResult[] }> = await response.json()
      
      if (result.error) {
        setError(result.error)
        return null
      }
      
      if (result.data) {
        await fetchData()
        return result.data
      }
      return null
    } catch (err) {
      const message = err instanceof Error ? err.message : 'Failed to refresh NAV'
      setError(message)
      return null
    }
  }, [fetchData])

  useEffect(() => {
    fetchData()
  }, [fetchData])

  return {
    data,
    loading,
    error,
    refetch: fetchData,
    createHolding,
    updateHolding,
    deleteHolding,
    refreshNAV,
  }
}
