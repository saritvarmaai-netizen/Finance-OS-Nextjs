import { NextResponse } from 'next/server'
import { db } from '@/lib/db'
import type { ApiResponse } from '@/types'

interface HealthStatus {
  database: 'connected' | 'error'
  aiGateway: 'available' | 'unavailable' | 'not_configured'
  mfapi: 'reachable' | 'unreachable'
  fileWatcher: 'active' | 'inactive'
  lastAiCall: string | null
}

interface HealthResponse extends HealthStatus {
  timestamp: string
  counts: {
    accounts: number
    transactions: number
    mfHoldings: number
    shareHoldings: number
    fixedDeposits: number
  }
  dbSize?: string
}

// GET /api/settings/health - Get system health status
export async function GET() {
  try {
    // Check database connection and get counts
    let dbStatus: 'connected' | 'error' = 'connected'
    let counts = {
      accounts: 0,
      transactions: 0,
      mfHoldings: 0,
      shareHoldings: 0,
      fixedDeposits: 0,
    }

    try {
      const [accounts, transactions, mfHoldings, shareHoldings, fixedDeposits] = await Promise.all([
        db.account.count(),
        db.transaction.count(),
        db.mFHolding.count(),
        db.shareHolding.count(),
        db.fixedDeposit.count(),
      ])

      counts = { accounts, transactions, mfHoldings, shareHoldings, fixedDeposits }
    } catch {
      dbStatus = 'error'
    }

    // Check last AI call
    const lastAiCallLog = await db.activityLog.findFirst({
      where: {
        action: 'AI_CALL',
      },
      orderBy: { createdAt: 'desc' },
    })

    // Check AI configuration (without exposing API key)
    const aiProviderSetting = await db.appSetting.findFirst({
      where: { key: 'aiProvider' },
    })

    let aiGateway: 'available' | 'unavailable' | 'not_configured' = 'not_configured'
    if (aiProviderSetting) {
      // AI is configured - mark as available (actual call would be expensive)
      aiGateway = 'available'
    }

    // Check MFAPI reachability (optional - can be expensive)
    let mfapiStatus: 'reachable' | 'unreachable' = 'reachable'
    try {
      // Quick check to MFAPI (with timeout)
      const controller = new AbortController()
      const timeoutId = setTimeout(() => controller.abort(), 3000)
      
      const response = await fetch('https://api.mfapi.in/mf', {
        method: 'HEAD',
        signal: controller.signal,
      })
      
      clearTimeout(timeoutId)
      mfapiStatus = response.ok ? 'reachable' : 'unreachable'
    } catch {
      mfapiStatus = 'unreachable'
    }

    // File watcher status (not implemented in this version)
    const fileWatcher: 'active' | 'inactive' = 'inactive'

    const healthResponse: HealthResponse = {
      database: dbStatus,
      aiGateway,
      mfapi: mfapiStatus,
      fileWatcher,
      lastAiCall: lastAiCallLog?.createdAt?.toISOString() || null,
      timestamp: new Date().toISOString(),
      counts,
    }

    return NextResponse.json<ApiResponse<HealthResponse>>({
      data: healthResponse,
    })
  } catch (error) {
    console.error('Error checking health:', error)
    return NextResponse.json<ApiResponse<never>>(
      { error: 'Failed to check health status' },
      { status: 500 }
    )
  }
}
