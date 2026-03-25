import { NextResponse } from 'next/server'
import { db } from '@/lib/db'
import { roundMoney } from '@/lib/finance'
import type { ApiResponse } from '@/types'

// MFAPI response type
interface MFAPIResponse {
  status: string
  data?: {
    schemeCode: number
    schemeName: string
    nav: string
    date: string
  }[]
}

interface NAVUpdateResult {
  schemeCode: string
  fundName: string
  oldNAV: number
  newNAV: number
  status: 'success' | 'failed'
  error?: string
}

// POST /api/mf-holdings/refresh-nav - Fetch live NAV from MFAPI and update holdings
export async function POST() {
  try {
    // Get all MF holdings with scheme codes
    const holdings = await db.mFHolding.findMany({
      where: {
        schemeCode: {
          not: null,
        },
      },
    })

    if (holdings.length === 0) {
      return NextResponse.json<ApiResponse<{ message: string; updated: number }>>({
        data: { message: 'No holdings with scheme codes found', updated: 0 },
      })
    }

    const results: NAVUpdateResult[] = []
    let successCount = 0

    // Fetch NAV for each holding
    for (const holding of holdings) {
      if (!holding.schemeCode) continue

      try {
        const response = await fetch(`https://api.mfapi.in/mf/${holding.schemeCode}`, {
          headers: {
            'Accept': 'application/json',
          },
        })

        if (!response.ok) {
          results.push({
            schemeCode: holding.schemeCode,
            fundName: holding.name,
            oldNAV: holding.currentNAV,
            newNAV: holding.currentNAV,
            status: 'failed',
            error: `HTTP ${response.status}`,
          })
          continue
        }

        const data: MFAPIResponse = await response.json()

        if (data.status !== 'SUCCESS' || !data.data || data.data.length === 0) {
          results.push({
            schemeCode: holding.schemeCode,
            fundName: holding.name,
            oldNAV: holding.currentNAV,
            newNAV: holding.currentNAV,
            status: 'failed',
            error: 'Invalid API response',
          })
          continue
        }

        // Get the latest NAV (first entry)
        const latestNAV = parseFloat(data.data[0].nav)

        if (isNaN(latestNAV)) {
          results.push({
            schemeCode: holding.schemeCode,
            fundName: holding.name,
            oldNAV: holding.currentNAV,
            newNAV: holding.currentNAV,
            status: 'failed',
            error: 'Invalid NAV value',
          })
          continue
        }

        // Update the holding
        await db.mFHolding.update({
          where: { id: holding.id },
          data: {
            currentNAV: roundMoney(latestNAV),
            lastNavUpdate: new Date(),
          },
        })

        results.push({
          schemeCode: holding.schemeCode,
          fundName: holding.name,
          oldNAV: holding.currentNAV,
          newNAV: roundMoney(latestNAV),
          status: 'success',
        })

        successCount++
      } catch (error) {
        results.push({
          schemeCode: holding.schemeCode,
          fundName: holding.name,
          oldNAV: holding.currentNAV,
          newNAV: holding.currentNAV,
          status: 'failed',
          error: error instanceof Error ? error.message : 'Unknown error',
        })
      }
    }

    // Log activity
    await db.activityLog.create({
      data: {
        action: 'UPDATE',
        category: 'mutual_funds',
        description: `Refreshed NAV for ${successCount}/${holdings.length} MF holdings`,
        after: JSON.stringify(results),
        source: 'live_api',
      },
    })

    return NextResponse.json<ApiResponse<{ updated: number; total: number; results: NAVUpdateResult[] }>>({
      data: {
        updated: successCount,
        total: holdings.length,
        results,
      },
    })
  } catch (error) {
    console.error('Error refreshing NAV:', error)
    return NextResponse.json<ApiResponse<never>>(
      { error: 'Failed to refresh NAV' },
      { status: 500 }
    )
  }
}
