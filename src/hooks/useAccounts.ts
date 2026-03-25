'use client'

import { useState, useEffect, useCallback } from 'react'
import type { AccountWithStats, AccountFormData, ApiResponse, Entity } from '@/types'

interface UseAccountsReturn {
  data: AccountWithStats[]
  loading: boolean
  error: string | null
  refetch: () => Promise<void>
  createAccount: (data: AccountFormData) => Promise<AccountWithStats | null>
  updateAccount: (id: string, data: Partial<AccountFormData>) => Promise<AccountWithStats | null>
  deleteAccount: (id: string) => Promise<boolean>
}

export function useAccounts(): UseAccountsReturn {
  const [data, setData] = useState<AccountWithStats[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)

  const fetchData = useCallback(async () => {
    try {
      setLoading(true)
      setError(null)
      const response = await fetch('/api/accounts')
      const result: ApiResponse<AccountWithStats[]> = await response.json()
      
      if (result.error) {
        setError(result.error)
      } else if (result.data) {
        setData(result.data)
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to fetch accounts')
    } finally {
      setLoading(false)
    }
  }, [])

  const createAccount = useCallback(async (accountData: AccountFormData): Promise<AccountWithStats | null> => {
    try {
      setError(null)
      const response = await fetch('/api/accounts', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(accountData),
      })
      const result: ApiResponse<AccountWithStats> = await response.json()
      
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
      const message = err instanceof Error ? err.message : 'Failed to create account'
      setError(message)
      return null
    }
  }, [fetchData])

  const updateAccount = useCallback(async (id: string, accountData: Partial<AccountFormData>): Promise<AccountWithStats | null> => {
    try {
      setError(null)
      const response = await fetch(`/api/accounts/${id}`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(accountData),
      })
      const result: ApiResponse<AccountWithStats> = await response.json()
      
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
      const message = err instanceof Error ? err.message : 'Failed to update account'
      setError(message)
      return null
    }
  }, [fetchData])

  const deleteAccount = useCallback(async (id: string): Promise<boolean> => {
    try {
      setError(null)
      const response = await fetch(`/api/accounts/${id}`, {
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
      const message = err instanceof Error ? err.message : 'Failed to delete account'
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
    createAccount,
    updateAccount,
    deleteAccount,
  }
}
