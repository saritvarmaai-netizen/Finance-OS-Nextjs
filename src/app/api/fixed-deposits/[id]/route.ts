import { NextRequest, NextResponse } from 'next/server'
import { db } from '@/lib/db'
import { roundMoney } from '@/lib/finance'
import type { FixedDeposit, ApiResponse, Entity, FDStatus } from '@/types'

const VALID_ENTITIES: Entity[] = ['personal', 'huf', 'firm']
const VALID_STATUSES: FDStatus[] = ['active', 'maturing', 'matured']

interface RouteParams {
  params: Promise<{ id: string }>
}

// PUT /api/fixed-deposits/[id] - Update FD
export async function PUT(request: NextRequest, { params }: RouteParams) {
  try {
    const { id } = await params
    const body = await request.json()
    const { entity, principal, rate, startDate, maturityDate, maturityAmount, tdsExpected, isAutoFD, isClubbed, status } = body

    // Check if FD exists
    const existingFD = await db.fixedDeposit.findUnique({
      where: { id },
      include: { account: true },
    })

    if (!existingFD) {
      return NextResponse.json<ApiResponse<never>>(
        { error: 'Fixed deposit not found' },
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

    // Validate status if provided
    if (status && !VALID_STATUSES.includes(status)) {
      return NextResponse.json<ApiResponse<never>>(
        { error: 'Invalid status. Must be: active, maturing, or matured' },
        { status: 400 }
      )
    }

    const updateData: Record<string, unknown> = {}
    
    if (entity !== undefined) updateData.entity = entity
    if (principal !== undefined) updateData.principal = roundMoney(principal)
    if (rate !== undefined) updateData.rate = roundMoney(rate)
    if (startDate !== undefined) updateData.startDate = startDate
    if (maturityDate !== undefined) updateData.maturityDate = maturityDate
    if (maturityAmount !== undefined) updateData.maturityAmount = roundMoney(maturityAmount)
    if (tdsExpected !== undefined) updateData.tdsExpected = roundMoney(tdsExpected)
    if (isAutoFD !== undefined) updateData.isAutoFD = isAutoFD
    if (isClubbed !== undefined) updateData.isClubbed = isClubbed
    if (status !== undefined) updateData.status = status

    const updatedFD = await db.fixedDeposit.update({
      where: { id },
      data: updateData,
      include: {
        account: {
          select: {
            bank: true,
            name: true,
          },
        },
      },
    })

    // Log activity
    await db.activityLog.create({
      data: {
        action: 'UPDATE',
        category: 'banking',
        description: `Updated FD: ₹${updatedFD.principal} in ${updatedFD.account.bank}`,
        before: JSON.stringify(existingFD),
        after: JSON.stringify(updatedFD),
        source: 'manual',
      },
    })

    return NextResponse.json<ApiResponse<FixedDeposit>>({
      data: {
        ...updatedFD,
        principal: roundMoney(updatedFD.principal),
        rate: roundMoney(updatedFD.rate),
        maturityAmount: roundMoney(updatedFD.maturityAmount),
        tdsExpected: roundMoney(updatedFD.tdsExpected),
      },
    })
  } catch (error) {
    console.error('Error updating FD:', error)
    return NextResponse.json<ApiResponse<never>>(
      { error: 'Failed to update fixed deposit' },
      { status: 500 }
    )
  }
}

// DELETE /api/fixed-deposits/[id] - Delete FD
export async function DELETE(request: NextRequest, { params }: RouteParams) {
  try {
    const { id } = await params

    // Check if FD exists
    const existingFD = await db.fixedDeposit.findUnique({
      where: { id },
      include: { account: true },
    })

    if (!existingFD) {
      return NextResponse.json<ApiResponse<never>>(
        { error: 'Fixed deposit not found' },
        { status: 404 }
      )
    }

    // Delete FD
    await db.fixedDeposit.delete({
      where: { id },
    })

    // Log activity
    await db.activityLog.create({
      data: {
        action: 'DELETE',
        category: 'banking',
        description: `Deleted FD: ₹${existingFD.principal} from ${existingFD.account.bank}`,
        before: JSON.stringify(existingFD),
        source: 'manual',
      },
    })

    return NextResponse.json<ApiResponse<{ success: boolean }>>({
      data: { success: true },
    })
  } catch (error) {
    console.error('Error deleting FD:', error)
    return NextResponse.json<ApiResponse<never>>(
      { error: 'Failed to delete fixed deposit' },
      { status: 500 }
    )
  }
}
