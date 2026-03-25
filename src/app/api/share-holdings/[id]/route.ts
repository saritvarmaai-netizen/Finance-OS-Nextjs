import { NextRequest, NextResponse } from 'next/server'
import { db } from '@/lib/db'
import { roundMoney, calculateGain } from '@/lib/finance'
import type { ShareHolding, ApiResponse, Entity, Sector, TaxType } from '@/types'

const VALID_ENTITIES: Entity[] = ['personal', 'huf', 'firm']
const VALID_SECTORS: Sector[] = ['IT', 'Banking', 'Energy', 'FMCG', 'Pharma', 'Auto', 'Metals', 'Infrastructure', 'Real Estate', 'Media', 'Other']
const VALID_TAX_TYPES: TaxType[] = ['LTCG', 'STCG']

interface RouteParams {
  params: Promise<{ id: string }>
}

// PUT /api/share-holdings/[id] - Update share holding
export async function PUT(request: NextRequest, { params }: RouteParams) {
  try {
    const { id } = await params
    const body = await request.json()
    const { symbol, company, exchange, sector, entity, qty, avgPrice, cmp, dividendFY, taxType } = body

    // Check if holding exists
    const existingHolding = await db.shareHolding.findUnique({
      where: { id },
    })

    if (!existingHolding) {
      return NextResponse.json<ApiResponse<never>>(
        { error: 'Share holding not found' },
        { status: 404 }
      )
    }

    // Validate entity if provided
    if (entity && !VALID_ENTITIES.includes(entity)) {
      return NextResponse.json<ApiResponse<never>>(
        { error: 'Invalid entity. Must be: personal, huf, or firm' },
        { status: 400 }
      )
    }

    // Validate sector if provided
    if (sector && !VALID_SECTORS.includes(sector)) {
      return NextResponse.json<ApiResponse<never>>(
        { error: 'Invalid sector' },
        { status: 400 }
      )
    }

    // Validate tax type if provided
    if (taxType && !VALID_TAX_TYPES.includes(taxType)) {
      return NextResponse.json<ApiResponse<never>>(
        { error: 'Invalid tax type. Must be: LTCG or STCG' },
        { status: 400 }
      )
    }

    const updateData: Record<string, unknown> = {}
    
    if (symbol !== undefined) updateData.symbol = symbol.trim().toUpperCase()
    if (company !== undefined) updateData.company = company.trim()
    if (exchange !== undefined) updateData.exchange = exchange
    if (sector !== undefined) updateData.sector = sector
    if (entity !== undefined) updateData.entity = entity
    if (qty !== undefined) updateData.qty = parseInt(qty, 10)
    if (avgPrice !== undefined) updateData.avgPrice = roundMoney(avgPrice)
    if (cmp !== undefined) updateData.cmp = roundMoney(cmp)
    if (dividendFY !== undefined) updateData.dividendFY = roundMoney(dividendFY)
    if (taxType !== undefined) updateData.taxType = taxType

    const updatedHolding = await db.shareHolding.update({
      where: { id },
      data: updateData,
    })

    const invested = roundMoney(updatedHolding.qty * updatedHolding.avgPrice)
    const currentValue = roundMoney(updatedHolding.qty * updatedHolding.cmp)
    const { gain, gainPercent } = calculateGain(currentValue, invested)

    // Log activity
    await db.activityLog.create({
      data: {
        action: 'UPDATE',
        category: 'shares',
        description: `Updated share holding: ${updatedHolding.symbol}`,
        before: JSON.stringify(existingHolding),
        after: JSON.stringify(updatedHolding),
        source: 'manual',
      },
    })

    return NextResponse.json<ApiResponse<ShareHolding>>({
      data: {
        ...updatedHolding,
        avgPrice: roundMoney(updatedHolding.avgPrice),
        cmp: roundMoney(updatedHolding.cmp),
        dividendFY: roundMoney(updatedHolding.dividendFY),
        invested,
        currentValue,
        gain,
        gainPct: gainPercent,
      },
    })
  } catch (error) {
    console.error('Error updating share holding:', error)
    return NextResponse.json<ApiResponse<never>>(
      { error: 'Failed to update share holding' },
      { status: 500 }
    )
  }
}

// DELETE /api/share-holdings/[id] - Delete share holding
export async function DELETE(request: NextRequest, { params }: RouteParams) {
  try {
    const { id } = await params

    // Check if holding exists
    const existingHolding = await db.shareHolding.findUnique({
      where: { id },
    })

    if (!existingHolding) {
      return NextResponse.json<ApiResponse<never>>(
        { error: 'Share holding not found' },
        { status: 404 }
      )
    }

    // Delete holding
    await db.shareHolding.delete({
      where: { id },
    })

    // Log activity
    await db.activityLog.create({
      data: {
        action: 'DELETE',
        category: 'shares',
        description: `Deleted share holding: ${existingHolding.symbol}`,
        before: JSON.stringify(existingHolding),
        source: 'manual',
      },
    })

    return NextResponse.json<ApiResponse<{ success: boolean }>>({
      data: { success: true },
    })
  } catch (error) {
    console.error('Error deleting share holding:', error)
    return NextResponse.json<ApiResponse<never>>(
      { error: 'Failed to delete share holding' },
      { status: 500 }
    )
  }
}
