import { NextRequest, NextResponse } from 'next/server'
import { db } from '@/lib/db'
import { roundMoney, calculateGain } from '@/lib/finance'
import type { MFHolding, ApiResponse, Entity, MFCategory, TaxType } from '@/types'

const VALID_ENTITIES: Entity[] = ['personal', 'huf', 'firm']
const VALID_CATEGORIES: MFCategory[] = ['Flexi Cap', 'Large Cap', 'Mid Cap', 'Small Cap', 'ELSS', 'Index', 'Debt', 'Hybrid', 'Liquid']
const VALID_TAX_TYPES: TaxType[] = ['LTCG', 'STCG']

interface RouteParams {
  params: Promise<{ id: string }>
}

// PUT /api/mf-holdings/[id] - Update MF holding
export async function PUT(request: NextRequest, { params }: RouteParams) {
  try {
    const { id } = await params
    const body = await request.json()
    const { name, amc, category, entity, units, avgNAV, currentNAV, schemeCode, xirr, taxType } = body

    // Check if holding exists
    const existingHolding = await db.mFHolding.findUnique({
      where: { id },
    })

    if (!existingHolding) {
      return NextResponse.json<ApiResponse<never>>(
        { error: 'MF holding not found' },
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

    // Validate category if provided
    if (category && !VALID_CATEGORIES.includes(category)) {
      return NextResponse.json<ApiResponse<never>>(
        { error: 'Invalid category' },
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
    
    if (name !== undefined) updateData.name = name.trim()
    if (amc !== undefined) updateData.amc = amc.trim()
    if (category !== undefined) updateData.category = category
    if (entity !== undefined) updateData.entity = entity
    if (units !== undefined) updateData.units = roundMoney(units)
    if (avgNAV !== undefined) updateData.avgNAV = roundMoney(avgNAV)
    if (currentNAV !== undefined) updateData.currentNAV = roundMoney(currentNAV)
    if (schemeCode !== undefined) updateData.schemeCode = schemeCode?.trim() || null
    if (xirr !== undefined) updateData.xirr = roundMoney(xirr)
    if (taxType !== undefined) updateData.taxType = taxType

    const updatedHolding = await db.mFHolding.update({
      where: { id },
      data: updateData,
    })

    const invested = roundMoney(updatedHolding.units * updatedHolding.avgNAV)
    const currentValue = roundMoney(updatedHolding.units * updatedHolding.currentNAV)
    const { gain, gainPercent } = calculateGain(currentValue, invested)

    // Log activity
    await db.activityLog.create({
      data: {
        action: 'UPDATE',
        category: 'mutual_funds',
        description: `Updated MF holding: ${updatedHolding.name}`,
        before: JSON.stringify(existingHolding),
        after: JSON.stringify(updatedHolding),
        source: 'manual',
      },
    })

    return NextResponse.json<ApiResponse<MFHolding>>({
      data: {
        ...updatedHolding,
        units: roundMoney(updatedHolding.units),
        avgNAV: roundMoney(updatedHolding.avgNAV),
        currentNAV: roundMoney(updatedHolding.currentNAV),
        xirr: roundMoney(updatedHolding.xirr),
        invested,
        currentValue,
        gain,
        gainPct: gainPercent,
      },
    })
  } catch (error) {
    console.error('Error updating MF holding:', error)
    return NextResponse.json<ApiResponse<never>>(
      { error: 'Failed to update MF holding' },
      { status: 500 }
    )
  }
}

// DELETE /api/mf-holdings/[id] - Delete MF holding
export async function DELETE(request: NextRequest, { params }: RouteParams) {
  try {
    const { id } = await params

    // Check if holding exists
    const existingHolding = await db.mFHolding.findUnique({
      where: { id },
    })

    if (!existingHolding) {
      return NextResponse.json<ApiResponse<never>>(
        { error: 'MF holding not found' },
        { status: 404 }
      )
    }

    // Delete holding
    await db.mFHolding.delete({
      where: { id },
    })

    // Log activity
    await db.activityLog.create({
      data: {
        action: 'DELETE',
        category: 'mutual_funds',
        description: `Deleted MF holding: ${existingHolding.name}`,
        before: JSON.stringify(existingHolding),
        source: 'manual',
      },
    })

    return NextResponse.json<ApiResponse<{ success: boolean }>>({
      data: { success: true },
    })
  } catch (error) {
    console.error('Error deleting MF holding:', error)
    return NextResponse.json<ApiResponse<never>>(
      { error: 'Failed to delete MF holding' },
      { status: 500 }
    )
  }
}
