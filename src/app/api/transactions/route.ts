import { NextRequest, NextResponse } from 'next/server'
import { db } from '@/lib/db'
import { roundMoney } from '@/lib/finance'
import type { Transaction, ApiResponse, Entity, TransactionCategory } from '@/types'

const VALID_ENTITIES: Entity[] = ['personal', 'huf', 'firm']
const VALID_CATEGORIES: TransactionCategory[] = [
  'Salary', 'Investment', 'Dividend', 'FD Interest', 'Utilities', 'FD Creation', 'Transfer', 'Other'
]

// GET /api/transactions - Return transactions with account info, support query filters
export async function GET(request: NextRequest) {
  try {
    const { searchParams } = new URL(request.url)
    const accountId = searchParams.get('accountId')
    const entity = searchParams.get('entity')
    const category = searchParams.get('category')
    const startDate = searchParams.get('startDate')
    const endDate = searchParams.get('endDate')
    const limit = searchParams.get('limit')

    const where: Record<string, unknown> = {}
    
    if (accountId) where.accountId = accountId
    if (entity && VALID_ENTITIES.includes(entity as Entity)) where.entity = entity
    if (category && VALID_CATEGORIES.includes(category as TransactionCategory)) {
      where.category = category
    }

    // Note: Date filtering would require parsing DD-MM-YYYY format
    // For simplicity, we'll filter in application code if needed

    const transactions = await db.transaction.findMany({
      where,
      include: {
        account: {
          select: {
            bank: true,
            name: true,
          },
        },
      },
      orderBy: {
        createdAt: 'desc',
      },
      ...(limit ? { take: parseInt(limit, 10) } : {}),
    })

    const formattedTransactions: Transaction[] = transactions.map((tx) => ({
      ...tx,
      debit: roundMoney(tx.debit),
      credit: roundMoney(tx.credit),
    }))

    return NextResponse.json<ApiResponse<Transaction[]>>({
      data: formattedTransactions,
    })
  } catch (error) {
    console.error('Error fetching transactions:', error)
    return NextResponse.json<ApiResponse<never>>(
      { error: 'Failed to fetch transactions' },
      { status: 500 }
    )
  }
}

// POST /api/transactions - Create transaction, update account balance
export async function POST(request: NextRequest) {
  try {
    const body = await request.json()
    const { 
      accountId, 
      date, 
      description, 
      category, 
      debit, 
      credit, 
      entity, 
      isTransfer, 
      notes,
      aiConfidence 
    } = body

    // Validation
    if (!accountId || !date || !description || !category || !entity) {
      return NextResponse.json<ApiResponse<never>>(
        { error: 'Account ID, date, description, category, and entity are required' },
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

    // Verify account exists
    const account = await db.account.findUnique({
      where: { id: accountId },
    })

    if (!account) {
      return NextResponse.json<ApiResponse<never>>(
        { error: 'Account not found' },
        { status: 404 }
      )
    }

    const debitAmount = roundMoney(debit || 0)
    const creditAmount = roundMoney(credit || 0)

    // Create transaction and update account balance atomically
    const transaction = await db.$transaction(async (tx) => {
      // Create the transaction
      const newTransaction = await tx.transaction.create({
        data: {
          accountId,
          date,
          description: description.trim(),
          category,
          debit: debitAmount,
          credit: creditAmount,
          entity,
          isTransfer: isTransfer || false,
          notes: notes?.trim() || null,
          aiConfidence: aiConfidence ?? 99,
        },
        include: {
          account: {
            select: {
              bank: true,
              name: true,
            },
          },
        },
      })

      // Update account balance
      // Debit reduces balance, credit increases balance
      const balanceChange = creditAmount - debitAmount
      await tx.account.update({
        where: { id: accountId },
        data: {
          balance: roundMoney(account.balance + balanceChange),
        },
      })

      return newTransaction
    })

    // Log activity
    await db.activityLog.create({
      data: {
        action: 'CREATE',
        category: 'banking',
        description: `Added transaction: ${description} (${debitAmount > 0 ? 'Debit ₹' + debitAmount : 'Credit ₹' + creditAmount})`,
        after: JSON.stringify(transaction),
        source: 'manual',
      },
    })

    return NextResponse.json<ApiResponse<Transaction>>({
      data: {
        ...transaction,
        debit: roundMoney(transaction.debit),
        credit: roundMoney(transaction.credit),
      },
    })
  } catch (error) {
    console.error('Error creating transaction:', error)
    return NextResponse.json<ApiResponse<never>>(
      { error: 'Failed to create transaction' },
      { status: 500 }
    )
  }
}
