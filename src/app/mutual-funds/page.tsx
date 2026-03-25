'use client'

import { useState, useMemo } from 'react'
import { 
  TrendingUp, 
  RefreshCw, 
  Plus,
  Lightbulb,
  Target,
  AlertTriangle,
  CheckCircle,
  Pencil,
  Trash2
} from 'lucide-react'
import { 
  StatBox, 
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
  AlertDialogTitle
} from '@/components/ui/alert-dialog'
import { useMFHoldings, type Entity, type MFHolding, type MFFormData } from '@/hooks'
import { fmt, fmtPct, formatDateReadable, getCurrentFY } from '@/lib/utils'
import { cn } from '@/lib/utils'
import { toast } from '@/hooks/use-toast'
import { type MFCategory, type TaxType } from '@/types'

const MF_CATEGORIES: MFCategory[] = ['Flexi Cap', 'Large Cap', 'Mid Cap', 'Small Cap', 'ELSS', 'Index', 'Debt', 'Hybrid', 'Liquid']
const TAX_TYPES: TaxType[] = ['LTCG', 'STCG']

// Form fields configuration
const getFormFields = (editingHolding?: MFHolding | null): FormField[] => [
  {
    key: 'name',
    label: 'Fund Name',
    type: 'text',
    placeholder: 'e.g., HDFC Flexi Cap Fund',
    required: true,
    defaultValue: editingHolding?.name || ''
  },
  {
    key: 'amc',
    label: 'AMC',
    type: 'text',
    placeholder: 'e.g., HDFC, ICICI, SBI',
    required: true,
    defaultValue: editingHolding?.amc || ''
  },
  {
    key: 'category',
    label: 'Category',
    type: 'select',
    required: true,
    options: MF_CATEGORIES.map(cat => ({ value: cat, label: cat })),
    defaultValue: editingHolding?.category || ''
  },
  {
    key: 'entity',
    label: 'Entity',
    type: 'select',
    required: true,
    options: [
      { value: 'personal', label: 'Personal' },
      { value: 'huf', label: 'HUF' },
      { value: 'firm', label: 'Firm' }
    ],
    defaultValue: editingHolding?.entity || 'personal'
  },
  {
    key: 'units',
    label: 'Units',
    type: 'number',
    placeholder: 'Units held',
    required: true,
    min: 0,
    step: 0.001,
    defaultValue: editingHolding?.units || 0
  },
  {
    key: 'avgNAV',
    label: 'Avg Buy NAV',
    type: 'number',
    placeholder: 'Average NAV',
    required: true,
    min: 0,
    step: 0.01,
    defaultValue: editingHolding?.avgNAV || 0
  },
  {
    key: 'currentNAV',
    label: 'Current NAV',
    type: 'number',
    placeholder: 'Current NAV',
    required: true,
    min: 0,
    step: 0.01,
    defaultValue: editingHolding?.currentNAV || 0
  },
  {
    key: 'schemeCode',
    label: 'Scheme Code',
    type: 'text',
    placeholder: 'MFAPI code (optional)',
    required: false,
    defaultValue: editingHolding?.schemeCode || ''
  },
  {
    key: 'xirr',
    label: 'XIRR %',
    type: 'number',
    placeholder: 'XIRR percentage',
    required: false,
    min: -100,
    max: 100,
    step: 0.1,
    defaultValue: editingHolding?.xirr ?? 0
  },
  {
    key: 'taxType',
    label: 'Tax Type',
    type: 'select',
    required: true,
    options: TAX_TYPES.map(t => ({ value: t, label: t })),
    defaultValue: editingHolding?.taxType || 'LTCG'
  }
]

