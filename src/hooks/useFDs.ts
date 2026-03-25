'use client'

import { useState, useEffect, useCallback } from 'react'
import type { FixedDeposit, FDFormData, ApiResponse } from '@/types'

interface UseFDsReturn {
  data: FixedDeposit[]
  loading: boolean
  error: string | null
  refetch: () => Promise<void>
  createFD: (data: FDFormData) => Promise<FixedDeposit | null>
  updateFD: (id: string, data: Partial<FDFormData & { status?: string }>) => Promise<FixedDeposit | null>
  deleteFD: (id: string) => Promise<boolean>
}

export function useFDs(): UseFDsReturn {
  const [data, setData] = useState<FixedDeposit[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)

  const fetchData = useCallback(async () => {
    try {
      setLoading(true)
      setError(null)
      const response = await fetch('/api/fixed-deposits')
      const result: ApiResponse<FixedDeposit[]> = await response.json()
      
      if (result.error) {
        setError(result.error)
      } else if (result.data) {
        setData(result.data)
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to fetch fixed deposits')
    } finally {
      setLoading(false)
    }
  }, [])

  const createFD = useCallback(async (fdData: FDFormData): Promise<FixedDeposit | null> => {
    try {
      setError(null)
      const response = await fetch('/api/fixed-deposits', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(fdData),
      })
      const result: ApiResponse<FixedDeposit> = await response.json()
      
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
      const message = err instanceof Error ? err.message : 'Failed to create fixed deposit'
      setError(message)
      return null
    }
  }, [fetchData])

  const updateFD = useCallback(async (id: string, fdData: Partial<FDFormData & { status?: string }>): Promise<FixedDeposit | null> => {
    try {
      setError(null)
      const response = await fetch(`/api/fixed-deposits/${id}`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(fdData),
      })
      const result: ApiResponse<FixedDeposit> = await response.json()
      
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
      const message = err instanceof Error ? err.message : 'Failed to update fixed deposit'
      setError(message)
      return null
    }
  }, [fetchData])

  const deleteFD = useCallback(async (id: string): Promise<boolean> => {
    try {
      setError(null)
      const response = await fetch(`/api/fixed-deposits/${id}`, {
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
      const message = err instanceof Error ? err.message : 'Failed to delete fixed deposit'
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
    refetch: fetchData,
    createFD,
    updateFD,
    deleteFD,
  }
}
