'use client'

import { useState, useEffect, useCallback } from 'react'
import type { LTCGRecord, ApiResponse, Entity } from '@/types'

interface UseLTCGRecordsOptions {
  fy?: string
  entity?: Entity
}

interface UseLTCGRecordsReturn {
  data: LTCGRecord[]
  loading: boolean
  error: string | null
  refetch: () => Promise<void>
  upsertRecord: (data: { fy: string; entity: Entity; booked?: number; limit?: number }) => Promise<LTCGRecord | null>
}

export function useLTCGRecords(options: UseLTCGRecordsOptions = {}): UseLTCGRecordsReturn {
  const [data, setData] = useState<LTCGRecord[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)

  const fetchData = useCallback(async () => {
    try {
      setLoading(true)
      setError(null)
      
      const params = new URLSearchParams()
      if (options.fy) params.set('fy', options.fy)
      if (options.entity) params.set('entity', options.entity)
      
      const url = `/api/ltcg-records${params.toString() ? `?${params.toString()}` : ''}`
      const response = await fetch(url)
      const result: ApiResponse<LTCGRecord[]> = await response.json()
      
      if (result.error) {
        setError(result.error)
      } else if (result.data) {
        setData(result.data)
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to fetch LTCG records')
    } finally {
      setLoading(false)
    }
  }, [options.fy, options.entity])

  const upsertRecord = useCallback(async (recordData: { fy: string; entity: Entity; booked?: number; limit?: number }): Promise<LTCGRecord | null> => {
    try {
      setError(null)
      const response = await fetch('/api/ltcg-records', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(recordData),
      })
      const result: ApiResponse<LTCGRecord> = await response.json()
      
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
      const message = err instanceof Error ? err.message : 'Failed to save LTCG record'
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
    upsertRecord,
  }
}
