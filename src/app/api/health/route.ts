import { NextResponse } from 'next/server'
import { db } from '@/lib/db'
import type { ApiResponse } from '@/types'

interface HealthStatus {
  status: 'healthy' | 'degraded' | 'unhealthy'
  database: 'connected' | 'disconnected'
  timestamp: string
  counts: {
    accounts: number
    fixedDeposits: number
    transactions: number
    mfHoldings: number
    shareHoldings: number
    ltcgRecords: number
    activityLogs: number
  }
}

// GET /api/health - Return system health with database status and counts
export async function GET() {
  try {
    // Try to query the database
    let databaseStatus: 'connected' | 'disconnected' = 'connected'

    try {
      await db.$queryRaw`SELECT 1`
    } catch {
      databaseStatus = 'disconnected'
    }

    // Get counts from all tables
    const [
      accounts,
      fixedDeposits,
      transactions,
      mfHoldings,
      shareHoldings,
      ltcgRecords,
      activityLogs,
    ] = await Promise.all([
      db.account.count(),
      db.fixedDeposit.count(),
      db.transaction.count(),
      db.mFHolding.count(),
      db.shareHolding.count(),
      db.lTCGRecord.count(),
      db.activityLog.count(),
    ])

    const health: HealthStatus = {
      status: databaseStatus === 'connected' ? 'healthy' : 'unhealthy',
      database: databaseStatus,
      timestamp: new Date().toISOString(),
      counts: {
        accounts,
        fixedDeposits,
        transactions,
        mfHoldings,
        shareHoldings,
        ltcgRecords,
        activityLogs,
      },
    }

    return NextResponse.json<ApiResponse<HealthStatus>>({
      data: health,
    })
  } catch (error) {
    console.error('Error checking health:', error)
    return NextResponse.json<ApiResponse<HealthStatus>>(
      {
        data: {
          status: 'unhealthy',
          database: 'disconnected',
          timestamp: new Date().toISOString(),
          counts: {
            accounts: 0,
            fixedDeposits: 0,
            transactions: 0,
            mfHoldings: 0,
            shareHoldings: 0,
            ltcgRecords: 0,
            activityLogs: 0,
          },
        },
        error: 'Health check failed',
      },
      { status: 500 }
    )
  }
}
