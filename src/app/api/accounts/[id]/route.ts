import { NextRequest, NextResponse } from 'next/server'
import { db } from '@/lib/db'
import { roundMoney } from '@/lib/finance'
import type { Account, AccountWithStats, ApiResponse, Entity } from '@/types'

const VALID_ENTITIES: Entity[] = ['personal', 'huf', 'firm']

interface RouteParams {
  params: Promise<{ id: string }>
}

// GET /api/accounts/[id] - Get single account with relations
export async function GET(request: NextRequest, { params }: RouteParams) {
  try {
    const { id } = await params

    const account = await db.account.findUnique({
      where: { id },
      include: {
        fixedDeposits: {
          orderBy: { createdAt: 'desc' },
        },
        transactions: {
          orderBy: { createdAt: 'desc' },
          take: 50, // Limit recent transactions
        },
        _count: {
          select: {
            fixedDeposits: true,
            transactions: true,
          },
        },
      },
    })

    if (!account) {
      return NextResponse.json<ApiResponse<never>>(
        { error: 'Account not found' },
        { status: 404 }
      )
    }

    const accountWithStats: AccountWithStats = {
      ...account,
      balance: roundMoney(account.balance),
      monthlyInflow: roundMoney(account.monthlyInflow),
      monthlyOutflow: roundMoney(account.monthlyOutflow),
      fdCount: account._count.fixedDeposits,
    }

    return NextResponse.json<ApiResponse<AccountWithStats>>({
      data: accountWithStats,
    })
  } catch (error) {
    console.error('Error fetching account:', error)
    return NextResponse.json<ApiResponse<never>>(
      { error: 'Failed to fetch account' },
      { status: 500 }
    )
  }
}

// PUT /api/accounts/[id] - Update account
export async function PUT(request: NextRequest, { params }: RouteParams) {
  try {
    const { id } = await params
    const body = await request.json()
    const { bank, name, entity, balance, monthlyInflow, monthlyOutflow, isClubbed, isAutoFD } = body

    // Check if account exists
    const existingAccount = await db.account.findUnique({
      where: { id },
    })

    if (!existingAccount) {
      return NextResponse.json<ApiResponse<never>>(
        { error: 'Account not found' },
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

    const updateData: Record<string, unknown> = {}
    
    if (bank !== undefined) updateData.bank = bank.trim()
    if (name !== undefined) updateData.name = name.trim()
    if (entity !== undefined) updateData.entity = entity
    if (balance !== undefined) updateData.balance = roundMoney(balance)
    if (monthlyInflow !== undefined) updateData.monthlyInflow = roundMoney(monthlyInflow)
    if (monthlyOutflow !== undefined) updateData.monthlyOutflow = roundMoney(monthlyOutflow)
    if (isClubbed !== undefined) updateData.isClubbed = isClubbed
    if (isAutoFD !== undefined) updateData.isAutoFD = isAutoFD

    const updatedAccount = await db.account.update({
      where: { id },
      data: updateData,
    })

    // Log activity
    await db.activityLog.create({
      data: {
        action: 'UPDATE',
        category: 'banking',
        description: `Updated account: ${updatedAccount.bank} - ${updatedAccount.name}`,
        before: JSON.stringify(existingAccount),
        after: JSON.stringify(updatedAccount),
        source: 'manual',
      },
    })

    return NextResponse.json<ApiResponse<Account>>({
      data: {
        ...updatedAccount,
        balance: roundMoney(updatedAccount.balance),
        monthlyInflow: roundMoney(updatedAccount.monthlyInflow),
        monthlyOutflow: roundMoney(updatedAccount.monthlyOutflow),
      },
    })
  } catch (error) {
    console.error('Error updating account:', error)
    return NextResponse.json<ApiResponse<never>>(
      { error: 'Failed to update account' },
      { status: 500 }
    )
  }
}

// DELETE /api/accounts/[id] - Delete account (cascade FDs and transactions)
export async function DELETE(request: NextRequest, { params }: RouteParams) {
  try {
    const { id } = await params

    // Check if account exists
    const existingAccount = await db.account.findUnique({
      where: { id },
      include: {
        _count: {
          select: {
            fixedDeposits: true,
            transactions: true,
          },
        },
      },
    })

    if (!existingAccount) {
      return NextResponse.json<ApiResponse<never>>(
        { error: 'Account not found' },
        { status: 404 }
      )
    }

    // Delete account (cascade is set in Prisma schema)
    await db.account.delete({
      where: { id },
    })

    // Log activity
    await db.activityLog.create({
      data: {
        action: 'DELETE',
        category: 'banking',
        description: `Deleted account: ${existingAccount.bank} - ${existingAccount.name} (${existingAccount._count.fixedDeposits} FDs, ${existingAccount._count.transactions} transactions)`,
        before: JSON.stringify(existingAccount),
        source: 'manual',
      },
    })

    return NextResponse.json<ApiResponse<{ success: boolean }>>({
      data: { success: true },
    })
  } catch (error) {
    console.error('Error deleting account:', error)
    return NextResponse.json<ApiResponse<never>>(
      { error: 'Failed to delete account' },
      { status: 500 }
    )
  }
}
