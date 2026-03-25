'use client'

import { useState, useEffect, useCallback } from 'react'
import type { Transaction, TransactionFormData, ApiResponse, Entity, TransactionCategory } from '@/types'

interface UseTransactionsOptions {
  accountId?: string
  entity?: Entity
  category?: TransactionCategory
  limit?: number
}

interface UseTransactionsReturn {
  data: Transaction[]
  loading: boolean
  error: string | null
  refetch: () => Promise<void>
  createTransaction: (data: TransactionFormData) => Promise<Transaction | null>
  updateTransaction: (id: string, data: Partial<TransactionFormData>) => Promise<Transaction | null>
  deleteTransaction: (id: string) => Promise<boolean>
}

export function useTransactions(options: UseTransactionsOptions = {}): UseTransactionsReturn {
  const [data, setData] = useState<Transaction[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)

  const fetchData = useCallback(async () => {
    try {
      setLoading(true)
      setError(null)
      
      const params = new URLSearchParams()
      if (options.accountId) params.set('accountId', options.accountId)
      if (options.entity) params.set('entity', options.entity)
      if (options.category) params.set('category', options.category)
      if (options.limit) params.set('limit', options.limit.toString())
      
      const url = `/api/transactions${params.toString() ? `?${params.toString()}` : ''}`
      const response = await fetch(url)
      const result: ApiResponse<Transaction[]> = await response.json()
      
      if (result.error) {
        setError(result.error)
      } else if (result.data) {
        setData(result.data)
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to fetch transactions')
    } finally {
      setLoading(false)
    }
  }, [options.accountId, options.entity, options.category, options.limit])

  const createTransaction = useCallback(async (txData: TransactionFormData): Promise<Transaction | null> => {
    try {
      setError(null)
      const response = await fetch('/api/transactions', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(txData),
      })
      const result: ApiResponse<Transaction> = await response.json()
      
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
      const message = err instanceof Error ? err.message : 'Failed to create transaction'
      setError(message)
      return null
    }
  }, [fetchData])

  const updateTransaction = useCallback(async (id: string, txData: Partial<TransactionFormData>): Promise<Transaction | null> => {
    try {
      setError(null)
      const response = await fetch(`/api/transactions/${id}`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(txData),
      })
      const result: ApiResponse<Transaction> = await response.json()
      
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
      const message = err instanceof Error ? err.message : 'Failed to update transaction'
      setError(message)
      return null
    }
  }, [fetchData])

  const deleteTransaction = useCallback(async (id: string): Promise<boolean> => {
    try {
      setError(null)
      const response = await fetch(`/api/transactions/${id}`, {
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
      const message = err instanceof Error ? err.message : 'Failed to delete transaction'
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
    createTransaction,
    updateTransaction,
    deleteTransaction,
  }
}
