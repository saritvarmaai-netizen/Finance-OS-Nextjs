'use client'

import { useState, useMemo } from 'react'
import { 
  TrendingDown, 
  BarChart3,
  Lightbulb,
  AlertTriangle,
  CheckCircle,
  Plus,
  Pencil,
  Trash2
} from 'lucide-react'
import { 
  EntityBadge, 
  EmptyState, 
  SectionLabel,
  EntitySelect,
  GainDisplay,
  ProgressBar,
  AddForm,
  type FormField
} from '@/components/shared'
import { 
  Dialog, 
  DialogContent, 
  DialogHeader, 
  DialogTitle,
  DialogDescription
} from '@/components/ui/dialog'
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from '@/components/ui/alert-dialog'
import { useShareHoldings, type Entity, type ShareHolding, type ShareFormData } from '@/hooks'
import { fmt, fmtPct } from '@/lib/utils'
import { cn } from '@/lib/utils'
import { toast } from '@/hooks/use-toast'
import type { Sector } from '@/types'

const SECTOR_OPTIONS: Array<{ value: string; label: string }> = [
  { value: 'IT', label: 'IT' },
  { value: 'Banking', label: 'Banking' },
  { value: 'Energy', label: 'Energy' },
  { value: 'FMCG', label: 'FMCG' },
  { value: 'Pharma', label: 'Pharma' },
  { value: 'Auto', label: 'Auto' },
  { value: 'Metals', label: 'Metals' },
  { value: 'Infrastructure', label: 'Infrastructure' },
  { value: 'Real Estate', label: 'Real Estate' },
  { value: 'Media', label: 'Media' },
  { value: 'Other', label: 'Other' },
]

const EXCHANGE_OPTIONS: Array<{ value: string; label: string }> = [
  { value: 'NSE', label: 'NSE' },
  { value: 'BSE', label: 'BSE' },
]

const ENTITY_OPTIONS: Array<{ value: string; label: string }> = [
  { value: 'personal', label: 'Self' },
  { value: 'huf', label: 'HUF' },
  { value: 'firm', label: 'Firm' },
]

const TAX_TYPE_OPTIONS: Array<{ value: string; label: string }> = [
  { value: 'LTCG', label: 'LTCG' },
  { value: 'STCG', label: 'STCG' },
]

const ADD_FORM_FIELDS: FormField[] = [
  { key: 'symbol', label: 'Symbol', type: 'text', placeholder: 'TCS', required: true },
  { key: 'company', label: 'Company Name', type: 'text', placeholder: 'Tata Consultancy Services', required: true },
  { key: 'exchange', label: 'Exchange', type: 'select', options: EXCHANGE_OPTIONS, defaultValue: 'NSE' },
  { key: 'sector', label: 'Sector', type: 'select', options: SECTOR_OPTIONS },
  { key: 'entity', label: 'Entity', type: 'select', options: ENTITY_OPTIONS, defaultValue: 'personal' },
  { key: 'qty', label: 'Quantity', type: 'number', min: 0, step: 1 },
  { key: 'avgPrice', label: 'Avg Price', type: 'number', min: 0, step: 0.01, placeholder: '₹0.00' },
  { key: 'cmp', label: 'Current Price', type: 'number', min: 0, step: 0.01, placeholder: '₹0.00' },
  { key: 'dividendFY', label: 'Dividend FY', type: 'number', min: 0, step: 0.01, defaultValue: 0 },
  { key: 'taxType', label: 'Tax Type', type: 'select', options: TAX_TYPE_OPTIONS, defaultValue: 'LTCG' },
]

