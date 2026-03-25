import { NextRequest, NextResponse } from 'next/server'
import { db } from '@/lib/db'
import type { ApiResponse } from '@/types'

interface DeleteRequest {
  targetType: 'transactions' | 'mf_holdings' | 'share_holdings' | 'fixed_deposits' | 'all'
}

interface DeleteResponse {
  deleted: number
  targetType: string
}

// DELETE /api/settings/data - Delete specific data types
export async function DELETE(request: NextRequest) {
  try {
    const { searchParams } = new URL(request.url)
    const targetType = searchParams.get('target') as DeleteRequest['targetType']

    if (!targetType) {
      return NextResponse.json<ApiResponse<never>>(
        { error: 'Target type is required' },
        { status: 400 }
      )
    }

    let deleted = 0

    switch (targetType) {
      case 'transactions':
        deleted = (await db.transaction.deleteMany({})).count
        await db.activityLog.create({
          data: {
            action: 'DELETE',
            category: 'banking',
            description: 'Deleted all transactions',
            source: 'manual',
          },
        })
        break

      case 'mf_holdings':
        deleted = (await db.mFHolding.deleteMany({})).count
        await db.activityLog.create({
          data: {
            action: 'DELETE',
            category: 'mutual_funds',
            description: 'Deleted all mutual fund holdings',
            source: 'manual',
          },
        })
        break

      case 'share_holdings':
        deleted = (await db.shareHolding.deleteMany({})).count
        await db.activityLog.create({
          data: {
            action: 'DELETE',
            category: 'shares',
            description: 'Deleted all share holdings',
            source: 'manual',
          },
        })
        break

      case 'fixed_deposits':
        deleted = (await db.fixedDeposit.deleteMany({})).count
        await db.activityLog.create({
          data: {
            action: 'DELETE',
            category: 'banking',
            description: 'Deleted all fixed deposits',
            source: 'manual',
          },
        })
        break

      case 'all':
        // Delete all financial data (but keep settings and activity log)
        const [txResult, mfResult, shareResult, fdResult, accountResult, ltcgResult] = await Promise.all([
          db.transaction.deleteMany({}),
          db.mFHolding.deleteMany({}),
          db.shareHolding.deleteMany({}),
          db.fixedDeposit.deleteMany({}),
          db.account.deleteMany({}),
          db.lTCGRecord.deleteMany({}),
        ])

        deleted = txResult.count + mfResult.count + shareResult.count + fdResult.count + accountResult.count + ltcgResult.count

        await db.activityLog.create({
          data: {
            action: 'RESET',
            category: 'system',
            description: 'Deleted all application data',
            source: 'manual',
          },
        })
        break

      default:
        return NextResponse.json<ApiResponse<never>>(
          { error: 'Invalid target type' },
          { status: 400 }
        )
    }

    return NextResponse.json<ApiResponse<DeleteResponse>>({
      data: {
        deleted: deleted,
        targetType,
      },
    })
  } catch (error) {
    console.error('Error deleting data:', error)
    return NextResponse.json<ApiResponse<never>>(
      { error: 'Failed to delete data' },
      { status: 500 }
    )
  }
}
