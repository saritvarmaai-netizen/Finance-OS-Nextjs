import { NextRequest, NextResponse } from 'next/server'
import { db } from '@/lib/db'
import { roundMoney, calculateGain } from '@/lib/finance'
import type { MFHolding, ApiResponse, Entity, MFCategory, TaxType } from '@/types'

const VALID_ENTITIES: Entity[] = ['personal', 'huf', 'firm']
const VALID_CATEGORIES: MFCategory[] = ['Flexi Cap', 'Large Cap', 'Mid Cap', 'Small Cap', 'ELSS', 'Index', 'Debt', 'Hybrid', 'Liquid']
const VALID_TAX_TYPES: TaxType[] = ['LTCG', 'STCG']

// GET /api/mf-holdings - Return all MF holdings with computed values
export async function GET() {
  try {
    const holdings = await db.mFHolding.findMany({
      orderBy: {
        createdAt: 'desc',
      },
    })

    const holdingsWithComputed: MFHolding[] = holdings.map((holding) => {
      const invested = roundMoney(holding.units * holding.avgNAV)
      const currentValue = roundMoney(holding.units * holding.currentNAV)
      const { gain, gainPercent } = calculateGain(currentValue, invested)

      return {
        ...holding,
        units: roundMoney(holding.units),
        avgNAV: roundMoney(holding.avgNAV),
        currentNAV: roundMoney(holding.currentNAV),
        xirr: roundMoney(holding.xirr),
        invested,
        currentValue,
        gain,
        gainPct: gainPercent,
      }
    })

    return NextResponse.json<ApiResponse<MFHolding[]>>({
      data: holdingsWithComputed,
    })
  } catch (error) {
    console.error('Error fetching MF holdings:', error)
    return NextResponse.json<ApiResponse<never>>(
      { error: 'Failed to fetch MF holdings' },
      { status: 500 }
    )
  }
}

// POST /api/mf-holdings - Create MF holding
export async function POST(request: NextRequest) {
  try {
    const body = await request.json()
    const { name, amc, category, entity, units, avgNAV, currentNAV, schemeCode, taxType } = body

    // Validation
    if (!name || !amc || !category || !entity || !units || !avgNAV || !currentNAV) {
      return NextResponse.json<ApiResponse<never>>(
        { error: 'Name, AMC, category, entity, units, avgNAV, and currentNAV are required' },
        { status: 400 }
      )
    }

    if (!VALID_ENTITIES.includes(entity)) {
      return NextResponse.json<ApiResponse<never>>(
        { error: 'Invalid entity. Must be: personal, huf, or firm' },
        { status: 400 }
      )
    }

    if (!VALID_CATEGORIES.includes(category)) {
      return NextResponse.json<ApiResponse<never>>(
        { error: 'Invalid category' },
        { status: 400 }
      )
    }

    if (taxType && !VALID_TAX_TYPES.includes(taxType)) {
      return NextResponse.json<ApiResponse<never>>(
        { error: 'Invalid tax type. Must be: LTCG or STCG' },
        { status: 400 }
      )
    }

    const holding = await db.mFHolding.create({
      data: {
        name: name.trim(),
        amc: amc.trim(),
        category,
        entity,
        units: roundMoney(units),
        avgNAV: roundMoney(avgNAV),
        currentNAV: roundMoney(currentNAV),
        schemeCode: schemeCode?.trim() || null,
        taxType: taxType || 'LTCG',
      },
    })

    const invested = roundMoney(holding.units * holding.avgNAV)
    const currentValue = roundMoney(holding.units * holding.currentNAV)
    const { gain, gainPercent } = calculateGain(currentValue, invested)

    // Log activity
    await db.activityLog.create({
      data: {
        action: 'CREATE',
        category: 'mutual_funds',
        description: `Added MF holding: ${name}`,
        after: JSON.stringify(holding),
        impact: `Invested: ₹${invested.toFixed(2)}, Current: ₹${currentValue.toFixed(2)}`,
        source: 'manual',
      },
    })

    return NextResponse.json<ApiResponse<MFHolding>>({
      data: {
        ...holding,
        units: roundMoney(holding.units),
        avgNAV: roundMoney(holding.avgNAV),
        currentNAV: roundMoney(holding.currentNAV),
        xirr: roundMoney(holding.xirr),
        invested,
        currentValue,
        gain,
        gainPct: gainPercent,
      },
    })
  } catch (error) {
    console.error('Error creating MF holding:', error)
    return NextResponse.json<ApiResponse<never>>(
      { error: 'Failed to create MF holding' },
      { status: 500 }
    )
  }
}
