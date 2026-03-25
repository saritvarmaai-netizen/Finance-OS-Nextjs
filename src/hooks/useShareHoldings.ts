'use client'

import { useState, useEffect, useCallback } from 'react'
import type { ShareHolding, ShareFormData, ApiResponse } from '@/types'

interface UseShareHoldingsReturn {
  data: ShareHolding[]
  loading: boolean
  error: string | null
  refetch: () => Promise<void>
  createHolding: (data: ShareFormData) => Promise<ShareHolding | null>
  updateHolding: (id: string, data: Partial<ShareFormData>) => Promise<ShareHolding | null>
  deleteHolding: (id: string) => Promise<boolean>
}

export function useShareHoldings(): UseShareHoldingsReturn {
  const [data, setData] = useState<ShareHolding[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)

  const fetchData = useCallback(async () => {
    try {
      setLoading(true)
      setError(null)
      const response = await fetch('/api/share-holdings')
      const result: ApiResponse<ShareHolding[]> = await response.json()
      
      if (result.error) {
        setError(result.error)
      } else if (result.data) {
        setData(result.data)
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to fetch share holdings')
    } finally {
      setLoading(false)
    }
  }, [])

  const createHolding = useCallback(async (holdingData: ShareFormData): Promise<ShareHolding | null> => {
    try {
      setError(null)
      const response = await fetch('/api/share-holdings', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(holdingData),
      })
      const result: ApiResponse<ShareHolding> = await response.json()
      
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
      const message = err instanceof Error ? err.message : 'Failed to create share holding'
      setError(message)
      return null
    }
  }, [fetchData])

  const updateHolding = useCallback(async (id: string, holdingData: Partial<ShareFormData>): Promise<ShareHolding | null> => {
    try {
      setError(null)
      const response = await fetch(`/api/share-holdings/${id}`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(holdingData),
      })
      const result: ApiResponse<ShareHolding> = await response.json()
      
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
      const message = err instanceof Error ? err.message : 'Failed to update share holding'
      setError(message)
      return null
    }
  }, [fetchData])

  const deleteHolding = useCallback(async (id: string): Promise<boolean> => {
    try {
      setError(null)
      const response = await fetch(`/api/share-holdings/${id}`, {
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
      const message = err instanceof Error ? err.message : 'Failed to delete share holding'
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
    createHolding,
    updateHolding,
    deleteHolding,
  }
}