export default function SharesPage() {
  const { data: holdings, loading, createHolding, updateHolding, deleteHolding } = useShareHoldings()
  const [selectedEntity, setSelectedEntity] = useState<Entity | 'all'>('all')
  
  // Dialog states
  const [showAddDialog, setShowAddDialog] = useState(false)
  const [showEditDialog, setShowEditDialog] = useState(false)
  const [showDeleteDialog, setShowDeleteDialog] = useState(false)
  const [selectedHolding, setSelectedHolding] = useState<ShareHolding | null>(null)
  const [formLoading, setFormLoading] = useState(false)

  // Filter holdings by entity
  const filteredHoldings = useMemo(() => {
    if (selectedEntity === 'all') return holdings
    return holdings.filter(h => h.entity === selectedEntity)
  }, [holdings, selectedEntity])

  // Calculate summary stats
  const summary = useMemo(() => {
    const invested = filteredHoldings.reduce((sum, h) => sum + (h.invested || 0), 0)
    const currentValue = filteredHoldings.reduce((sum, h) => sum + (h.currentValue || 0), 0)
    const gain = currentValue - invested
    const gainPct = invested > 0 ? (gain / invested) * 100 : 0
    const totalDividend = filteredHoldings.reduce((sum, h) => sum + h.dividendFY, 0)
    
    return { invested, currentValue, gain, gainPct, totalDividend }
  }, [filteredHoldings])

  // Group holdings by sector
  const holdingsBySector = useMemo(() => {
    const groups: Record<string, ShareHolding[]> = {}
    filteredHoldings.forEach(h => {
      if (!groups[h.sector]) groups[h.sector] = []
      groups[h.sector].push(h)
    })
    return groups
  }, [filteredHoldings])

  // Top gainers and losers
  const { gainers, losers } = useMemo(() => {
    const sorted = [...filteredHoldings].sort((a, b) => (b.gainPct || 0) - (a.gainPct || 0))
    return {
      gainers: sorted.filter(h => (h.gainPct || 0) > 0).slice(0, 3),
      losers: sorted.filter(h => (h.gainPct || 0) < 0).reverse().slice(0, 3)
    }
  }, [filteredHoldings])

  // Generate insights
  const insights = useMemo(() => {
    const items: Array<{ icon: React.ReactNode; title: string; description: string; type: 'success' | 'warning' | 'info' }> = []
    
    // Check sector concentration
    const sectors = Object.keys(holdingsBySector)
    if (sectors.length === 1) {
      items.push({
        icon: <AlertTriangle className="w-4 h-4" />,
        title: 'High Concentration Risk',
        description: `All holdings in ${sectors[0]} sector. Diversify to reduce risk.`,
        type: 'warning'
      })
    } else if (sectors.length < 3) {
      items.push({
        icon: <AlertTriangle className="w-4 h-4" />,
        title: 'Sector Diversification',
        description: `Holdings in only ${sectors.length} sectors. Consider adding more.`,
        type: 'warning'
      })
    } else {
      items.push({
        icon: <CheckCircle className="w-4 h-4" />,
        title: 'Well Diversified',
        description: `Your portfolio spans ${sectors.length} sectors`,
        type: 'success'
      })
    }
    
    // Check for high loss stocks
    const highLoss = filteredHoldings.filter(h => (h.gainPct || 0) < -20)
    if (highLoss.length > 0) {
      items.push({
        icon: <AlertTriangle className="w-4 h-4" />,
        title: 'Review Underperformers',
        description: `${highLoss.length} stock(s) down >20%. Review fundamentals.`,
        type: 'warning'
      })
    }
    
    // Check dividend stocks
    const dividendStocks = filteredHoldings.filter(h => h.dividendFY > 0)
    if (dividendStocks.length > 0) {
      items.push({
        icon: <CheckCircle className="w-4 h-4" />,
        title: 'Dividend Income',
        description: `${dividendStocks.length} dividend-paying stocks in portfolio`,
        type: 'success'
      })
    }
    
    // Add rebalancing tip
    items.push({
      icon: <Lightbulb className="w-4 h-4" />,
      title: 'Portfolio Review',
      description: 'Review your portfolio quarterly and rebalance if needed',
      type: 'info'
    })
    
    return items
  }, [holdingsBySector, filteredHoldings])

  // Form handlers
  const handleAdd = async (data: Record<string, string | number>) => {
    setFormLoading(true)
    try {
      const formData: ShareFormData = {
        symbol: String(data.symbol).toUpperCase(),
        company: String(data.company),
        exchange: (data.exchange as 'NSE' | 'BSE') || 'NSE',
        sector: (data.sector as Sector) || 'Other',
        entity: (data.entity as Entity) || 'personal',
        qty: Number(data.qty) || 0,
        avgPrice: Number(data.avgPrice) || 0,
        cmp: Number(data.cmp) || 0,
        dividendFY: Number(data.dividendFY) || 0,
        taxType: (data.taxType as 'LTCG' | 'STCG') || 'LTCG',
      }
      
      const result = await createHolding(formData)
      if (result) {
        toast({ title: 'Success', description: `${formData.symbol} added to holdings` })
        setShowAddDialog(false)
      } else {
        toast({ title: 'Error', description: 'Failed to add holding', variant: 'destructive' })
      }
    } catch (error) {
      toast({ title: 'Error', description: 'Failed to add holding', variant: 'destructive' })
    } finally {
      setFormLoading(false)
    }
  }

  const handleEdit = async (data: Record<string, string | number>) => {
    if (!selectedHolding) return
    
    setFormLoading(true)
    try {
      const formData: Partial<ShareFormData> = {
        symbol: String(data.symbol).toUpperCase(),
        company: String(data.company),
        exchange: data.exchange as 'NSE' | 'BSE',
        sector: data.sector as Sector,
        entity: data.entity as Entity,
        qty: Number(data.qty),
        avgPrice: Number(data.avgPrice),
        cmp: Number(data.cmp),
        dividendFY: Number(data.dividendFY),
        taxType: data.taxType as 'LTCG' | 'STCG',
      }
      
      const result = await updateHolding(selectedHolding.id, formData)
      if (result) {
        toast({ title: 'Success', description: `${formData.symbol} updated successfully` })
        setShowEditDialog(false)
        setSelectedHolding(null)
      } else {
        toast({ title: 'Error', description: 'Failed to update holding', variant: 'destructive' })
      }
    } catch (error) {
      toast({ title: 'Error', description: 'Failed to update holding', variant: 'destructive' })
    } finally {
      setFormLoading(false)
    }
  }

  const handleDelete = async () => {
    if (!selectedHolding) return
    
    setFormLoading(true)
    try {
      const success = await deleteHolding(selectedHolding.id)
      if (success) {
        toast({ title: 'Deleted', description: `${selectedHolding.symbol} removed from holdings` })
        setShowDeleteDialog(false)
        setSelectedHolding(null)
      } else {
        toast({ title: 'Error', description: 'Failed to delete holding', variant: 'destructive' })
      }
    } catch (error) {
      toast({ title: 'Error', description: 'Failed to delete holding', variant: 'destructive' })
    } finally {
      setFormLoading(false)
    }
  }

  const openEditDialog = (holding: ShareHolding) => {
    setSelectedHolding(holding)
    setShowEditDialog(true)
  }

  const openDeleteDialog = (holding: ShareHolding) => {
    setSelectedHolding(holding)
    setShowDeleteDialog(true)
  }

  // Get edit form fields with pre-populated values
  const getEditFormFields = (): FormField[] => {
    if (!selectedHolding) return ADD_FORM_FIELDS
    
    return ADD_FORM_FIELDS.map(field => ({
      ...field,
      defaultValue: selectedHolding[field.key as keyof ShareHolding] ?? field.defaultValue
    }))
  }

  if (loading) {
    return (
      <div className="p-6 lg:p-8">
        <div className="animate-pulse space-y-6">
          <div className="h-8 w-36 bg-[var(--surface2)] rounded" />
          <div className="h-16 bg-[var(--surface2)] rounded-xl" />
        </div>
      </div>
    )
  }

  return (
    <div className="p-4 lg:p-6 space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 rounded-xl bg-gradient-to-br from-[var(--firm)] to-[var(--firm)]/50 flex items-center justify-center">
            <BarChart3 className="w-5 h-5 text-white" />
          </div>
          <div>
            <h1 className="text-2xl font-playfair font-bold text-[var(--text)]">Direct Equity</h1>
            <p className="text-sm text-[var(--text2)]">
              {filteredHoldings.length} stocks across {Object.keys(holdingsBySector).length} sectors
            </p>
          </div>
        </div>
        <div className="flex items-center gap-3">
          <button
            onClick={() => setShowAddDialog(true)}
            className="btn-gold flex items-center gap-1.5"
          >
            <Plus className="w-4 h-4" />
            Add Stock
          </button>
          <EntitySelect value={selectedEntity} onChange={setSelectedEntity} />
        </div>
      </div>

      {/* Summary Bar */}
      <div className="card p-4 bg-gradient-to-r from-[var(--surface)] to-[var(--surface2)]">
        <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-5 gap-4">
          <div className="text-center">
            <p className="text-xs text-[var(--text3)] uppercase tracking-wide mb-1">Current Value</p>
            <p className="text-xl font-bold font-playfair text-[var(--gold)]">
              {fmt(summary.currentValue, true)}
            </p>
          </div>
          <div className="text-center">
            <p className="text-xs text-[var(--text3)] uppercase tracking-wide mb-1">Invested</p>
            <p className="text-xl font-bold font-playfair text-[var(--text)]">
              {fmt(summary.invested, true)}
            </p>
          </div>
          <div className="text-center">
            <p className="text-xs text-[var(--text3)] uppercase tracking-wide mb-1">Gain/Loss</p>
            <p className={cn(
              'text-xl font-bold font-playfair',
              summary.gain >= 0 ? 'text-[var(--green)]' : 'text-[var(--red)]'
            )}>
              {summary.gain >= 0 ? '+' : ''}{fmt(summary.gain, true)}
            </p>
          </div>
          <div className="text-center">
            <p className="text-xs text-[var(--text3)] uppercase tracking-wide mb-1">Return %</p>
            <p className={cn(
              'text-xl font-bold font-playfair',
              summary.gainPct >= 0 ? 'text-[var(--green)]' : 'text-[var(--red)]'
            )}>
              {fmtPct(summary.gainPct)}
            </p>
          </div>
          <div className="text-center">
            <p className="text-xs text-[var(--text3)] uppercase tracking-wide mb-1">Dividend FY</p>
            <p className="text-xl font-bold font-playfair text-[var(--green)]">
              {fmt(summary.totalDividend)}
            </p>
          </div>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Holdings Table */}
        <div className="lg:col-span-2 card p-4">
          <SectionLabel badge={filteredHoldings.length}>Holdings</SectionLabel>
          <div className="mt-4 overflow-x-auto">
            {filteredHoldings.length > 0 ? (
              <table className="table-dark">
                <thead>
                  <tr>
                    <th>Company</th>
                    <th>Sector</th>
                    <th>Entity</th>
                    <th className="text-right">Qty</th>
                    <th className="text-right">Avg Price</th>
                    <th className="text-right">CMP</th>
                    <th className="text-right">Invested</th>
                    <th className="text-right">Current</th>
                    <th className="text-right">Gain/Loss</th>
                    <th className="text-right">Actions</th>
                  </tr>
                </thead>
                <tbody>
                  {filteredHoldings.map(holding => (
                    <tr key={holding.id}>
                      <td>
                        <div>
                          <p className="text-sm font-medium">{holding.company}</p>
                          <p className="text-xs text-[var(--text3)]">{holding.symbol} • {holding.exchange}</p>
                        </div>
                      </td>
                      <td>
                        <span className="badge badge-gold text-[9px]">{holding.sector}</span>
                      </td>
                      <td><EntityBadge entity={holding.entity} /></td>
                      <td className="text-right font-mono text-sm">{holding.qty}</td>
                      <td className="text-right font-mono text-sm">₹{holding.avgPrice.toFixed(2)}</td>
                      <td className="text-right font-mono text-sm text-[var(--gold)]">
                        ₹{holding.cmp.toFixed(2)}
                      </td>
                      <td className="text-right font-mono">{fmt(holding.invested || 0)}</td>
                      <td className="text-right font-mono text-[var(--gold)]">{fmt(holding.currentValue || 0)}</td>
                      <td className="text-right">
                        <GainDisplay 
                          gain={holding.gain || 0} 
                          gainPct={holding.gainPct || 0} 
                          size="sm"
                          showIcon={false}
                        />
                      </td>
                      <td className="text-right">
                        <div className="flex items-center justify-end gap-1">
                          <button
                            onClick={() => openEditDialog(holding)}
                            className="p-1.5 rounded hover:bg-[var(--surface2)] text-[var(--text2)] hover:text-[var(--text)] transition-colors"
                            title="Edit"
                          >
                            <Pencil className="w-3.5 h-3.5" />
                          </button>
                          <button
                            onClick={() => openDeleteDialog(holding)}
                            className="p-1.5 rounded hover:bg-[rgba(244,63,94,0.1)] text-[var(--text2)] hover:text-[var(--red)] transition-colors"
                            title="Delete"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            ) : (
              <EmptyState
                icon="📊"
                title="No Stock Holdings"
                description="Add your stock investments to track performance"
              />
            )}
          </div>
        </div>

        {/* Insights Panel */}
        <div className="space-y-4">
          {/* AI Insights */}
          <div className="card p-4">
            <SectionLabel>AI Insights</SectionLabel>
            <div className="mt-4 space-y-3">
              {insights.map((insight, idx) => (
                <div
                  key={idx}
                  className={cn(
                    'p-3 rounded-lg border',
                    insight.type === 'success' && 'bg-[rgba(34,197,94,0.1)] border-[rgba(34,197,94,0.2)]',
                    insight.type === 'warning' && 'bg-[rgba(251,191,36,0.1)] border-[rgba(251,191,36,0.2)]',
                    insight.type === 'info' && 'bg-[rgba(56,189,248,0.1)] border-[rgba(56,189,248,0.2)]'
                  )}
                >
                  <div className="flex items-start gap-2">
                    <span className={cn(
                      insight.type === 'success' && 'text-[var(--green)]',
                      insight.type === 'warning' && 'text-[var(--amber)]',
                      insight.type === 'info' && 'text-[var(--blue)]'
                    )}>
                      {insight.icon}
                    </span>
                    <div>
                      <p className="text-sm font-medium text-[var(--text)]">{insight.title}</p>
                      <p className="text-xs text-[var(--text2)] mt-0.5">{insight.description}</p>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          </div>

          {/* Sector Breakdown */}
          {Object.keys(holdingsBySector).length > 0 && (
            <div className="card p-4">
              <SectionLabel>Sector Split</SectionLabel>
              <div className="mt-3 space-y-3">
                {Object.entries(holdingsBySector).map(([sector, stocks]) => {
                  const value = stocks.reduce((sum, s) => sum + (s.currentValue || 0), 0)
                  const pct = (value / summary.currentValue) * 100
                  const colors: Record<string, string> = {
                    'IT': 'var(--personal)',
                    'Banking': 'var(--green)',
                    'Energy': 'var(--amber)',
                    'FMCG': 'var(--gold)',
                    'Pharma': 'var(--blue)',
                    'Auto': 'var(--firm)',
                    'Metals': 'var(--text2)',
                    'Infrastructure': 'var(--huf)',
                    'Real Estate': 'var(--red)',
                    'Media': 'var(--text3)',
                    'Other': 'var(--text3)'
                  }
                  
                  return (
                    <div key={sector}>
                      <div className="flex justify-between text-xs mb-1">
                        <span className="text-[var(--text2)]">{sector}</span>
                        <span className="text-[var(--text3)]">{pct.toFixed(1)}%</span>
                      </div>
                      <ProgressBar 
                        value={pct} 
                        max={100} 
                        color={colors[sector] || 'var(--gold)'} 
                        size="sm" 
                      />
                    </div>
                  )
                })}
              </div>
            </div>
          )}

          {/* Top Performers */}
          {gainers.length > 0 && (
            <div className="card p-4">
              <SectionLabel>Top Gainers</SectionLabel>
              <div className="mt-3 space-y-2">
                {gainers.map(stock => (
                  <div key={stock.id} className="flex items-center justify-between p-2 bg-[rgba(34,197,94,0.1)] rounded-lg">
                    <div>
                      <p className="text-sm font-medium">{stock.symbol}</p>
                      <p className="text-xs text-[var(--text3)]">{stock.sector}</p>
                    </div>
                    <span className="text-sm font-mono text-[var(--green)]">
                      +{(stock.gainPct || 0).toFixed(1)}%
                    </span>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* Top Losers */}
          {losers.length > 0 && (
            <div className="card p-4">
              <SectionLabel>Top Losers</SectionLabel>
              <div className="mt-3 space-y-2">
                {losers.map(stock => (
                  <div key={stock.id} className="flex items-center justify-between p-2 bg-[rgba(244,63,94,0.1)] rounded-lg">
                    <div>
                      <p className="text-sm font-medium">{stock.symbol}</p>
                      <p className="text-xs text-[var(--text3)]">{stock.sector}</p>
                    </div>
                    <span className="text-sm font-mono text-[var(--red)]">
                      {(stock.gainPct || 0).toFixed(1)}%
                    </span>
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>
      </div>

      {/* Add Dialog */}
      <Dialog open={showAddDialog} onOpenChange={setShowAddDialog}>
        <DialogContent className="max-w-2xl bg-[var(--surface)] border-[var(--border)]">
          <DialogHeader>
            <DialogTitle className="text-[var(--text)]">Add Stock Holding</DialogTitle>
            <DialogDescription className="text-[var(--text2)]">
              Enter the details of your stock investment
            </DialogDescription>
          </DialogHeader>
          <AddForm
            fields={ADD_FORM_FIELDS}
            onSubmit={handleAdd}
            onCancel={() => setShowAddDialog(false)}
          />
        </DialogContent>
      </Dialog>

      {/* Edit Dialog */}
      <Dialog open={showEditDialog} onOpenChange={(open) => {
        setShowEditDialog(open)
        if (!open) setSelectedHolding(null)
      }}>
        <DialogContent className="max-w-2xl bg-[var(--surface)] border-[var(--border)]">
          <DialogHeader>
            <DialogTitle className="text-[var(--text)]">Edit Stock Holding</DialogTitle>
            <DialogDescription className="text-[var(--text2)]">
              Update the details of {selectedHolding?.symbol}
            </DialogDescription>
          </DialogHeader>
          {selectedHolding && (
            <AddForm
              fields={getEditFormFields()}
              onSubmit={handleEdit}
              onCancel={() => {
                setShowEditDialog(false)
                setSelectedHolding(null)
              }}
            />
          )}
        </DialogContent>
      </Dialog>

      {/* Delete Confirmation Dialog */}
      <AlertDialog open={showDeleteDialog} onOpenChange={(open) => {
        setShowDeleteDialog(open)
        if (!open) setSelectedHolding(null)
      }}>
        <AlertDialogContent className="bg-[var(--surface)] border-[var(--border)]">
          <AlertDialogHeader>
            <AlertDialogTitle className="text-[var(--text)]">Delete Stock Holding</AlertDialogTitle>
            <AlertDialogDescription className="text-[var(--text2)]">
              Are you sure you want to delete <span className="font-semibold text-[var(--text)]">{selectedHolding?.symbol}</span>? 
              This action cannot be undone.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel className="bg-[var(--surface2)] border-[var(--border)] text-[var(--text)] hover:bg-[var(--surface2)]/80">
              Cancel
            </AlertDialogCancel>
            <AlertDialogAction 
              onClick={handleDelete}
              disabled={formLoading}
              className="bg-[var(--red)] text-white hover:bg-[var(--red)]/90"
            >
              {formLoading ? 'Deleting...' : 'Delete'}
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  )
}
