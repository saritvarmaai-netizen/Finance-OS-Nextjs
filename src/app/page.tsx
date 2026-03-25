'use client'

import { useMemo } from 'react'
import { 
  Activity, 
  IndianRupee, 
  TrendingUp, 
  Receipt,
  ArrowUpRight,
  ArrowDownRight,
  RefreshCw
} from 'lucide-react'
import { 
  PieChart, 
  Pie, 
  Cell, 
  ResponsiveContainer, 
  Tooltip,
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Legend
} from 'recharts'
import { 
  StatBox, 
  HealthScore, 
  ActionQueue, 
  EntityBadge, 
  GainDisplay,
  EmptyState,
  SectionLabel
} from '@/components/shared'
import { 
  useNetWorth, 
  useAccounts, 
  useTransactions, 
  useFDs,
  useMFHoldings,
  useShareHoldings,
  useLTCGRecords
} from '@/hooks'
import { 
  fmt, 
  fmtPct, 
  getGreeting, 
  formatDate, 
  formatDateReadable,
  getCurrentFY,
  daysLeft,
  calculateLTCGTax
} from '@/lib/utils'
import type { ActionQueueItem, Transaction, AssetAllocationItem } from '@/types'
import { ENTITY_MAP } from '@/types'

export default function Dashboard() {
  const { data: netWorthData, loading: netWorthLoading } = useNetWorth()
  const { data: accounts } = useAccounts()
  const { data: transactions } = useTransactions({ limit: 10 })
  const { data: fds } = useFDs()
  const { data: mfHoldings } = useMFHoldings()
  const { data: shareHoldings } = useShareHoldings()
  const { data: ltcgRecords } = useLTCGRecords({ fy: getCurrentFY() })

  // Calculate health score
  const healthScore = useMemo(() => {
    if (!netWorthData) return 0
    let score = 50 // Base score
    
    // Savings rate contribution (max 20 points)
    if (netWorthData.savingsRate > 30) score += 20
    else if (netWorthData.savingsRate > 20) score += 15
    else if (netWorthData.savingsRate > 10) score += 10
    
    // Tax compliance (max 15 points)
    score += Math.min(15, netWorthData.taxCompliance * 0.15)
    
    // Diversification (max 15 points)
    score += Math.min(15, netWorthData.diversificationScore * 0.15)
    
    return Math.min(100, Math.round(score))
  }, [netWorthData])

  // Calculate total investments
  const totalInvestments = useMemo(() => {
    const mfValue = mfHoldings.reduce((sum, h) => sum + (h.currentValue || 0), 0)
    const shareValue = shareHoldings.reduce((sum, h) => sum + (h.currentValue || 0), 0)
    return mfValue + shareValue
  }, [mfHoldings, shareHoldings])

  // Calculate tax position
  const taxPosition = useMemo(() => {
    const ltcgBooked = ltcgRecords.reduce((sum, r) => sum + r.booked, 0)
    const ltcgLimit = 125000
    const ltcgTax = calculateLTCGTax(ltcgBooked)
    return { booked: ltcgBooked, limit: ltcgLimit, tax: ltcgTax }
  }, [ltcgRecords])

  // Generate action queue items
  const actionItems = useMemo<ActionQueueItem[]>(() => {
    const items: ActionQueueItem[] = []
    
    // Check maturing FDs
    fds.forEach(fd => {
      const days = daysLeft(fd.maturityDate)
      if (days <= 30 && days > 0) {
        items.push({
          id: `fd-${fd.id}`,
          icon: '🏦',
          priority: days <= 7 ? 'HIGH' : 'MEDIUM',
          title: `FD Maturing Soon`,
          description: `${fd.account?.bank || 'Bank'} FD of ₹${fmt(fd.principal, true)} matures in ${days} days`,
          impact: `₹${fmt(fd.maturityAmount, true)} maturity amount`,
          deadline: fd.maturityDate
        })
      }
    })
    
    // Check LTCG harvesting opportunity
    if (taxPosition.booked < taxPosition.limit * 0.8) {
      const remaining = taxPosition.limit - taxPosition.booked
      items.push({
        id: 'ltcg-harvest',
        icon: '📈',
        priority: 'OPPORTUNITY',
        title: 'LTCG Harvesting Opportunity',
        description: `Book ₹${fmt(remaining, true)} more LTCG tax-free this FY`,
        impact: `Save ₹${fmt(remaining * 0.125, true)} in taxes`,
        deadline: '31 Mar'
      })
    }
    
    // Check FD reinvestment opportunities
    const totalBankBalance = accounts.reduce((sum, a) => sum + a.balance, 0)
    if (totalBankBalance > 100000) {
      items.push({
        id: 'fd-invest',
        icon: '💰',
        priority: 'LOW',
        title: 'Idle Cash Detected',
        description: `${fmt(totalBankBalance, true)} sitting in savings accounts`,
        impact: 'Potential FD returns at 7%+',
        deadline: 'Anytime'
      })
    }
    
    return items
  }, [fds, taxPosition, accounts])

  // Prepare income vs expenses data (mock data for 12 months)
  const incomeExpenseData = useMemo(() => {
    const months = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec']
    const totalInflow = accounts.reduce((sum, a) => sum + a.monthlyInflow, 0)
    const totalOutflow = accounts.reduce((sum, a) => sum + a.monthlyOutflow, 0)
    
    return months.map(month => ({
      month,
      Income: totalInflow || Math.floor(Math.random() * 50000) + 80000,
      Expenses: totalOutflow || Math.floor(Math.random() * 30000) + 40000
    }))
  }, [accounts])

  // Asset allocation data
  const assetAllocation = useMemo((): AssetAllocationItem[] => {
    if (!netWorthData?.assetAllocation?.length) {
      return [
        { name: 'Bank Balance', value: 30, amount: 300000, color: 'var(--gold)' },
        { name: 'Fixed Deposits', value: 25, amount: 250000, color: 'var(--personal)' },
        { name: 'Mutual Funds', value: 30, amount: 300000, color: 'var(--green)' },
        { name: 'Shares', value: 15, amount: 150000, color: 'var(--huf)' }
      ]
    }
    return netWorthData.assetAllocation
  }, [netWorthData])

  // Recent transactions grouped by entity
  const recentTransactions = useMemo(() => {
    return transactions.slice(0, 8)
  }, [transactions])

  if (netWorthLoading) {
    return (
      <div className="p-6 lg:p-8">
        <div className="animate-pulse space-y-6">
          <div className="h-8 w-48 bg-[var(--surface2)] rounded" />
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
            {[1, 2, 3, 4].map(i => (
              <div key={i} className="h-32 bg-[var(--surface2)] rounded-xl" />
            ))}
          </div>
        </div>
      </div>
    )
  }

  return (
    <div className="p-4 lg:p-6 space-y-6">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-playfair font-bold text-[var(--text)]">
            {getGreeting()}
          </h1>
          <p className="text-sm text-[var(--text2)] mt-1">
            {formatDate(new Date())} • FY {getCurrentFY()}
          </p>
        </div>
        <button className="btn-ghost flex items-center gap-2">
          <RefreshCw className="w-4 h-4" />
          <span className="hidden sm:inline">Refresh</span>
        </button>
      </div>

      {/* Row 1 - Stat Boxes */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
        <StatBox
          label="Health Score"
          value={healthScore}
          subtitle="Financial wellness"
          icon={Activity}
          valueColor={healthScore >= 70 ? 'text-[var(--green)]' : healthScore >= 50 ? 'text-[var(--amber)]' : 'text-[var(--red)]'}
        />
        <StatBox
          label="Net Worth"
          value={fmt(netWorthData?.netWorth || 0, true)}
          subtitle="Across all entities"
          icon={IndianRupee}
          valueColor="text-[var(--gold)]"
        />
        <StatBox
          label="Total Investments"
          value={fmt(totalInvestments, true)}
          subtitle="MF + Shares"
          icon={TrendingUp}
          valueColor="text-[var(--green)]"
        />
        <StatBox
          label="Tax Position"
          value={fmt(taxPosition.tax, true)}
          subtitle={`LTCG: ${fmt(taxPosition.booked)}/${fmt(taxPosition.limit)}`}
          icon={Receipt}
          valueColor={taxPosition.tax > 0 ? 'text-[var(--red)]' : 'text-[var(--green)]'}
        />
      </div>

      {/* Row 2 - Action Queue + Income vs Expenses */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Action Queue */}
        <div className="card p-4">
          <SectionLabel badge={actionItems.length}>Action Queue</SectionLabel>
          <div className="mt-4 max-h-80 overflow-y-auto">
            {actionItems.length > 0 ? (
              <ActionQueue items={actionItems} />
            ) : (
              <EmptyState
                icon="✅"
                title="All Caught Up!"
                description="No pending actions at the moment"
              />
            )}
          </div>
        </div>

        {/* Income vs Expenses Chart */}
        <div className="card p-4">
          <SectionLabel>Income vs Expenses</SectionLabel>
          <div className="mt-4 h-72">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={incomeExpenseData}>
                <CartesianGrid strokeDasharray="3 3" stroke="var(--border)" />
                <XAxis 
                  dataKey="month" 
                  stroke="var(--text3)" 
                  fontSize={11}
                />
                <YAxis 
                  stroke="var(--text3)" 
                  fontSize={11}
                  tickFormatter={(v) => `₹${v/1000}K`}
                />
                <Tooltip 
                  contentStyle={{ 
                    backgroundColor: 'var(--surface)', 
                    border: '1px solid var(--border)',
                    borderRadius: '8px'
                  }}
                  formatter={(value: number) => fmt(value)}
                />
                <Legend />
                <Bar dataKey="Income" fill="var(--green)" radius={[4, 4, 0, 0]} />
                <Bar dataKey="Expenses" fill="var(--red)" radius={[4, 4, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>
      </div>

      {/* Row 3 - Asset Allocation + Recent Transactions */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Asset Allocation */}
        <div className="card p-4">
          <SectionLabel>Asset Allocation</SectionLabel>
          <div className="mt-4 flex items-center gap-6">
            <div className="w-40 h-40">
              <ResponsiveContainer width="100%" height="100%">
                <PieChart>
                  <Pie
                    data={assetAllocation}
                    cx="50%"
                    cy="50%"
                    innerRadius={50}
                    outerRadius={70}
                    paddingAngle={2}
                    dataKey="value"
                  >
                    {assetAllocation.map((entry, index) => (
                      <Cell key={`cell-${index}`} fill={entry.color} />
                    ))}
                  </Pie>
                  <Tooltip 
                    formatter={(value: number, name: string) => [`${value}%`, name]}
                    contentStyle={{ 
                      backgroundColor: 'var(--surface)', 
                      border: '1px solid var(--border)',
                      borderRadius: '8px'
                    }}
                  />
                </PieChart>
              </ResponsiveContainer>
            </div>
            <div className="flex-1 space-y-3">
              {assetAllocation.map((item, idx) => (
                <div key={idx} className="flex items-center justify-between">
                  <div className="flex items-center gap-2">
                    <div 
                      className="w-3 h-3 rounded-full" 
                      style={{ backgroundColor: item.color }}
                    />
                    <span className="text-sm text-[var(--text)]">{item.name}</span>
                  </div>
                  <div className="text-right">
                    <span className="text-sm font-mono text-[var(--text)]">
                      {fmt(item.amount, true)}
                    </span>
                    <span className="text-xs text-[var(--text3)] ml-2">
                      {item.value}%
                    </span>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>

        {/* Recent Transactions */}
        <div className="card p-4">
          <SectionLabel badge={transactions.length}>Recent Transactions</SectionLabel>
          <div className="mt-4 overflow-x-auto">
            {recentTransactions.length > 0 ? (
              <table className="table-dark">
                <thead>
                  <tr>
                    <th>Date</th>
                    <th>Description</th>
                    <th>Entity</th>
                    <th className="text-right">Amount</th>
                  </tr>
                </thead>
                <tbody>
                  {recentTransactions.map((tx) => (
                    <tr key={tx.id}>
                      <td className="text-xs text-[var(--text2)]">
                        {formatDateReadable(tx.date)}
                      </td>
                      <td>
                        <div>
                          <p className="text-sm text-[var(--text)] truncate max-w-32">
                            {tx.description}
                          </p>
                          <p className="text-xs text-[var(--text3)]">{tx.category}</p>
                        </div>
                      </td>
                      <td>
                        <EntityBadge entity={tx.entity} />
                      </td>
                      <td className="text-right">
                        {tx.credit > 0 ? (
                          <span className="text-[var(--green)] font-mono text-sm">
                            +{fmt(tx.credit)}
                          </span>
                        ) : (
                          <span className="text-[var(--red)] font-mono text-sm">
                            -{fmt(tx.debit)}
                          </span>
                        )}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            ) : (
              <EmptyState
                icon="📋"
                title="No Transactions"
                description="Add your first transaction to get started"
              />
            )}
          </div>
        </div>
      </div>
    </div>
  )
}
