import { NextRequest, NextResponse } from 'next/server'
import { db } from '@/lib/db'
import { roundMoney } from '@/lib/finance'
import type { ExportData, ApiResponse } from '@/types'

// POST /api/import - Import data from JSON export
export async function POST(request: NextRequest) {
  try {
    const body: ExportData = await request.json()

    // Validate the import data structure
    if (!body.exportedAt || !body.version) {
      return NextResponse.json<ApiResponse<never>>(
        { error: 'Invalid import data: missing version or exportedAt' },
        { status: 400 }
      )
    }

    const counts = {
      accounts: 0,
      fixedDeposits: 0,
      transactions: 0,
      mfHoldings: 0,
      shareHoldings: 0,
      ltcgRecords: 0,
    }

    // Use transaction for atomic import
    await db.$transaction(async (tx) => {
      // Clear existing data (in reverse dependency order)
      await tx.transaction.deleteMany()
      await tx.fixedDeposit.deleteMany()
      await tx.account.deleteMany()
      await tx.mFHolding.deleteMany()
      await tx.shareHolding.deleteMany()
      await tx.lTCGRecord.deleteMany()

      // Import accounts
      if (body.accounts?.length) {
        for (const account of body.accounts) {
          await tx.account.create({
            data: {
              id: account.id,
              bank: account.bank,
              name: account.name,
              entity: account.entity,
              balance: roundMoney(account.balance),
              monthlyInflow: roundMoney(account.monthlyInflow),
              monthlyOutflow: roundMoney(account.monthlyOutflow),
              isClubbed: account.isClubbed,
              isAutoFD: account.isAutoFD,
              createdAt: new Date(account.createdAt),
              updatedAt: new Date(account.updatedAt),
            },
          })
          counts.accounts++
        }
      }

      // Import fixed deposits
      if (body.fixedDeposits?.length) {
        for (const fd of body.fixedDeposits) {
          await tx.fixedDeposit.create({
            data: {
              id: fd.id,
              accountId: fd.accountId,
              entity: fd.entity,
              principal: roundMoney(fd.principal),
              rate: roundMoney(fd.rate),
              startDate: fd.startDate,
              maturityDate: fd.maturityDate,
              maturityAmount: roundMoney(fd.maturityAmount),
              tdsExpected: roundMoney(fd.tdsExpected),
              isAutoFD: fd.isAutoFD,
              isClubbed: fd.isClubbed,
              status: fd.status,
              createdAt: new Date(fd.createdAt),
              updatedAt: new Date(fd.updatedAt),
            },
          })
          counts.fixedDeposits++
        }
      }

      // Import transactions
      if (body.transactions?.length) {
        for (const txData of body.transactions) {
          await tx.transaction.create({
            data: {
              id: txData.id,
              accountId: txData.accountId,
              date: txData.date,
              description: txData.description,
              category: txData.category,
              debit: roundMoney(txData.debit),
              credit: roundMoney(txData.credit),
              entity: txData.entity,
              aiConfidence: txData.aiConfidence,
              isTransfer: txData.isTransfer,
              notes: txData.notes,
              createdAt: new Date(txData.createdAt),
              updatedAt: new Date(txData.updatedAt),
            },
          })
          counts.transactions++
        }
      }

      // Import MF holdings
      if (body.mfHoldings?.length) {
        for (const mf of body.mfHoldings) {
          await tx.mFHolding.create({
            data: {
              id: mf.id,
              name: mf.name,
              amc: mf.amc,
              category: mf.category,
              entity: mf.entity,
              units: roundMoney(mf.units),
              avgNAV: roundMoney(mf.avgNAV),
              currentNAV: roundMoney(mf.currentNAV),
              schemeCode: mf.schemeCode,
              xirr: roundMoney(mf.xirr),
              taxType: mf.taxType,
              lastNavUpdate: mf.lastNavUpdate ? new Date(mf.lastNavUpdate) : null,
              createdAt: new Date(mf.createdAt),
              updatedAt: new Date(mf.updatedAt),
            },
          })
          counts.mfHoldings++
        }
      }

      // Import share holdings
      if (body.shareHoldings?.length) {
        for (const sh of body.shareHoldings) {
          await tx.shareHolding.create({
            data: {
              id: sh.id,
              symbol: sh.symbol,
              company: sh.company,
              exchange: sh.exchange,
              sector: sh.sector,
              entity: sh.entity,
              qty: sh.qty,
              avgPrice: roundMoney(sh.avgPrice),
              cmp: roundMoney(sh.cmp),
              dividendFY: roundMoney(sh.dividendFY),
              taxType: sh.taxType,
              createdAt: new Date(sh.createdAt),
              updatedAt: new Date(sh.updatedAt),
            },
          })
          counts.shareHoldings++
        }
      }

      // Import LTCG records
      if (body.ltcgRecords?.length) {
        for (const ltcg of body.ltcgRecords) {
          await tx.lTCGRecord.create({
            data: {
              id: ltcg.id,
              fy: ltcg.fy,
              entity: ltcg.entity,
              booked: roundMoney(ltcg.booked),
              limit: roundMoney(ltcg.limit),
              createdAt: new Date(ltcg.createdAt),
              updatedAt: new Date(ltcg.updatedAt),
            },
          })
          counts.ltcgRecords++
        }
      }
    })

    // Log import
    await db.activityLog.create({
      data: {
        action: 'IMPORT',
        category: 'system',
        description: `Imported data from ${body.exportedAt}`,
        after: JSON.stringify(counts),
        source: 'import',
      },
    })

    return NextResponse.json<ApiResponse<{ success: boolean; counts: typeof counts }>>({
      data: { success: true, counts },
    })
  } catch (error) {
    console.error('Error importing data:', error)
    return NextResponse.json<ApiResponse<never>>(
      { error: 'Failed to import data' },
      { status: 500 }
    )
  }
}
