'use client'

import { useState, useMemo } from 'react'
import { 
  Receipt, 
  Calendar, 
  TrendingUp,
  AlertTriangle,
  CheckCircle,
  Lightbulb,
  ArrowRight
} from 'lucide-react'
import { 
  StatBox, 
  EntityBadge, 
  EmptyState, 
  SectionLabel,
  EntitySelect,
  UsageBar,
  ProgressBar
} from '@/components/shared'
import { useLTCGRecords, useAccounts, useFDs, type Entity } from '@/hooks'
import { 
  fmt, 
  fmtPct, 
  getCurrentFY, 
  daysUntilFYEnd,
  formatDateReadable,
  calculateNewRegimeTax,
  calculateLTCGTax
} from '@/lib/utils'
import { cn } from '@/lib/utils'

// Tax regime comparison data
const TAX_REGIME_DATA = {
  new: {
    name: 'New Tax Regime (FY 2025-26)',
    slabs: [
      { min: 0, max: 300000, rate: 0 },
      { min: 300001, max: 700000, rate: 5 },
      { min: 700001, max: 1000000, rate: 10 },
      { min: 1000001, max: 1200000, rate: 15 },
      { min: 1200001, max: 1500000, rate: 20 },
      { min: 1500001, max: Infinity, rate: 30 },
    ],
    deductions: false,
    standardDeduction: 75000,
    rebate: true,
  },
  old: {
    name: 'Old Tax Regime',
    slabs: [
      { min: 0, max: 250000, rate: 0 },
      { min: 250001, max: 500000, rate: 5 },
      { min: 500001, max: 1000000, rate: 20 },
      { min: 1000001, max: Infinity, rate: 30 },
    ],
    deductions: true,
    standardDeduction: 50000,
    rebate: false,
  }
}

// Advance tax due dates
const ADVANCE_TAX_DATES = [
  { date: '15 Jun', percentage: 15, label: '1st Installment' },
  { date: '15 Sep', percentage: 45, label: '2nd Installment' },
  { date: '15 Dec', percentage: 75, label: '3rd Installment' },
  { date: '15 Mar', percentage: 100, label: '4th Installment' },
]

