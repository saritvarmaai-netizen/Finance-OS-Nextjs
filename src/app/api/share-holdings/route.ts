import { NextRequest, NextResponse } from 'next/server'
import { db } from '@/lib/db'
import { roundMoney, calculateGain } from '@/lib/finance'
import type { ShareHolding, ApiResponse, Entity, Sector, TaxType } from '@/types'

const VALID_ENTITIES: Entity[] = ['personal', 'huf', 'firm']
const VALID_SECTORS: Sector[] = ['IT', 'Banking', 'Energy', 'FMCG', 'Pharma', 'Auto', 'Metals', 'Infrastructure', 'Real Estate', 'Media', 'Other']
const VALID_TAX_TYPES: TaxType[] = ['LTCG', 'STCG']

// GET /api/share-holdings - Return all share holdings with computed values
export async function GET() {
  try {
    const holdings = await db.shareHolding.findMany({
      orderBy: {
        createdAt: 'desc',
      },
    })

    const holdingsWithComputed: ShareHolding[] = holdings.map((holding) => {
      const invested = roundMoney(holding.qty * holding.avgPrice)
      const currentValue = roundMoney(holding.qty * holding.cmp)
      const { gain, gainPercent } = calculateGain(currentValue, invested)

      return {
        ...holding,
        avgPrice: roundMoney(holding.avgPrice),
        cmp: roundMoney(holding.cmp),
        dividendFY: roundMoney(holding.dividendFY),
        invested,
        currentValue,
        gain,
        gainPct: gainPercent,
      }
    })

    return NextResponse.json<ApiResponse<ShareHolding[]>>({
      data: holdingsWithComputed,
    })
  } catch (error) {
    console.error('Error fetching share holdings:', error)
    return NextResponse.json<ApiResponse<never>>(
      { error: 'Failed to fetch share holdings' },
      { status: 500 }
    )
  }
}

// POST /api/share-holdings - Create share holding
export async function POST(request: NextRequest) {
  try {
    const body = await request.json()
    const { symbol, company, exchange, sector, entity, qty, avgPrice, cmp, dividendFY, taxType } = body

    // Validation
    if (!symbol || !company || !sector || !entity || !qty || !avgPrice || !cmp) {
      return NextResponse.json<ApiResponse<never>>(
        { error: 'Symbol, company, sector, entity, quantity, avgPrice, and cmp are required' },
        { status: 400 }
      )
    }

    if (!VALID_ENTITIES.includes(entity)) {
      return NextResponse.json<ApiResponse<never>>(
        { error: 'Invalid entity. Must be: personal, huf, or firm' },
        { status: 400 }
      )
    }

    if (!VALID_SECTORS.includes(sector)) {
      return NextResponse.json<ApiResponse<never>>(
        { error: 'Invalid sector' },
        { status: 400 }
      )
    }

    if (taxType && !VALID_TAX_TYPES.includes(taxType)) {
      return NextResponse.json<ApiResponse<never>>(
        { error: 'Invalid tax type. Must be: LTCG or STCG' },
        { status: 400 }
      )
    }

    const holding = await db.shareHolding.create({
      data: {
        symbol: symbol.trim().toUpperCase(),
        company: company.trim(),
        exchange: exchange || 'NSE',
        sector,
        entity,
        qty: parseInt(qty, 10),
        avgPrice: roundMoney(avgPrice),
        cmp: roundMoney(cmp),
        dividendFY: roundMoney(dividendFY || 0),
        taxType: taxType || 'LTCG',
      },
    })

    const invested = roundMoney(holding.qty * holding.avgPrice)
    const currentValue = roundMoney(holding.qty * holding.cmp)
    const { gain, gainPercent } = calculateGain(currentValue, invested)

    // Log activity
    await db.activityLog.create({
      data: {
        action: 'CREATE',
        category: 'shares',
        description: `Added share holding: ${holding.symbol} (${holding.qty} shares)`,
        after: JSON.stringify(holding),
        impact: `Invested: ₹${invested.toFixed(2)}, Current: ₹${currentValue.toFixed(2)}`,
        source: 'manual',
      },
    })

    return NextResponse.json<ApiResponse<ShareHolding>>({
      data: {
        ...holding,
        avgPrice: roundMoney(holding.avgPrice),
        cmp: roundMoney(holding.cmp),
        dividendFY: roundMoney(holding.dividendFY),
        invested,
        currentValue,
        gain,
        gainPct: gainPercent,
      },
    })
  } catch (error) {
    console.error('Error creating share holding:', error)
    return NextResponse.json<ApiResponse<never>>(
      { error: 'Failed to create share holding' },
      { status: 500 }
    )
  }
}
