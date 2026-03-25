import { NextResponse } from 'next/server'
import { db } from '@/lib/db'
import { roundMoney } from '@/lib/finance'
import type { ExportData, ApiResponse } from '@/types'

// GET /api/export - Export all data as JSON for download
export async function GET() {
  try {
    const [
      accounts,
      fixedDeposits,
      transactions,
      mfHoldings,
      shareHoldings,
      ltcgRecords,
    ] = await Promise.all([
      db.account.findMany({ orderBy: { createdAt: 'desc' } }),
      db.fixedDeposit.findMany({
        orderBy: { createdAt: 'desc' },
        include: {
          account: {
            select: { bank: true, name: true },
          },
        },
      }),
      db.transaction.findMany({
        orderBy: { createdAt: 'desc' },
        include: {
          account: {
            select: { bank: true, name: true },
          },
        },
      }),
      db.mFHolding.findMany({ orderBy: { createdAt: 'desc' } }),
      db.shareHolding.findMany({ orderBy: { createdAt: 'desc' } }),
      db.lTCGRecord.findMany({ orderBy: { createdAt: 'desc' } }),
    ])

    // Round all money values
    const exportData: ExportData = {
      exportedAt: new Date().toISOString(),
      version: '1.0.0',
      accounts: accounts.map((a) => ({
        ...a,
        balance: roundMoney(a.balance),
        monthlyInflow: roundMoney(a.monthlyInflow),
        monthlyOutflow: roundMoney(a.monthlyOutflow),
      })),
      fixedDeposits: fixedDeposits.map((fd) => ({
        ...fd,
        principal: roundMoney(fd.principal),
        rate: roundMoney(fd.rate),
        maturityAmount: roundMoney(fd.maturityAmount),
        tdsExpected: roundMoney(fd.tdsExpected),
      })),
      transactions: transactions.map((tx) => ({
        ...tx,
        debit: roundMoney(tx.debit),
        credit: roundMoney(tx.credit),
      })),
      mfHoldings: mfHoldings.map((mf) => ({
        ...mf,
        units: roundMoney(mf.units),
        avgNAV: roundMoney(mf.avgNAV),
        currentNAV: roundMoney(mf.currentNAV),
        xirr: roundMoney(mf.xirr),
      })),
      shareHoldings: shareHoldings.map((sh) => ({
        ...sh,
        avgPrice: roundMoney(sh.avgPrice),
        cmp: roundMoney(sh.cmp),
        dividendFY: roundMoney(sh.dividendFY),
      })),
      ltcgRecords: ltcgRecords.map((ltcg) => ({
        ...ltcg,
        booked: roundMoney(ltcg.booked),
        limit: roundMoney(ltcg.limit),
      })),
    }

    // Log export
    await db.activityLog.create({
      data: {
        action: 'EXPORT',
        category: 'system',
        description: `Exported ${accounts.length} accounts, ${fixedDeposits.length} FDs, ${transactions.length} transactions, ${mfHoldings.length} MF holdings, ${shareHoldings.length} shares`,
        source: 'manual',
      },
    })

    return NextResponse.json<ApiResponse<ExportData>>({
      data: exportData,
    })
  } catch (error) {
    console.error('Error exporting data:', error)
    return NextResponse.json<ApiResponse<never>>(
      { error: 'Failed to export data' },
      { status: 500 }
    )
  }
}
