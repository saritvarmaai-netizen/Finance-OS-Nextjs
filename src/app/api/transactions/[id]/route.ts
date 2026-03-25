import { NextRequest, NextResponse } from 'next/server'
import { db } from '@/lib/db'
import { roundMoney } from '@/lib/finance'
import type { ApiResponse, Transaction, Entity, TransactionCategory } from '@/types'

const VALID_ENTITIES: Entity[] = ['personal', 'huf', 'firm']
const VALID_CATEGORIES: TransactionCategory[] = [
  'Salary', 'Investment', 'Dividend', 'FD Interest', 'Utilities', 'FD Creation', 'Transfer', 'Other'
]

interface RouteParams {
  params: Promise<{ id: string }>
}

// PUT /api/transactions/[id] - Update transaction, handle balance changes
export async function PUT(request: NextRequest, { params }: RouteParams) {
  try {
    const { id } = await params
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

    // Check if transaction exists
    const existingTransaction = await db.transaction.findUnique({
      where: { id },
      include: { account: true },
    })

    if (!existingTransaction) {
      return NextResponse.json<ApiResponse<never>>(
        { error: 'Transaction not found' },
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

    const oldDebit = existingTransaction.debit
    const oldCredit = existingTransaction.credit
    const newDebit = roundMoney(debit ?? oldDebit)
    const newCredit = roundMoney(credit ?? oldCredit)

    // Check if balance needs to be adjusted (if debit/credit changed)
    const debitChanged = newDebit !== oldDebit
    const creditChanged = newCredit !== oldCredit
    const needsBalanceAdjustment = debitChanged || creditChanged

    // Build update data
    const updateData: Record<string, unknown> = {}
    if (accountId !== undefined) updateData.accountId = accountId
    if (date !== undefined) updateData.date = date
    if (description !== undefined) updateData.description = description.trim()
    if (category !== undefined) updateData.category = category
    if (debit !== undefined) updateData.debit = newDebit
    if (credit !== undefined) updateData.credit = newCredit
    if (entity !== undefined) updateData.entity = entity
    if (isTransfer !== undefined) updateData.isTransfer = isTransfer
    if (notes !== undefined) updateData.notes = notes?.trim() || null
    if (aiConfidence !== undefined) updateData.aiConfidence = aiConfidence

    // Update transaction and adjust balance if needed
    const updatedTransaction = await db.$transaction(async (tx) => {
      // Adjust account balance if debit/credit changed
      if (needsBalanceAdjustment) {
        // Reverse old balance change: balance + oldDebit - oldCredit
        // Apply new balance change: balance + newCredit - newDebit
        // Net effect: balance + (oldDebit - oldCredit) + (newCredit - newDebit)
        // Simplified: balance + oldDebit - oldCredit + newCredit - newDebit
        const account = existingTransaction.account
        const balanceAdjustment = oldDebit - oldCredit + newCredit - newDebit
        
        await tx.account.update({
          where: { id: account.id },
          data: {
            balance: roundMoney(account.balance + balanceAdjustment),
          },
        })
      }

      // Update the transaction
      return tx.transaction.update({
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
    })

    // Log activity
    await db.activityLog.create({
      data: {
        action: 'UPDATE',
        category: 'banking',
        description: `Updated transaction: ${updatedTransaction.description}`,
        before: JSON.stringify(existingTransaction),
        after: JSON.stringify(updatedTransaction),
        source: 'manual',
      },
    })

    return NextResponse.json<ApiResponse<Transaction>>({
      data: {
        ...updatedTransaction,
        debit: roundMoney(updatedTransaction.debit),
        credit: roundMoney(updatedTransaction.credit),
      },
    })
  } catch (error) {
    console.error('Error updating transaction:', error)
    return NextResponse.json<ApiResponse<never>>(
      { error: 'Failed to update transaction' },
      { status: 500 }
    )
  }
}

// DELETE /api/transactions/[id] - Delete transaction, reverse balance change
export async function DELETE(request: NextRequest, { params }: RouteParams) {
  try {
    const { id } = await params

    // Check if transaction exists
    const existingTransaction = await db.transaction.findUnique({
      where: { id },
      include: { account: true },
    })

    if (!existingTransaction) {
      return NextResponse.json<ApiResponse<never>>(
        { error: 'Transaction not found' },
        { status: 404 }
      )
    }

    const account = existingTransaction.account

    // Delete transaction and reverse balance change atomically
    await db.$transaction(async (tx) => {
      // Delete the transaction
      await tx.transaction.delete({
        where: { id },
      })

      // Reverse the balance change
      // Original: balance += credit - debit
      // Reverse: balance -= credit - debit = balance + debit - credit
      const reverseChange = existingTransaction.debit - existingTransaction.credit
      await tx.account.update({
        where: { id: account.id },
        data: {
          balance: roundMoney(account.balance + reverseChange),
        },
      })
    })

    // Log activity
    await db.activityLog.create({
      data: {
        action: 'DELETE',
        category: 'banking',
        description: `Deleted transaction: ${existingTransaction.description}`,
        before: JSON.stringify(existingTransaction),
        source: 'manual',
      },
    })

    return NextResponse.json<ApiResponse<{ success: boolean }>>({
      data: { success: true },
    })
  } catch (error) {
    console.error('Error deleting transaction:', error)
    return NextResponse.json<ApiResponse<never>>(
      { error: 'Failed to delete transaction' },
      { status: 500 }
    )
  }
}
