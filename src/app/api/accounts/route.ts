import { NextRequest, NextResponse } from 'next/server'
import { db } from '@/lib/db'
import { roundMoney } from '@/lib/finance'
import type { Account, AccountWithStats, ApiResponse, Entity } from '@/types'

// Valid entity types
const VALID_ENTITIES: Entity[] = ['personal', 'huf', 'firm']

// GET /api/accounts - Return all accounts with FD count
export async function GET() {
  try {
    const accounts = await db.account.findMany({
      include: {
        _count: {
          select: {
            fixedDeposits: true,
            transactions: true,
          },
        },
      },
      orderBy: {
        createdAt: 'desc',
      },
    })

    // Transform to include fdCount
    const accountsWithStats: AccountWithStats[] = accounts.map((account) => ({
      ...account,
      balance: roundMoney(account.balance),
      monthlyInflow: roundMoney(account.monthlyInflow),
      monthlyOutflow: roundMoney(account.monthlyOutflow),
      fdCount: account._count.fixedDeposits,
    }))

    return NextResponse.json<ApiResponse<AccountWithStats[]>>({
      data: accountsWithStats,
    })
  } catch (error) {
    console.error('Error fetching accounts:', error)
    return NextResponse.json<ApiResponse<never>>(
      { error: 'Failed to fetch accounts' },
      { status: 500 }
    )
  }
}

// POST /api/accounts - Create new account with entity validation
export async function POST(request: NextRequest) {
  try {
    const body = await request.json()
    const { bank, name, entity, balance, monthlyInflow, monthlyOutflow, isClubbed, isAutoFD } = body

    // Validation
    if (!bank || !name || !entity) {
      return NextResponse.json<ApiResponse<never>>(
        { error: 'Bank, name, and entity are required' },
        { status: 400 }
      )
    }

    if (!VALID_ENTITIES.includes(entity)) {
      return NextResponse.json<ApiResponse<never>>(
        { error: 'Invalid entity. Must be: personal, huf, or firm' },
        { status: 400 }
      )
    }

    const account = await db.account.create({
      data: {
        bank: bank.trim(),
        name: name.trim(),
        entity,
        balance: roundMoney(balance || 0),
        monthlyInflow: roundMoney(monthlyInflow || 0),
        monthlyOutflow: roundMoney(monthlyOutflow || 0),
        isClubbed: isClubbed || false,
        isAutoFD: isAutoFD || false,
      },
    })

    // Log activity
    await db.activityLog.create({
      data: {
        action: 'CREATE',
        category: 'banking',
        description: `Created account: ${bank} - ${name}`,
        after: JSON.stringify(account),
        source: 'manual',
      },
    })

    return NextResponse.json<ApiResponse<Account>>({
      data: {
        ...account,
        balance: roundMoney(account.balance),
        monthlyInflow: roundMoney(account.monthlyInflow),
        monthlyOutflow: roundMoney(account.monthlyOutflow),
      },
    })
  } catch (error) {
    console.error('Error creating account:', error)
    return NextResponse.json<ApiResponse<never>>(
      { error: 'Failed to create account' },
      { status: 500 }
    )
  }
}
