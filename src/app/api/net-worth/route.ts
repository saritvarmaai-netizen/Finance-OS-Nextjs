import { NextResponse } from 'next/server'
import { db } from '@/lib/db'
import { roundMoney, calculateGain } from '@/lib/finance'
import type { NetWorthData, ApiResponse, AssetAllocationItem } from '@/types'

// GET /api/net-worth - Calculate and return net worth breakdown with savingsRate and taxCompliance
export async function GET() {
  try {
    // Fetch all data needed for net worth calculation
    const [
      accounts,
      fixedDeposits,
      mfHoldings,
      shareHoldings,
      ltcgRecords,
      transactions,
    ] = await Promise.all([
      db.account.findMany(),
      db.fixedDeposit.findMany(),
      db.mFHolding.findMany(),
      db.shareHolding.findMany(),
      db.lTCGRecord.findMany(),
      db.transaction.findMany(),
    ])

    // Calculate bank balance total
    const totalBankBalance = roundMoney(
      accounts.reduce((sum, acc) => sum + acc.balance, 0)
    )

    // Calculate FD total (maturity amounts)
    const totalFDs = roundMoney(
      fixedDeposits.reduce((sum, fd) => sum + fd.maturityAmount, 0)
    )

    // Calculate MF total value
    const totalMFValue = roundMoney(
      mfHoldings.reduce((sum, mf) => sum + (mf.units * mf.currentNAV), 0)
    )

    // Calculate Share total value
    const totalShareValue = roundMoney(
      shareHoldings.reduce((sum, sh) => sum + (sh.qty * sh.cmp), 0)
    )

    // Calculate net worth
    const netWorth = roundMoney(totalBankBalance + totalFDs + totalMFValue + totalShareValue)

    // Calculate entity breakdown
    const entityBreakdown = {
      personal: roundMoney(
        accounts.filter(a => a.entity === 'personal').reduce((s, a) => s + a.balance, 0) +
        fixedDeposits.filter(fd => fd.entity === 'personal').reduce((s, fd) => s + fd.maturityAmount, 0) +
        mfHoldings.filter(mf => mf.entity === 'personal').reduce((s, mf) => s + mf.units * mf.currentNAV, 0) +
        shareHoldings.filter(sh => sh.entity === 'personal').reduce((s, sh) => s + sh.qty * sh.cmp, 0)
      ),
      huf: roundMoney(
        accounts.filter(a => a.entity === 'huf').reduce((s, a) => s + a.balance, 0) +
        fixedDeposits.filter(fd => fd.entity === 'huf').reduce((s, fd) => s + fd.maturityAmount, 0) +
        mfHoldings.filter(mf => mf.entity === 'huf').reduce((s, mf) => s + mf.units * mf.currentNAV, 0) +
        shareHoldings.filter(sh => sh.entity === 'huf').reduce((s, sh) => s + sh.qty * sh.cmp, 0)
      ),
      firm: roundMoney(
        accounts.filter(a => a.entity === 'firm').reduce((s, a) => s + a.balance, 0) +
        fixedDeposits.filter(fd => fd.entity === 'firm').reduce((s, fd) => s + fd.maturityAmount, 0) +
        mfHoldings.filter(mf => mf.entity === 'firm').reduce((s, mf) => s + mf.units * mf.currentNAV, 0) +
        shareHoldings.filter(sh => sh.entity === 'firm').reduce((s, sh) => s + sh.qty * sh.cmp, 0)
      ),
    }

    // Calculate asset allocation
    const totalAssets = totalBankBalance + totalFDs + totalMFValue + totalShareValue
    const assetAllocation: AssetAllocationItem[] = [
      {
        name: 'Bank Balance',
        value: totalAssets > 0 ? roundMoney((totalBankBalance / totalAssets) * 100) : 0,
        amount: totalBankBalance,
        color: '#818CF8',
      },
      {
        name: 'Fixed Deposits',
        value: totalAssets > 0 ? roundMoney((totalFDs / totalAssets) * 100) : 0,
        amount: totalFDs,
        color: '#34D399',
      },
      {
        name: 'Mutual Funds',
        value: totalAssets > 0 ? roundMoney((totalMFValue / totalAssets) * 100) : 0,
        amount: totalMFValue,
        color: '#FBBF24',
      },
      {
        name: 'Shares',
        value: totalAssets > 0 ? roundMoney((totalShareValue / totalAssets) * 100) : 0,
        amount: totalShareValue,
        color: '#FB923C',
      },
    ]

    // Calculate savings rate (income vs expenses from transactions)
    const totalIncome = roundMoney(
      transactions
        .filter(tx => tx.category === 'Salary' || tx.category === 'Dividend' || tx.category === 'FD Interest')
        .reduce((sum, tx) => sum + tx.credit, 0)
    )
    const totalExpenses = roundMoney(
      transactions
        .filter(tx => tx.category !== 'Transfer' && tx.category !== 'FD Creation' && tx.category !== 'Investment')
        .reduce((sum, tx) => sum + tx.debit, 0)
    )
    const savingsRate = totalIncome > 0 
      ? roundMoney(((totalIncome - totalExpenses) / totalIncome) * 100) 
      : 0

    // Calculate tax compliance (LTCG usage)
    const totalLTCGBooked = roundMoney(
      ltcgRecords.reduce((sum, ltcg) => sum + ltcg.booked, 0)
    )
    const totalLTCGLimit = roundMoney(
      ltcgRecords.reduce((sum, ltcg) => sum + ltcg.limit, 0)
    )
    const taxCompliance = totalLTCGLimit > 0 
      ? Math.min(100, roundMoney((totalLTCGBooked / totalLTCGLimit) * 100)) 
      : 100

    // Calculate diversification score
    // Score based on: asset spread across categories, entity distribution
    let diversificationScore = 0
    const assetCount = assetAllocation.filter(a => a.amount > 0).length
    const entityCount = [entityBreakdown.personal, entityBreakdown.huf, entityBreakdown.firm].filter(e => e > 0).length
    
    // Asset diversification (max 50 points)
    diversificationScore += Math.min(50, assetCount * 12.5)
    
    // Entity diversification (max 30 points)
    diversificationScore += Math.min(30, entityCount * 10)
    
    // Sector diversification in shares (max 20 points)
    const sectors = new Set(shareHoldings.map(sh => sh.sector))
    diversificationScore += Math.min(20, sectors.size * 4)
    
    diversificationScore = Math.min(100, roundMoney(diversificationScore))

    // Check for maturing FDs
    const today = new Date()
    today.setHours(0, 0, 0, 0)
    const fdMaturityHandled = fixedDeposits.every(fd => {
      const [day, month, year] = fd.maturityDate.split('-').map(Number)
      const maturityDate = new Date(year, month - 1, day)
      const daysUntilMaturity = Math.ceil((maturityDate.getTime() - today.getTime()) / (1000 * 60 * 60 * 24))
      // FD is either matured (handled) or has more than 30 days
      return daysUntilMaturity <= 0 || daysUntilMaturity > 30
    })

    const netWorthData: NetWorthData = {
      netWorth,
      totalBankBalance,
      totalFDs,
      totalMFValue,
      totalShareValue,
      entityBreakdown,
      assetAllocation,
      savingsRate,
      taxCompliance,
      diversificationScore,
      fdMaturityHandled,
    }

    return NextResponse.json<ApiResponse<NetWorthData>>({
      data: netWorthData,
    })
  } catch (error) {
    console.error('Error calculating net worth:', error)
    return NextResponse.json<ApiResponse<never>>(
      { error: 'Failed to calculate net worth' },
      { status: 500 }
    )
  }
}
