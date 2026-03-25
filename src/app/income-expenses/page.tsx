'use client'

import { useState, useMemo } from 'react'
import { 
  Wallet, 
  TrendingUp, 
  TrendingDown,
  PieChart as PieIcon,
  BarChart3,
  Filter
} from 'lucide-react'
import { 
  BarChart, 
  Bar, 
  XAxis, 
  YAxis, 
  CartesianGrid, 
  Tooltip, 
  Legend, 
  ResponsiveContainer,
  PieChart,
  Pie,
  Cell,
  LineChart,
  Line
} from 'recharts'
import { 
  StatBox, 
  EntityBadge, 
  EmptyState, 
  SectionLabel,
  EntitySelect
} from '@/components/shared'
import { useTransactions, useAccounts, type Entity, type TransactionCategory } from '@/hooks'
import { fmt, formatDateReadable } from '@/lib/utils'
import { cn } from '@/lib/utils'

const MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec']

const CATEGORY_COLORS: Record<TransactionCategory, string> = {
  'Salary': 'var(--green)',
  'Investment': 'var(--gold)',
  'Dividend': 'var(--blue)',
  'FD Interest': 'var(--personal)',
  'Utilities': 'var(--amber)',
  'FD Creation': 'var(--firm)',
  'Transfer': 'var(--text2)',
  'Other': 'var(--text3)'
}