export default function IncomeTaxPage() {
  const currentFY = getCurrentFY()
  const { data: ltcgRecords, loading: ltcgLoading } = useLTCGRecords({ fy: currentFY })
  const { data: accounts } = useAccounts()
  const { data: fds } = useFDs()
  
  const [selectedEntity, setSelectedEntity] = useState<Entity | 'all'>('all')
  const [annualIncome, setAnnualIncome] = useState(1500000)
  const [deductions80C, setDeductions80C] = useState(150000)

  // Filter by entity
  const filteredLTCG = useMemo(() => {
    if (selectedEntity === 'all') return ltcgRecords
    return ltcgRecords.filter(r => r.entity === selectedEntity)
  }, [ltcgRecords, selectedEntity])

  // Calculate LTCG stats
  const ltcgStats = useMemo(() => {
    const booked = filteredLTCG.reduce((sum, r) => sum + r.booked, 0)
    const limit = 125000 // FY 2025-26 limit
    const remaining = Math.max(0, limit - booked)
    const tax = calculateLTCGTax(booked)
    
    return { booked, limit, remaining, tax }
  }, [filteredLTCG])

  // Calculate estimated TDS from FDs
  const tdsStats = useMemo(() => {
    const filteredFDs = selectedEntity === 'all' ? fds : fds.filter(fd => fd.entity === selectedEntity)
    const totalTDS = filteredFDs.reduce((sum, fd) => sum + fd.tdsExpected, 0)
    return { totalTDS }
  }, [fds, selectedEntity])

  // Tax regime comparison
  const taxComparison = useMemo(() => {
    // New regime calculation
    const newTaxableIncome = annualIncome - TAX_REGIME_DATA.new.standardDeduction
    const newTax = calculateNewRegimeTax(newTaxableIncome)
    
    // Old regime calculation (simplified)
    const oldTaxableIncome = Math.max(0, annualIncome - TAX_REGIME_DATA.old.standardDeduction - deductions80C)
    let oldTax = 0
    let remaining = oldTaxableIncome
    for (const slab of TAX_REGIME_DATA.old.slabs) {
      const taxable = Math.min(remaining, slab.max - slab.min + 1)
      if (taxable > 0) {
        oldTax += taxable * (slab.rate / 100)
      }
      remaining -= taxable
      if (remaining <= 0) break
    }
    oldTax = Math.round(oldTax * 1.04) // Add cess
    
    return {
      newRegime: newTax,
      oldRegime: oldTax,
      savings: oldTax - newTax,
      recommended: newTax <= oldTax ? 'new' : 'old'
    }
  }, [annualIncome, deductions80C])

  // Calculate next advance tax installment
  const advanceTaxStatus = useMemo(() => {
    const now = new Date()
    const currentMonth = now.getMonth()
    const currentDay = now.getDate()
    
    let nextInstallment = ADVANCE_TAX_DATES[0]
    let percentagePaid = 0
    
    if (currentMonth > 2 && currentMonth < 6) { // Apr-Jun
      nextInstallment = ADVANCE_TAX_DATES[0]
      percentagePaid = 0
    } else if (currentMonth > 5 && currentMonth < 8) { // Jul-Sep
      nextInstallment = ADVANCE_TAX_DATES[1]
      percentagePaid = 15
    } else if (currentMonth > 7 && currentMonth < 11) { // Oct-Dec
      nextInstallment = ADVANCE_TAX_DATES[2]
      percentagePaid = 45
    } else if (currentMonth > 10 || currentMonth === 0 || currentMonth === 1 || currentMonth === 2) { // Jan-Mar
      nextInstallment = ADVANCE_TAX_DATES[3]
      percentagePaid = 75
    }
    
    return { nextInstallment, percentagePaid }
  }, [])

  // Days until FY end
  const daysToYearEnd = daysUntilFYEnd(currentFY)

  if (ltcgLoading) {
    return (
      <div className="p-6 lg:p-8">
        <div className="animate-pulse space-y-6">
          <div className="h-8 w-36 bg-[var(--surface2)] rounded" />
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
          <div className="w-10 h-10 rounded-xl bg-gradient-to-br from-[var(--red)] to-[var(--red)]/50 flex items-center justify-center">
            <Receipt className="w-5 h-5 text-white" />
          </div>
          <div>
            <h1 className="text-2xl font-playfair font-bold text-[var(--text)]">Income Tax</h1>
            <p className="text-sm text-[var(--text2)]">
              FY {currentFY} • {daysToYearEnd} days remaining
            </p>
          </div>
        </div>
        <EntitySelect value={selectedEntity} onChange={setSelectedEntity} />
      </div>

      {/* Stats Row */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <StatBox
          label="LTCG Booked"
          value={fmt(ltcgStats.booked)}
          subtitle={`Limit: ${fmt(ltcgStats.limit)}`}
          icon={TrendingUp}
          valueColor={ltcgStats.booked > ltcgStats.limit ? 'text-[var(--red)]' : 'text-[var(--green)]'}
        />
        <StatBox
          label="LTCG Tax"
          value={fmt(ltcgStats.tax)}
          subtitle={ltcgStats.tax > 0 ? '12.5% above ₹1.25L' : 'No tax liability'}
          icon={Receipt}
          valueColor={ltcgStats.tax > 0 ? 'text-[var(--red)]' : 'text-[var(--green)]'}
        />
        <StatBox
          label="TDS Expected"
          value={fmt(tdsStats.totalTDS)}
          subtitle="From all FDs"
          icon={Receipt}
          valueColor="text-[var(--amber)]"
        />
        <StatBox
          label="Estimated Tax"
          value={fmt(taxComparison.newRegime)}
          subtitle={`New regime`}
          icon={Receipt}
          valueColor="text-[var(--gold)]"
        />
      </div>

      {/* Tax Regime Comparison */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <div className="card p-4">
          <SectionLabel>Tax Regime Comparison</SectionLabel>
          <div className="mt-4 space-y-4">
            {/* Income Input */}
            <div className="grid grid-cols-2 gap-4">
              <div>
                <label className="text-xs text-[var(--text3)] mb-1 block">Annual Income</label>
                <input
                  type="number"
                  value={annualIncome}
                  onChange={(e) => setAnnualIncome(Number(e.target.value))}
                  className="input-dark w-full"
                />
              </div>
              <div>
                <label className="text-xs text-[var(--text3)] mb-1 block">80C Deductions (Old)</label>
                <input
                  type="number"
                  value={deductions80C}
                  onChange={(e) => setDeductions80C(Number(e.target.value))}
                  className="input-dark w-full"
                />
              </div>
            </div>

            {/* Comparison Cards */}
            <div className="grid grid-cols-2 gap-4">
              <div className={cn(
                'p-4 rounded-xl border-2 transition-all',
                taxComparison.recommended === 'new' 
                  ? 'border-[var(--green)] bg-[rgba(34,197,94,0.1)]' 
                  : 'border-[var(--border)] bg-[var(--surface2)]'
              )}>
                <div className="flex items-center justify-between mb-2">
                  <span className="text-xs font-medium text-[var(--text2)]">New Regime</span>
                  {taxComparison.recommended === 'new' && (
                    <span className="badge badge-green text-[9px]">Recommended</span>
                  )}
                </div>
                <p className="text-xl font-bold font-playfair text-[var(--text)]">
                  {fmt(taxComparison.newRegime)}
                </p>
                <p className="text-xs text-[var(--text3)] mt-1">
                  Std deduction: ₹75,000
                </p>
              </div>
              
              <div className={cn(
                'p-4 rounded-xl border-2 transition-all',
                taxComparison.recommended === 'old' 
                  ? 'border-[var(--green)] bg-[rgba(34,197,94,0.1)]' 
                  : 'border-[var(--border)] bg-[var(--surface2)]'
              )}>
                <div className="flex items-center justify-between mb-2">
                  <span className="text-xs font-medium text-[var(--text2)]">Old Regime</span>
                  {taxComparison.recommended === 'old' && (
                    <span className="badge badge-green text-[9px]">Recommended</span>
                  )}
                </div>
                <p className="text-xl font-bold font-playfair text-[var(--text)]">
                  {fmt(taxComparison.oldRegime)}
                </p>
                <p className="text-xs text-[var(--text3)] mt-1">
                  With 80C: ₹{deductions80C.toLocaleString('en-IN')}
                </p>
              </div>
            </div>

            {/* Savings */}
            <div className="flex items-center justify-center gap-2 p-3 bg-[var(--surface2)] rounded-lg">
              <ArrowRight className="w-4 h-4 text-[var(--gold)]" />
              <span className="text-sm text-[var(--text2)]">
                {taxComparison.savings >= 0 
                  ? `Save ${fmt(Math.abs(taxComparison.savings))} with New Regime`
                  : `Save ${fmt(Math.abs(taxComparison.savings))} with Old Regime`
                }
              </span>
            </div>
          </div>
        </div>

        {/* Advance Tax Tracker */}
        <div className="card p-4">
          <SectionLabel>Advance Tax Tracker</SectionLabel>
          <div className="mt-4 space-y-4">
            {/* Progress Bar */}
            <div>
              <div className="flex justify-between text-xs mb-2">
                <span className="text-[var(--text2)]">Paid</span>
                <span className="text-[var(--text3)]">{advanceTaxStatus.percentagePaid}%</span>
              </div>
              <ProgressBar 
                value={advanceTaxStatus.percentagePaid} 
                max={100} 
                color="var(--gold)" 
              />
            </div>

            {/* Installment Dates */}
            <div className="space-y-2">
              {ADVANCE_TAX_DATES.map((inst, idx) => {
                const isPast = idx < Math.floor(advanceTaxStatus.percentagePaid / 25)
                const isCurrent = idx === Math.floor(advanceTaxStatus.percentagePaid / 25)
                
                return (
                  <div
                    key={idx}
                    className={cn(
                      'flex items-center justify-between p-3 rounded-lg',
                      isPast && 'bg-[rgba(34,197,94,0.1)] border border-[rgba(34,197,94,0.2)]',
                      isCurrent && 'bg-[rgba(240,165,0,0.1)] border border-[rgba(240,165,0,0.2)]',
                      !isPast && !isCurrent && 'bg-[var(--surface2)]'
                    )}
                  >
                    <div className="flex items-center gap-3">
                      {isPast ? (
                        <CheckCircle className="w-4 h-4 text-[var(--green)]" />
                      ) : isCurrent ? (
                        <Calendar className="w-4 h-4 text-[var(--gold)]" />
                      ) : (
                        <Calendar className="w-4 h-4 text-[var(--text3)]" />
                      )}
                      <div>
                        <p className="text-sm font-medium">{inst.label}</p>
                        <p className="text-xs text-[var(--text3)]">{inst.date}</p>
                      </div>
                    </div>
                    <span className={cn(
                      'text-sm font-mono',
                      isPast ? 'text-[var(--green)]' : isCurrent ? 'text-[var(--gold)]' : 'text-[var(--text3)]'
                    )}>
                      {inst.percentage}%
                    </span>
                  </div>
                )
              })}
            </div>
          </div>
        </div>
      </div>

      {/* LTCG Progress & Harvesting */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <div className="card p-4">
          <SectionLabel>LTCG Progress</SectionLabel>
          <div className="mt-4">
            <UsageBar
              used={ltcgStats.booked}
              limit={ltcgStats.limit}
              label="LTCG Booked"
            />
            
            {/* LTCG Records Table */}
            {filteredLTCG.length > 0 && (
              <div className="mt-4 overflow-x-auto">
                <table className="table-dark">
                  <thead>
                    <tr>
                      <th>Entity</th>
                      <th>Booked</th>
                      <th>Limit</th>
                      <th>Remaining</th>
                    </tr>
                  </thead>
                  <tbody>
                    {filteredLTCG.map(record => (
                      <tr key={record.id}>
                        <td><EntityBadge entity={record.entity} /></td>
                        <td className="font-mono">{fmt(record.booked)}</td>
                        <td className="font-mono text-[var(--text3)]">{fmt(record.limit)}</td>
                        <td className={cn(
                          'font-mono',
                          record.limit - record.booked > 0 ? 'text-[var(--green)]' : 'text-[var(--red)]'
                        )}>
                          {fmt(record.limit - record.booked)}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </div>
        </div>

        {/* Tax Harvesting Suggestions */}
        <div className="card p-4">
          <SectionLabel>Tax Harvesting</SectionLabel>
          <div className="mt-4 space-y-3">
            {/* Harvesting Opportunity */}
            {ltcgStats.remaining > 0 && (
              <div className="p-4 rounded-xl bg-gradient-to-r from-[rgba(34,197,94,0.1)] to-[rgba(34,197,94,0.05)] border border-[rgba(34,197,94,0.2)]">
                <div className="flex items-start gap-3">
                  <Lightbulb className="w-5 h-5 text-[var(--green)] mt-0.5" />
                  <div>
                    <p className="text-sm font-medium text-[var(--text)]">
                      Harvesting Opportunity
                    </p>
                    <p className="text-xs text-[var(--text2)] mt-1">
                      Book up to <span className="text-[var(--green)] font-medium">{fmt(ltcgStats.remaining)}</span> more 
                      in LTCG this financial year with zero tax.
                    </p>
                    <p className="text-xs text-[var(--text3)] mt-2">
                      Potential tax savings: <span className="text-[var(--gold)]">{fmt(ltcgStats.remaining * 0.125)}</span>
                    </p>
                  </div>
                </div>
              </div>
            )}

            {/* Warning if over limit */}
            {ltcgStats.booked > ltcgStats.limit && (
              <div className="p-4 rounded-xl bg-gradient-to-r from-[rgba(244,63,94,0.1)] to-[rgba(244,63,94,0.05)] border border-[rgba(244,63,94,0.2)]">
                <div className="flex items-start gap-3">
                  <AlertTriangle className="w-5 h-5 text-[var(--red)] mt-0.5" />
                  <div>
                    <p className="text-sm font-medium text-[var(--text)]">
                      LTCG Limit Exceeded
                    </p>
                    <p className="text-xs text-[var(--text2)] mt-1">
                      You've exceeded the ₹1.25L exemption limit by {fmt(ltcgStats.booked - ltcgStats.limit)}.
                      Tax liability: <span className="text-[var(--red)]">{fmt(ltcgStats.tax)}</span>
                    </p>
                  </div>
                </div>
              </div>
            )}

            {/* Tips */}
            <div className="space-y-2">
              <div className="flex items-start gap-2 p-3 bg-[var(--surface2)] rounded-lg">
                <CheckCircle className="w-4 h-4 text-[var(--blue)] mt-0.5" />
                <p className="text-xs text-[var(--text2)]">
                  LTCG from equity holdings held for more than 1 year is taxed at 12.5% above ₹1.25L exemption
                </p>
              </div>
              <div className="flex items-start gap-2 p-3 bg-[var(--surface2)] rounded-lg">
                <CheckCircle className="w-4 h-4 text-[var(--blue)] mt-0.5" />
                <p className="text-xs text-[var(--text2)]">
                  Book profits strategically before March 31st to utilize the exemption limit
                </p>
              </div>
              <div className="flex items-start gap-2 p-3 bg-[var(--surface2)] rounded-lg">
                <CheckCircle className="w-4 h-4 text-[var(--blue)] mt-0.5" />
                <p className="text-xs text-[var(--text2)]">
                  Consider buying back after booking to reset the purchase price
                </p>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  )
}