export default function MutualFundsPage() {
  const { data: holdings, loading, refreshNAV, createHolding, updateHolding, deleteHolding } = useMFHoldings()
  const [selectedEntity, setSelectedEntity] = useState<Entity | 'all'>('all')
  const [refreshing, setRefreshing] = useState(false)
  
  // Dialog states
  const [showAddDialog, setShowAddDialog] = useState(false)
  const [showEditDialog, setShowEditDialog] = useState(false)
  const [editingHolding, setEditingHolding] = useState<MFHolding | null>(null)
  const [deleteConfirm, setDeleteConfirm] = useState<MFHolding | null>(null)
  const [saving, setSaving] = useState(false)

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
    const avgXIRR = filteredHoldings.length > 0 
      ? filteredHoldings.reduce((sum, h) => sum + h.xirr, 0) / filteredHoldings.length 
      : 0
    
    return { invested, currentValue, gain, gainPct, avgXIRR }
  }, [filteredHoldings])

  // Group holdings by category
  const holdingsByCategory = useMemo(() => {
    const groups: Record<string, MFHolding[]> = {}
    filteredHoldings.forEach(h => {
      if (!groups[h.category]) groups[h.category] = []
      groups[h.category].push(h)
    })
    return groups
  }, [filteredHoldings])

  // Generate insights
  const insights = useMemo(() => {
    const items: Array<{ icon: React.ReactNode; title: string; description: string; type: 'success' | 'warning' | 'info' }> = []
    
    // Check diversification
    const categories = Object.keys(holdingsByCategory)
    if (categories.length < 3) {
      items.push({
        icon: <AlertTriangle className="w-4 h-4" />,
        title: 'Diversification Needed',
        description: 'Consider adding funds from different categories for better risk distribution',
        type: 'warning'
      })
    } else {
      items.push({
        icon: <CheckCircle className="w-4 h-4" />,
        title: 'Well Diversified',
        description: `Your portfolio spans ${categories.length} fund categories`,
        type: 'success'
      })
    }
    
    // Check ELSS for tax saving
    const elssFunds = holdings.filter(h => h.category === 'ELSS')
    if (elssFunds.length === 0) {
      items.push({
        icon: <Target className="w-4 h-4" />,
        title: 'Tax Saving Opportunity',
        description: 'Consider ELSS funds for tax deduction under 80C',
        type: 'info'
      })
    }
    
    // Check for underperforming funds
    const underperformers = filteredHoldings.filter(h => h.xirr < 8)
    if (underperformers.length > 0) {
      items.push({
        icon: <AlertTriangle className="w-4 h-4" />,
        title: 'Review Performance',
        description: `${underperformers.length} fund(s) have XIRR below 8%. Consider switching.`,
        type: 'warning'
      })
    }
    
    // Add SIP suggestion
    items.push({
      icon: <Lightbulb className="w-4 h-4" />,
      title: 'SIP Strategy',
      description: 'Continue regular SIPs for rupee cost averaging and wealth creation',
      type: 'info'
    })
    
    return items
  }, [holdingsByCategory, filteredHoldings, holdings])

  const handleRefreshNAV = async () => {
    setRefreshing(true)
    const result = await refreshNAV()
    setRefreshing(false)
    if (result) {
      toast({
        title: 'NAV Refreshed',
        description: `Updated ${result.updated} of ${result.total} fund(s)`
      })
    }
  }

  const handleAddHolding = async (formData: Record<string, string | number>) => {
    setSaving(true)
    try {
      const holdingData: MFFormData = {
        name: String(formData.name),
        amc: String(formData.amc),
        category: String(formData.category) as MFCategory,
        entity: String(formData.entity) as Entity,
        units: Number(formData.units),
        avgNAV: Number(formData.avgNAV),
        schemeCode: formData.schemeCode ? String(formData.schemeCode) : undefined,
        taxType: String(formData.taxType) as TaxType
      }
      
      const result = await createHolding(holdingData)
      if (result) {
        toast({
          title: 'Fund Added',
          description: `${holdingData.name} has been added to your portfolio`
        })
        setShowAddDialog(false)
      }
    } catch (error) {
      toast({
        title: 'Error',
        description: 'Failed to add fund. Please try again.',
        variant: 'destructive'
      })
    } finally {
      setSaving(false)
    }
  }

  const handleEditHolding = async (formData: Record<string, string | number>) => {
    if (!editingHolding) return
    
    setSaving(true)
    try {
      const updateData: Partial<MFFormData & { xirr: number; currentNAV: number }> = {
        name: String(formData.name),
        amc: String(formData.amc),
        category: String(formData.category) as MFCategory,
        entity: String(formData.entity) as Entity,
        units: Number(formData.units),
        avgNAV: Number(formData.avgNAV),
        currentNAV: Number(formData.currentNAV),
        schemeCode: formData.schemeCode ? String(formData.schemeCode) : undefined,
        xirr: Number(formData.xirr),
        taxType: String(formData.taxType) as TaxType
      }
      
      const result = await updateHolding(editingHolding.id, updateData)
      if (result) {
        toast({
          title: 'Fund Updated',
          description: `${updateData.name} has been updated`
        })
        setShowEditDialog(false)
        setEditingHolding(null)
      }
    } catch (error) {
      toast({
        title: 'Error',
        description: 'Failed to update fund. Please try again.',
        variant: 'destructive'
      })
    } finally {
      setSaving(false)
    }
  }

  const handleDeleteHolding = async () => {
    if (!deleteConfirm) return
    
    setSaving(true)
    try {
      const result = await deleteHolding(deleteConfirm.id)
      if (result) {
        toast({
          title: 'Fund Deleted',
          description: `${deleteConfirm.name} has been removed from your portfolio`
        })
        setDeleteConfirm(null)
      }
    } catch (error) {
      toast({
        title: 'Error',
        description: 'Failed to delete fund. Please try again.',
        variant: 'destructive'
      })
    } finally {
      setSaving(false)
    }
  }

  const openEditDialog = (holding: MFHolding) => {
    setEditingHolding(holding)
    setShowEditDialog(true)
  }

  if (loading) {
    return (
      <div className="p-6 lg:p-8">
        <div className="animate-pulse space-y-6">
          <div className="h-8 w-40 bg-[var(--surface2)] rounded" />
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
          <div className="w-10 h-10 rounded-xl bg-gradient-to-br from-[var(--green)] to-[var(--green)]/50 flex items-center justify-center">
            <TrendingUp className="w-5 h-5 text-white" />
          </div>
          <div>
            <h1 className="text-2xl font-playfair font-bold text-[var(--text)]">Mutual Funds</h1>
            <p className="text-sm text-[var(--text2)]">
              {filteredHoldings.length} holdings across {Object.keys(holdingsByCategory).length} categories
            </p>
          </div>
        </div>
        <div className="flex items-center gap-2">
          <button
            onClick={handleRefreshNAV}
            disabled={refreshing}
            className="btn-ghost flex items-center gap-2"
          >
            <RefreshCw className={cn('w-4 h-4', refreshing && 'animate-spin')} />
            <span>Refresh NAV</span>
          </button>
          <button
            onClick={() => setShowAddDialog(true)}
            className="btn-gold flex items-center gap-2"
          >
            <Plus className="w-4 h-4" />
            <span>Add Fund</span>
          </button>
          <EntitySelect value={selectedEntity} onChange={setSelectedEntity} />
        </div>
      </div>

      {/* Summary Bar */}
      <div className="card p-4 bg-gradient-to-r from-[var(--surface)] to-[var(--surface2)]">
        <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-6 gap-4">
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
            <p className="text-xs text-[var(--text3)] uppercase tracking-wide mb-1">Avg XIRR</p>
            <p className={cn(
              'text-xl font-bold font-playfair',
              summary.avgXIRR >= 0 ? 'text-[var(--green)]' : 'text-[var(--red)]'
            )}>
              {summary.avgXIRR.toFixed(1)}%
            </p>
          </div>
          <div className="text-center">
            <p className="text-xs text-[var(--text3)] uppercase tracking-wide mb-1">LTCG Booked</p>
            <p className="text-xl font-bold font-playfair text-[var(--text2)]">
              ₹0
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
                    <th>Fund Name</th>
                    <th>Category</th>
                    <th>Entity</th>
                    <th className="text-right">Units</th>
                    <th className="text-right">NAV</th>
                    <th className="text-right">Invested</th>
                    <th className="text-right">Current</th>
                    <th className="text-right">Gain/Loss</th>
                    <th>XIRR</th>
                    <th className="text-center">Actions</th>
                  </tr>
                </thead>
                <tbody>
                  {filteredHoldings.map(holding => (
                    <tr key={holding.id}>
                      <td>
                        <div>
                          <p className="text-sm font-medium truncate max-w-40">{holding.name}</p>
                          <p className="text-xs text-[var(--text3)]">{holding.amc}</p>
                        </div>
                      </td>
                      <td>
                        <span className="badge badge-gold text-[9px]">{holding.category}</span>
                      </td>
                      <td><EntityBadge entity={holding.entity} /></td>
                      <td className="text-right font-mono text-sm">{holding.units.toFixed(2)}</td>
                      <td className="text-right font-mono text-sm">
                        <div>
                          <p>₹{holding.currentNAV.toFixed(2)}</p>
                          <p className="text-[10px] text-[var(--text3)]">avg ₹{holding.avgNAV.toFixed(2)}</p>
                        </div>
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
                      <td className={cn(
                        'font-mono text-sm',
                        holding.xirr >= 10 ? 'text-[var(--green)]' : 
                        holding.xirr >= 5 ? 'text-[var(--amber)]' : 'text-[var(--red)]'
                      )}>
                        {holding.xirr.toFixed(1)}%
                      </td>
                      <td>
                        <div className="flex items-center justify-center gap-1">
                          <button
                            onClick={() => openEditDialog(holding)}
                            className="p-1.5 rounded-md hover:bg-[var(--surface2)] text-[var(--text3)] hover:text-[var(--text)] transition-colors"
                            title="Edit"
                          >
                            <Pencil className="w-3.5 h-3.5" />
                          </button>
                          <button
                            onClick={() => setDeleteConfirm(holding)}
                            className="p-1.5 rounded-md hover:bg-[rgba(239,68,68,0.1)] text-[var(--text3)] hover:text-[var(--red)] transition-colors"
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
                icon="📈"
                title="No Mutual Fund Holdings"
                description="Add your MF investments to track performance and XIRR"
              />
            )}
          </div>
        </div>

        {/* Insights Panel */}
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

          {/* Category Breakdown */}
          {Object.keys(holdingsByCategory).length > 0 && (
            <div className="mt-6">
              <SectionLabel>Category Split</SectionLabel>
              <div className="mt-3 space-y-3">
                {Object.entries(holdingsByCategory).map(([category, funds]) => {
                  const value = funds.reduce((sum, f) => sum + (f.currentValue || 0), 0)
                  const pct = (value / summary.currentValue) * 100
                  const colors: Record<string, string> = {
                    'Flexi Cap': 'var(--gold)',
                    'Large Cap': 'var(--personal)',
                    'Mid Cap': 'var(--green)',
                    'Small Cap': 'var(--firm)',
                    'ELSS': 'var(--amber)',
                    'Index': 'var(--blue)',
                    'Debt': 'var(--text2)',
                    'Hybrid': 'var(--huf)',
                    'Liquid': 'var(--text3)'
                  }
                  
                  return (
                    <div key={category}>
                      <div className="flex justify-between text-xs mb-1">
                        <span className="text-[var(--text2)]">{category}</span>
                        <span className="text-[var(--text3)]">{pct.toFixed(1)}%</span>
                      </div>
                      <ProgressBar 
                        value={pct} 
                        max={100} 
                        color={colors[category] || 'var(--gold)'} 
                        size="sm" 
                      />
                    </div>
                  )
                })}
              </div>
            </div>
          )}
        </div>
      </div>

      {/* Add Fund Dialog */}
      <Dialog open={showAddDialog} onOpenChange={setShowAddDialog}>
        <DialogContent className="sm:max-w-2xl bg-[var(--surface)] border-[var(--border)]">
          <DialogHeader>
            <DialogTitle className="text-[var(--text)]">Add New Mutual Fund</DialogTitle>
            <DialogDescription className="text-[var(--text2)]">
              Add a new mutual fund holding to your portfolio
            </DialogDescription>
          </DialogHeader>
          <AddForm
            fields={getFormFields()}
            onSubmit={handleAddHolding}
            onCancel={() => setShowAddDialog(false)}
            title=""
          />
        </DialogContent>
      </Dialog>

      {/* Edit Fund Dialog */}
      <Dialog open={showEditDialog} onOpenChange={(open) => {
        setShowEditDialog(open)
        if (!open) setEditingHolding(null)
      }}>
        <DialogContent className="sm:max-w-2xl bg-[var(--surface)] border-[var(--border)]">
          <DialogHeader>
            <DialogTitle className="text-[var(--text)]">Edit Mutual Fund</DialogTitle>
            <DialogDescription className="text-[var(--text2)]">
              Update the details of your mutual fund holding
            </DialogDescription>
          </DialogHeader>
          <AddForm
            key={editingHolding?.id || 'new'}
            fields={getFormFields(editingHolding)}
            onSubmit={handleEditHolding}
            onCancel={() => {
              setShowEditDialog(false)
              setEditingHolding(null)
            }}
            title=""
          />
        </DialogContent>
      </Dialog>

      {/* Delete Confirmation Dialog */}
      <AlertDialog open={!!deleteConfirm} onOpenChange={(open) => !open && setDeleteConfirm(null)}>
        <AlertDialogContent className="bg-[var(--surface)] border-[var(--border)]">
          <AlertDialogHeader>
            <AlertDialogTitle className="text-[var(--text)]">Delete Mutual Fund</AlertDialogTitle>
            <AlertDialogDescription className="text-[var(--text2)]">
              Are you sure you want to delete <span className="font-medium text-[var(--text)]">{deleteConfirm?.name}</span>? 
              This action cannot be undone.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel className="btn-ghost">Cancel</AlertDialogCancel>
            <AlertDialogAction 
              onClick={handleDeleteHolding}
              className="bg-[var(--red)] hover:bg-[var(--red)]/90 text-white"
            >
              Delete
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  )
}