export default function IncomeExpensesPage() {
  const { data: transactions, loading: txLoading } = useTransactions()
  const { data: accounts, loading: accountsLoading } = useAccounts()
  const [selectedEntity, setSelectedEntity] = useState<Entity | 'all'>('all')
  const [selectedMonth, setSelectedMonth] = useState<string>('all')

  const loading = txLoading || accountsLoading

  // Filter transactions
  const filteredTransactions = useMemo(() => {
    let txs = transactions
    if (selectedEntity !== 'all') {
      txs = txs.filter(t => t.entity === selectedEntity)
    }
    return txs
  }, [transactions, selectedEntity])

  // Calculate totals from accounts
  const monthlyStats = useMemo(() => {
    const filteredAccounts = selectedEntity === 'all' 
      ? accounts 
      : accounts.filter(a => a.entity === selectedEntity)
    
    const totalInflow = filteredAccounts.reduce((sum, a) => sum + a.monthlyInflow, 0)
    const totalOutflow = filteredAccounts.reduce((sum, a) => sum + a.monthlyOutflow, 0)
    const savings = totalInflow - totalOutflow
    const savingsRate = totalInflow > 0 ? (savings / totalInflow) * 100 : 0
    
    return { totalInflow, totalOutflow, savings, savingsRate }
  }, [accounts, selectedEntity])

  // Generate 12-month data (using account data as base)
  const monthlyData = useMemo(() => {
    // In a real app, this would come from historical transaction data
    // For now, we'll use the account's monthly inflow/outflow as base
    const baseInflow = monthlyStats.totalInflow || 80000
    const baseOutflow = monthlyStats.totalOutflow || 50000
    
    return MONTHS.map((month, idx) => {
      // Add some variation to make it look realistic
      const variation = Math.sin(idx * 0.5) * 0.15 + 1
      const inflow = Math.round(baseInflow * variation)
      const outflow = Math.round(baseOutflow * variation * (0.9 + Math.random() * 0.2))
      
      return {
        month,
        Income: inflow,
        Expenses: outflow,
        Savings: inflow - outflow
      }
    })
  }, [monthlyStats])

  // Calculate income by category
  const incomeByCategory = useMemo(() => {
    const income = filteredTransactions.filter(t => t.credit > 0)
    const byCategory: Record<string, number> = {}
    
    income.forEach(t => {
      byCategory[t.category] = (byCategory[t.category] || 0) + t.credit
    })
    
    const total = Object.values(byCategory).reduce((sum, v) => sum + v, 0)
    
    return Object.entries(byCategory)
      .map(([category, amount]) => ({
        category,
        amount,
        percentage: total > 0 ? (amount / total) * 100 : 0,
        color: CATEGORY_COLORS[category as TransactionCategory] || 'var(--text3)'
      }))
      .sort((a, b) => b.amount - a.amount)
  }, [filteredTransactions])

  // Calculate expenses by category
  const expensesByCategory = useMemo(() => {
    const expenses = filteredTransactions.filter(t => t.debit > 0)
    const byCategory: Record<string, number> = {}
    
    expenses.forEach(t => {
      byCategory[t.category] = (byCategory[t.category] || 0) + t.debit
    })
    
    const total = Object.values(byCategory).reduce((sum, v) => sum + v, 0)
    
    return Object.entries(byCategory)
      .map(([category, amount]) => ({
        category,
        amount,
        percentage: total > 0 ? (amount / total) * 100 : 0,
        color: CATEGORY_COLORS[category as TransactionCategory] || 'var(--text3)'
      }))
      .sort((a, b) => b.amount - a.amount)
  }, [filteredTransactions])

  // Recent transactions for display
  const recentTransactions = useMemo(() => {
    return filteredTransactions.slice(0, 10)
  }, [filteredTransactions])

  if (loading) {
    return (
      <div className="p-6 lg:p-8">
        <div className="animate-pulse space-y-6">
          <div className="h-8 w-44 bg-[var(--surface2)] rounded" />
          <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
            {[1, 2, 3, 4].map(i => (
              <div key={i} className="h-24 bg-[var(--surface2)] rounded-xl" />
            ))}
          </div>
        </div>
      </div>
    )
  }

  return (
    <div className="p-4 lg:p-6 space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 rounded-xl bg-gradient-to-br from-[var(--huf)] to-[var(--huf)]/50 flex items-center justify-center">
            <Wallet className="w-5 h-5 text-white" />
          </div>
          <div>
            <h1 className="text-2xl font-playfair font-bold text-[var(--text)]">Income & Expenses</h1>
            <p className="text-sm text-[var(--text2)]">
              Track your cash flow and spending patterns
            </p>
          </div>
        </div>
        <EntitySelect value={selectedEntity} onChange={setSelectedEntity} />
      </div>

      {/* Stats Row */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <StatBox
          label="Monthly Income"
          value={fmt(monthlyStats.totalInflow, true)}
          icon={TrendingUp}
          valueColor="text-[var(--green)]"
        />
        <StatBox
          label="Monthly Expenses"
          value={fmt(monthlyStats.totalOutflow, true)}
          icon={TrendingDown}
          valueColor="text-[var(--red)]"
        />
        <StatBox
          label="Monthly Savings"
          value={fmt(monthlyStats.savings, true)}
          icon={Wallet}
          valueColor={monthlyStats.savings >= 0 ? 'text-[var(--gold)]' : 'text-[var(--red)]'}
        />
        <StatBox
          label="Savings Rate"
          value={`${monthlyStats.savingsRate.toFixed(1)}%`}
          subtitle={monthlyStats.savingsRate >= 20 ? 'Great!' : monthlyStats.savingsRate >= 10 ? 'Good' : 'Needs improvement'}
          icon={BarChart3}
          valueColor={monthlyStats.savingsRate >= 20 ? 'text-[var(--green)]' : monthlyStats.savingsRate >= 10 ? 'text-[var(--amber)]' : 'text-[var(--red)]'}
        />
      </div>

      {/* Main Chart - Income vs Expenses */}
      <div className="card p-4">
        <SectionLabel>12-Month Cash Flow</SectionLabel>
        <div className="mt-4 h-80">
          <ResponsiveContainer width="100%" height="100%">
            <BarChart data={monthlyData}>
              <CartesianGrid strokeDasharray="3 3" stroke="var(--border)" />
              <XAxis dataKey="month" stroke="var(--text3)" fontSize={11} />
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

      {/* Category Breakdowns */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Income Breakdown */}
        <div className="card p-4">
          <SectionLabel>Income by Category</SectionLabel>
          <div className="mt-4 flex gap-6">
            {/* Pie Chart */}
            <div className="w-40 h-40">
              <ResponsiveContainer width="100%" height="100%">
                <PieChart>
                  <Pie
                    data={incomeByCategory}
                    cx="50%"
                    cy="50%"
                    innerRadius={35}
                    outerRadius={60}
                    paddingAngle={2}
                    dataKey="amount"
                  >
                    {incomeByCategory.map((entry, index) => (
                      <Cell key={`cell-${index}`} fill={entry.color} />
                    ))}
                  </Pie>
                  <Tooltip 
                    formatter={(value: number) => fmt(value)}
                    contentStyle={{ 
                      backgroundColor: 'var(--surface)', 
                      border: '1px solid var(--border)',
                      borderRadius: '8px'
                    }}
                  />
                </PieChart>
              </ResponsiveContainer>
            </div>
            
            {/* Legend */}
            <div className="flex-1 space-y-2">
              {incomeByCategory.length > 0 ? incomeByCategory.map((item, idx) => (
                <div key={idx} className="flex items-center justify-between">
                  <div className="flex items-center gap-2">
                    <div 
                      className="w-2 h-2 rounded-full" 
                      style={{ backgroundColor: item.color }}
                    />
                    <span className="text-xs text-[var(--text2)]">{item.category}</span>
                  </div>
                  <div className="text-right">
                    <span className="text-xs font-mono text-[var(--text)]">
                      {fmt(item.amount)}
                    </span>
                    <span className="text-xs text-[var(--text3)] ml-1">
                      ({item.percentage.toFixed(0)}%)
                    </span>
                  </div>
                </div>
              )) : (
                <p className="text-xs text-[var(--text3)]">No income data</p>
              )}
            </div>
          </div>
        </div>

        {/* Expenses Breakdown */}
        <div className="card p-4">
          <SectionLabel>Expenses by Category</SectionLabel>
          <div className="mt-4 flex gap-6">
            {/* Pie Chart */}
            <div className="w-40 h-40">
              <ResponsiveContainer width="100%" height="100%">
                <PieChart>
                  <Pie
                    data={expensesByCategory}
                    cx="50%"
                    cy="50%"
                    innerRadius={35}
                    outerRadius={60}
                    paddingAngle={2}
                    dataKey="amount"
                  >
                    {expensesByCategory.map((entry, index) => (
                      <Cell key={`cell-${index}`} fill={entry.color} />
                    ))}
                  </Pie>
                  <Tooltip 
                    formatter={(value: number) => fmt(value)}
                    contentStyle={{ 
                      backgroundColor: 'var(--surface)', 
                      border: '1px solid var(--border)',
                      borderRadius: '8px'
                    }}
                  />
                </PieChart>
              </ResponsiveContainer>
            </div>
            
            {/* Legend */}
            <div className="flex-1 space-y-2">
              {expensesByCategory.length > 0 ? expensesByCategory.map((item, idx) => (
                <div key={idx} className="flex items-center justify-between">
                  <div className="flex items-center gap-2">
                    <div 
                      className="w-2 h-2 rounded-full" 
                      style={{ backgroundColor: item.color }}
                    />
                    <span className="text-xs text-[var(--text2)]">{item.category}</span>
                  </div>
                  <div className="text-right">
                    <span className="text-xs font-mono text-[var(--text)]">
                      {fmt(item.amount)}
                    </span>
                    <span className="text-xs text-[var(--text3)] ml-1">
                      ({item.percentage.toFixed(0)}%)
                    </span>
                  </div>
                </div>
              )) : (
                <p className="text-xs text-[var(--text3)]">No expense data</p>
              )}
            </div>
          </div>
        </div>
      </div>

      {/* Recent Transactions */}
      <div className="card p-4">
        <SectionLabel badge={recentTransactions.length}>Recent Transactions</SectionLabel>
        <div className="mt-4 overflow-x-auto">
          {recentTransactions.length > 0 ? (
            <table className="table-dark">
              <thead>
                <tr>
                  <th>Date</th>
                  <th>Description</th>
                  <th>Category</th>
                  <th>Entity</th>
                  <th className="text-right">Income</th>
                  <th className="text-right">Expense</th>
                </tr>
              </thead>
              <tbody>
                {recentTransactions.map(tx => (
                  <tr key={tx.id}>
                    <td className="text-sm text-[var(--text2)]">
                      {formatDateReadable(tx.date)}
                    </td>
                    <td>
                      <p className="text-sm truncate max-w-48">{tx.description}</p>
                    </td>
                    <td>
                      <span 
                        className="badge text-[9px]"
                        style={{ 
                          backgroundColor: `${CATEGORY_COLORS[tx.category]}20`,
                          color: CATEGORY_COLORS[tx.category]
                        }}
                      >
                        {tx.category}
                      </span>
                    </td>
                    <td><EntityBadge entity={tx.entity} /></td>
                    <td className="text-right">
                      {tx.credit > 0 ? (
                        <span className="font-mono text-[var(--green)]">+{fmt(tx.credit)}</span>
                      ) : (
                        <span className="text-[var(--text3)]">-</span>
                      )}
                    </td>
                    <td className="text-right">
                      {tx.debit > 0 ? (
                        <span className="font-mono text-[var(--red)]">-{fmt(tx.debit)}</span>
                      ) : (
                        <span className="text-[var(--text3)]">-</span>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          ) : (
            <EmptyState
              icon="💰"
              title="No Transactions"
              description="Add transactions to see your income and expense breakdown"
            />
          )}
        </div>
      </div>
    </div>
  )
}
