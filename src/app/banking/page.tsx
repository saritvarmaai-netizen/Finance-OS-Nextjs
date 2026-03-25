'use client'

import { useState, useMemo } from 'react'
import { 
  Landmark, 
  Plus, 
  TrendingUp, 
  TrendingDown,
  Clock,
  Search,
  Pencil,
  Trash2,
  X
} from 'lucide-react'
import { 
  StatBox, 
  EntityBadge, 
  EmptyState, 
  SectionLabel,
  EntitySelect,
  AddForm,
  type FormField
} from '@/components/shared'
import { 
  useAccounts, 
  useFDs, 
  useTransactions,
  type AccountWithStats,
  type FixedDeposit,
  type Transaction,
  type Entity,
  type AccountFormData,
  type FDFormData,
  type TransactionFormData,
  type TransactionCategory
} from '@/hooks'
import { 
  fmt, 
  formatDateReadable, 
  daysLeft
} from '@/lib/utils'
import { ENTITY_MAP } from '@/types'
import { cn } from '@/lib/utils'
import { toast } from '@/hooks/use-toast'
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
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

// Transaction categories
const TRANSACTION_CATEGORIES: TransactionCategory[] = [
  'Salary', 'Investment', 'Dividend', 'FD Interest', 'Utilities', 'FD Creation', 'Transfer', 'Other'
]

export default function BankingPage() {
  const { data: accounts, loading: accountsLoading, createAccount, updateAccount, deleteAccount } = useAccounts()
  const { data: fds, loading: fdsLoading, createFD, updateFD, deleteFD } = useFDs()
  const { data: transactions, loading: txLoading, createTransaction, deleteTransaction } = useTransactions()
  
  const [selectedEntity, setSelectedEntity] = useState<Entity | 'all'>('all')
  const [searchQuery, setSearchQuery] = useState('')
  const [txFilter, setTxFilter] = useState<'all' | 'credit' | 'debit'>('all')

  // Form states
  const [showAccountForm, setShowAccountForm] = useState(false)
  const [showFDForm, setShowFDForm] = useState(false)
  const [showTransactionForm, setShowTransactionForm] = useState(false)
  
  // Edit states
  const [editingAccount, setEditingAccount] = useState<AccountWithStats | null>(null)
  const [editingFD, setEditingFD] = useState<FixedDeposit | null>(null)
  
  // Delete confirmation states
  const [deleteAccountConfirm, setDeleteAccountConfirm] = useState<AccountWithStats | null>(null)
  const [deleteFDConfirm, setDeleteFDConfirm] = useState<FixedDeposit | null>(null)
  const [deleteTransactionConfirm, setDeleteTransactionConfirm] = useState<Transaction | null>(null)

  // Filter data by entity
  const filteredAccounts = useMemo(() => {
    if (selectedEntity === 'all') return accounts
    return accounts.filter(a => a.entity === selectedEntity)
  }, [accounts, selectedEntity])

  const filteredFDs = useMemo(() => {
    if (selectedEntity === 'all') return fds
    return fds.filter(fd => fd.entity === selectedEntity)
  }, [fds, selectedEntity])

  const filteredTransactions = useMemo(() => {
    let txs = transactions
    if (selectedEntity !== 'all') {
      txs = txs.filter(t => t.entity === selectedEntity)
    }
    if (txFilter !== 'all') {
      txs = txs.filter(t => txFilter === 'credit' ? t.credit > 0 : t.debit > 0)
    }
    if (searchQuery) {
      txs = txs.filter(t => 
        t.description.toLowerCase().includes(searchQuery.toLowerCase()) ||
        t.category.toLowerCase().includes(searchQuery.toLowerCase())
      )
    }
    return txs.slice(0, 20)
  }, [transactions, selectedEntity, txFilter, searchQuery])

  // Calculate stats
  const stats = useMemo(() => {
    const totalBalance = filteredAccounts.reduce((sum, a) => sum + a.balance, 0)
    const totalInflow = filteredAccounts.reduce((sum, a) => sum + a.monthlyInflow, 0)
    const totalOutflow = filteredAccounts.reduce((sum, a) => sum + a.monthlyOutflow, 0)
    const totalFDValue = filteredFDs.reduce((sum, fd) => sum + fd.maturityAmount, 0)
    const activeFDs = filteredFDs.filter(fd => fd.status === 'active').length
    const maturingFDs = filteredFDs.filter(fd => {
      const days = daysLeft(fd.maturityDate)
      return days > 0 && days <= 30
    }).length
    
    return { totalBalance, totalInflow, totalOutflow, totalFDValue, activeFDs, maturingFDs }
  }, [filteredAccounts, filteredFDs])

  // Account form fields
  const accountFields: FormField[] = useMemo(() => [
    { key: 'bank', label: 'Bank', type: 'text', placeholder: 'e.g. HDFC Bank', required: true, defaultValue: editingAccount?.bank || '' },
    { key: 'name', label: 'Account Name', type: 'text', placeholder: 'e.g. Savings A/C', required: true, defaultValue: editingAccount?.name || '' },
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
      defaultValue: editingAccount?.entity || 'personal'
    },
    { key: 'balance', label: 'Balance', type: 'number', required: true, min: 0, defaultValue: editingAccount?.balance || 0 },
    { key: 'monthlyInflow', label: 'Monthly Inflow', type: 'number', min: 0, defaultValue: editingAccount?.monthlyInflow || 0 },
    { key: 'monthlyOutflow', label: 'Monthly Outflow', type: 'number', min: 0, defaultValue: editingAccount?.monthlyOutflow || 0 },
  ], [editingAccount])

  // FD form fields
  const fdFields: FormField[] = useMemo(() => [
    { 
      key: 'accountId', 
      label: 'Account', 
      type: 'select', 
      required: true,
      options: accounts.map(a => ({ value: a.id, label: `${a.bank} - ${a.name}` })),
      defaultValue: editingFD?.accountId || ''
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
      defaultValue: editingFD?.entity || 'personal'
    },
    { key: 'principal', label: 'Principal', type: 'number', required: true, min: 0, defaultValue: editingFD?.principal || 0 },
    { key: 'rate', label: 'Rate (%)', type: 'number', required: true, min: 0, max: 20, step: 0.01, defaultValue: editingFD?.rate || 7 },
    { key: 'startDate', label: 'Start Date', type: 'date', placeholder: 'DD-MM-YYYY', required: true, defaultValue: editingFD?.startDate || '' },
    { key: 'maturityDate', label: 'Maturity Date', type: 'date', placeholder: 'DD-MM-YYYY', required: true, defaultValue: editingFD?.maturityDate || '' },
  ], [accounts, editingFD])

  // Transaction form fields
  const transactionFields: FormField[] = useMemo(() => [
    { 
      key: 'accountId', 
      label: 'Account', 
      type: 'select', 
      required: true,
      options: accounts.map(a => ({ value: a.id, label: `${a.bank} - ${a.name}` })),
      defaultValue: ''
    },
    { key: 'date', label: 'Date', type: 'date', placeholder: 'DD-MM-YYYY', required: true, defaultValue: '' },
    { key: 'description', label: 'Description', type: 'text', placeholder: 'Transaction description', required: true, defaultValue: '' },
    { 
      key: 'category', 
      label: 'Category', 
      type: 'select', 
      required: true,
      options: TRANSACTION_CATEGORIES.map(c => ({ value: c, label: c })),
      defaultValue: 'Other'
    },
    { key: 'debit', label: 'Debit', type: 'number', min: 0, defaultValue: 0 },
    { key: 'credit', label: 'Credit', type: 'number', min: 0, defaultValue: 0 },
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
      defaultValue: 'personal'
    },
    { key: 'notes', label: 'Notes', type: 'text', placeholder: 'Optional notes', defaultValue: '' },
  ], [accounts])

  // Account handlers
  const handleAccountSubmit = async (data: Record<string, string | number>) => {
    const formData: AccountFormData = {
      bank: data.bank as string,
      name: data.name as string,
      entity: data.entity as Entity,
      balance: Number(data.balance),
      monthlyInflow: Number(data.monthlyInflow) || 0,
      monthlyOutflow: Number(data.monthlyOutflow) || 0,
    }

    if (editingAccount) {
      const result = await updateAccount(editingAccount.id, formData)
      if (result) {
        toast({ title: 'Account updated', description: `${formData.bank} - ${formData.name}` })
        setEditingAccount(null)
      }
    } else {
      const result = await createAccount(formData)
      if (result) {
        toast({ title: 'Account created', description: `${formData.bank} - ${formData.name}` })
        setShowAccountForm(false)
      }
    }
  }

  const handleDeleteAccount = async () => {
    if (!deleteAccountConfirm) return
    const success = await deleteAccount(deleteAccountConfirm.id)
    if (success) {
      toast({ title: 'Account deleted', description: `${deleteAccountConfirm.bank} - ${deleteAccountConfirm.name}` })
      setDeleteAccountConfirm(null)
    }
  }

  // FD handlers
  const handleFDSubmit = async (data: Record<string, string | number>) => {
    const formData: FDFormData = {
      accountId: data.accountId as string,
      entity: data.entity as Entity,
      principal: Number(data.principal),
      rate: Number(data.rate),
      startDate: data.startDate as string,
      maturityDate: data.maturityDate as string,
    }

    if (editingFD) {
      const result = await updateFD(editingFD.id, formData)
      if (result) {
        toast({ title: 'FD updated', description: `Principal: ${fmt(formData.principal)}` })
        setEditingFD(null)
      }
    } else {
      const result = await createFD(formData)
      if (result) {
        toast({ title: 'FD created', description: `Principal: ${fmt(formData.principal)}` })
        setShowFDForm(false)
      }
    }
  }

  const handleDeleteFD = async () => {
    if (!deleteFDConfirm) return
    const success = await deleteFD(deleteFDConfirm.id)
    if (success) {
      toast({ title: 'FD deleted', description: `Principal: ${fmt(deleteFDConfirm.principal)}` })
      setDeleteFDConfirm(null)
    }
  }

  // Transaction handlers
  const handleTransactionSubmit = async (data: Record<string, string | number>) => {
    const formData: TransactionFormData = {
      accountId: data.accountId as string,
      date: data.date as string,
      description: data.description as string,
      category: data.category as TransactionCategory,
      debit: Number(data.debit) || 0,
      credit: Number(data.credit) || 0,
      entity: data.entity as Entity,
      notes: data.notes as string,
    }

    const result = await createTransaction(formData)
    if (result) {
      toast({ title: 'Transaction created', description: formData.description })
      setShowTransactionForm(false)
    }
  }

  const handleDeleteTransaction = async () => {
    if (!deleteTransactionConfirm) return
    const success = await deleteTransaction(deleteTransactionConfirm.id)
    if (success) {
      toast({ title: 'Transaction deleted', description: deleteTransactionConfirm.description })
      setDeleteTransactionConfirm(null)
    }
  }

  const isLoading = accountsLoading || fdsLoading || txLoading

  if (isLoading) {
    return (
      <div className="p-6 lg:p-8">
        <div className="animate-pulse space-y-6">
          <div className="h-8 w-32 bg-[var(--surface2)] rounded" />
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
          <div className="w-10 h-10 rounded-xl bg-gradient-to-br from-[var(--personal)] to-[var(--personal)]/50 flex items-center justify-center">
            <Landmark className="w-5 h-5 text-white" />
          </div>
          <div>
            <h1 className="text-2xl font-playfair font-bold text-[var(--text)]">Banking</h1>
            <p className="text-sm text-[var(--text2)]">
              {filteredAccounts.length} accounts • {filteredFDs.length} FDs
            </p>
          </div>
        </div>
        <div className="flex items-center gap-2">
          <EntitySelect value={selectedEntity} onChange={setSelectedEntity} />
        </div>
      </div>

      {/* Stats Row */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <StatBox
          label="Total Balance"
          value={fmt(stats.totalBalance, true)}
          icon={Landmark}
          valueColor="text-[var(--gold)]"
        />
        <StatBox
          label="Monthly Inflow"
          value={fmt(stats.totalInflow, true)}
          icon={TrendingUp}
          valueColor="text-[var(--green)]"
        />
        <StatBox
          label="Monthly Outflow"
          value={fmt(stats.totalOutflow, true)}
          icon={TrendingDown}
          valueColor="text-[var(--red)]"
        />
        <StatBox
          label="FD Value"
          value={fmt(stats.totalFDValue, true)}
          subtitle={`${stats.activeFDs} active • ${stats.maturingFDs} maturing`}
          icon={Clock}
          valueColor="text-[var(--personal)]"
        />
      </div>

      {/* Account Cards */}
      <div className="space-y-3">
        <div className="flex items-center justify-between">
          <SectionLabel badge={filteredAccounts.length}>Accounts</SectionLabel>
          <button
            onClick={() => setShowAccountForm(true)}
            className="btn-gold flex items-center gap-1.5 text-sm"
          >
            <Plus className="w-4 h-4" />
            Add Account
          </button>
        </div>
        
        {showAccountForm && !editingAccount && (
          <AddForm
            fields={accountFields}
            onSubmit={handleAccountSubmit}
            onCancel={() => setShowAccountForm(false)}
            title="Add New Account"
          />
        )}
        
        {filteredAccounts.length > 0 ? (
          <div className="flex gap-4 overflow-x-auto pb-2 -mx-4 px-4 lg:mx-0 lg:px-0">
            {filteredAccounts.map(account => (
              <AccountCard 
                key={account.id} 
                account={account}
                onEdit={() => setEditingAccount(account)}
                onDelete={() => setDeleteAccountConfirm(account)}
              />
            ))}
          </div>
        ) : (
          <div className="card p-6">
            <EmptyState
              icon="🏦"
              title="No Accounts"
              description="Add your first bank account to get started"
            />
          </div>
        )}
      </div>

      {/* FD Tracker */}
      <div className="card p-4">
        <div className="flex items-center justify-between mb-4">
          <SectionLabel badge={filteredFDs.length}>Fixed Deposits</SectionLabel>
          <button
            onClick={() => setShowFDForm(true)}
            className="btn-gold flex items-center gap-1.5 text-sm"
          >
            <Plus className="w-4 h-4" />
            Add FD
          </button>
        </div>
        
        {showFDForm && !editingFD && (
          <AddForm
            fields={fdFields}
            onSubmit={handleFDSubmit}
            onCancel={() => setShowFDForm(false)}
            title="Add New Fixed Deposit"
          />
        )}
        
        <div className="overflow-x-auto">
          {filteredFDs.length > 0 ? (
            <table className="table-dark">
              <thead>
                <tr>
                  <th>Bank</th>
                  <th>Entity</th>
                  <th className="text-right">Principal</th>
                  <th>Rate</th>
                  <th>Maturity</th>
                  <th className="text-right">Maturity Amt</th>
                  <th className="text-right">Days Left</th>
                  <th>Status</th>
                  <th>Actions</th>
                </tr>
              </thead>
              <tbody>
                {filteredFDs.map(fd => {
                  const days = daysLeft(fd.maturityDate)
                  const statusColor = fd.status === 'matured' 
                    ? 'badge-red' 
                    : fd.status === 'maturing' 
                      ? 'badge-amber' 
                      : 'badge-green'
                  
                  return (
                    <tr key={fd.id}>
                      <td>
                        <div>
                          <p className="text-sm font-medium">{fd.account?.bank || 'Bank'}</p>
                          <p className="text-xs text-[var(--text3)]">{fd.account?.name || 'Account'}</p>
                        </div>
                      </td>
                      <td><EntityBadge entity={fd.entity} /></td>
                      <td className="text-right font-mono">{fmt(fd.principal)}</td>
                      <td className="font-mono">{fd.rate}%</td>
                      <td className="text-sm">{formatDateReadable(fd.maturityDate)}</td>
                      <td className="text-right font-mono text-[var(--gold)]">{fmt(fd.maturityAmount)}</td>
                      <td className="text-right">
                        <span className={cn(
                          'font-mono text-sm',
                          days <= 7 ? 'text-[var(--red)]' : days <= 30 ? 'text-[var(--amber)]' : 'text-[var(--text)]'
                        )}>
                          {days}d
                        </span>
                      </td>
                      <td>
                        <span className={cn('badge text-[9px]', statusColor)}>
                          {fd.status}
                        </span>
                      </td>
                      <td>
                        <div className="flex items-center gap-1">
                          <button
                            onClick={() => setEditingFD(fd)}
                            className="p-1.5 hover:bg-[var(--surface2)] rounded-lg transition-colors"
                            title="Edit"
                          >
                            <Pencil className="w-3.5 h-3.5 text-[var(--text2)]" />
                          </button>
                          <button
                            onClick={() => setDeleteFDConfirm(fd)}
                            className="p-1.5 hover:bg-[var(--red)]/10 rounded-lg transition-colors"
                            title="Delete"
                          >
                            <Trash2 className="w-3.5 h-3.5 text-[var(--red)]" />
                          </button>
                        </div>
                      </td>
                    </tr>
                  )
                })}
              </tbody>
            </table>
          ) : (
            <EmptyState
              icon="📜"
              title="No Fixed Deposits"
              description="Add your FDs to track maturity dates and interest"
            />
          )}
        </div>
      </div>

      {/* Transactions */}
      <div className="card p-4">
        <div className="flex items-center justify-between mb-4">
          <SectionLabel badge={filteredTransactions.length}>Recent Transactions</SectionLabel>
          <div className="flex items-center gap-2">
            <div className="relative">
              <Search className="w-4 h-4 absolute left-3 top-1/2 -translate-y-1/2 text-[var(--text3)]" />
              <input
                type="text"
                placeholder="Search..."
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                className="input-dark pl-9 w-40"
              />
            </div>
            <select
              value={txFilter}
              onChange={(e) => setTxFilter(e.target.value as typeof txFilter)}
              className="select-dark"
            >
              <option value="all">All</option>
              <option value="credit">Credits</option>
              <option value="debit">Debits</option>
            </select>
            <button
              onClick={() => setShowTransactionForm(true)}
              className="btn-gold flex items-center gap-1.5 text-sm"
            >
              <Plus className="w-4 h-4" />
              Add
            </button>
          </div>
        </div>
        
        {showTransactionForm && (
          <AddForm
            fields={transactionFields}
            onSubmit={handleTransactionSubmit}
            onCancel={() => setShowTransactionForm(false)}
            title="Add New Transaction"
          />
        )}
        
        <div className="overflow-x-auto">
          {filteredTransactions.length > 0 ? (
            <table className="table-dark">
              <thead>
                <tr>
                  <th>Date</th>
                  <th>Description</th>
                  <th>Account</th>
                  <th>Category</th>
                  <th>Entity</th>
                  <th className="text-right">Amount</th>
                  <th>Actions</th>
                </tr>
              </thead>
              <tbody>
                {filteredTransactions.map(tx => (
                  <tr key={tx.id}>
                    <td className="text-sm text-[var(--text2)]">
                      {formatDateReadable(tx.date)}
                    </td>
                    <td>
                      <p className="text-sm truncate max-w-48">{tx.description}</p>
                    </td>
                    <td className="text-sm text-[var(--text2)]">
                      {tx.account?.bank}
                    </td>
                    <td>
                      <span className="badge badge-gold text-[9px]">{tx.category}</span>
                    </td>
                    <td><EntityBadge entity={tx.entity} /></td>
                    <td className="text-right">
                      {tx.credit > 0 ? (
                        <span className="text-[var(--green)] font-mono">
                          +{fmt(tx.credit)}
                        </span>
                      ) : (
                        <span className="text-[var(--red)] font-mono">
                          -{fmt(tx.debit)}
                        </span>
                      )}
                    </td>
                    <td>
                      <button
                        onClick={() => setDeleteTransactionConfirm(tx)}
                        className="p-1.5 hover:bg-[var(--red)]/10 rounded-lg transition-colors"
                        title="Delete"
                      >
                        <Trash2 className="w-3.5 h-3.5 text-[var(--red)]" />
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          ) : (
            <EmptyState
              icon="📋"
              title="No Transactions"
              description="Transactions will appear here when you add them"
            />
          )}
        </div>
      </div>

      {/* Edit Account Dialog */}
      <Dialog open={!!editingAccount} onOpenChange={(open) => !open && setEditingAccount(null)}>
        <DialogContent className="max-w-2xl bg-[var(--surface)] border-[var(--border)]">
          <DialogHeader>
            <DialogTitle className="text-[var(--text)]">Edit Account</DialogTitle>
          </DialogHeader>
          <AddForm
            fields={accountFields}
            onSubmit={handleAccountSubmit}
            onCancel={() => setEditingAccount(null)}
          />
        </DialogContent>
      </Dialog>

      {/* Edit FD Dialog */}
      <Dialog open={!!editingFD} onOpenChange={(open) => !open && setEditingFD(null)}>
        <DialogContent className="max-w-2xl bg-[var(--surface)] border-[var(--border)]">
          <DialogHeader>
            <DialogTitle className="text-[var(--text)]">Edit Fixed Deposit</DialogTitle>
          </DialogHeader>
          <AddForm
            fields={fdFields}
            onSubmit={handleFDSubmit}
            onCancel={() => setEditingFD(null)}
          />
        </DialogContent>
      </Dialog>

      {/* Delete Account Confirmation */}
      <AlertDialog open={!!deleteAccountConfirm} onOpenChange={(open) => !open && setDeleteAccountConfirm(null)}>
        <AlertDialogContent className="bg-[var(--surface)] border-[var(--border)]">
          <AlertDialogHeader>
            <AlertDialogTitle className="text-[var(--text)]">Delete Account</AlertDialogTitle>
            <AlertDialogDescription className="text-[var(--text2)]">
              Are you sure you want to delete <strong>{deleteAccountConfirm?.bank} - {deleteAccountConfirm?.name}</strong>? 
              This will also delete all associated FDs and transactions. This action cannot be undone.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel className="bg-[var(--surface2)] border-[var(--border)] text-[var(--text)] hover:bg-[var(--surface3)]">
              Cancel
            </AlertDialogCancel>
            <AlertDialogAction 
              onClick={handleDeleteAccount}
              className="bg-[var(--red)] text-white hover:bg-[var(--red)]/80"
            >
              Delete
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>

      {/* Delete FD Confirmation */}
      <AlertDialog open={!!deleteFDConfirm} onOpenChange={(open) => !open && setDeleteFDConfirm(null)}>
        <AlertDialogContent className="bg-[var(--surface)] border-[var(--border)]">
          <AlertDialogHeader>
            <AlertDialogTitle className="text-[var(--text)]">Delete Fixed Deposit</AlertDialogTitle>
            <AlertDialogDescription className="text-[var(--text2)]">
              Are you sure you want to delete this FD with principal <strong>{deleteFDConfirm?.principal && fmt(deleteFDConfirm.principal)}</strong>? 
              This action cannot be undone.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel className="bg-[var(--surface2)] border-[var(--border)] text-[var(--text)] hover:bg-[var(--surface3)]">
              Cancel
            </AlertDialogCancel>
            <AlertDialogAction 
              onClick={handleDeleteFD}
              className="bg-[var(--red)] text-white hover:bg-[var(--red)]/80"
            >
              Delete
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>

      {/* Delete Transaction Confirmation */}
      <AlertDialog open={!!deleteTransactionConfirm} onOpenChange={(open) => !open && setDeleteTransactionConfirm(null)}>
        <AlertDialogContent className="bg-[var(--surface)] border-[var(--border)]">
          <AlertDialogHeader>
            <AlertDialogTitle className="text-[var(--text)]">Delete Transaction</AlertDialogTitle>
            <AlertDialogDescription className="text-[var(--text2)]">
              Are you sure you want to delete this transaction? 
              <br />
              <strong>{deleteTransactionConfirm?.description}</strong>
              <br />
              <span className="text-[var(--text3)]">
                {deleteTransactionConfirm?.credit ? `+${fmt(deleteTransactionConfirm.credit)}` : 
                 deleteTransactionConfirm?.debit ? `-${fmt(deleteTransactionConfirm.debit)}` : ''}
              </span>
              <br />
              This action cannot be undone and will reverse the balance change.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel className="bg-[var(--surface2)] border-[var(--border)] text-[var(--text)] hover:bg-[var(--surface3)]">
              Cancel
            </AlertDialogCancel>
            <AlertDialogAction 
              onClick={handleDeleteTransaction}
              className="bg-[var(--red)] text-white hover:bg-[var(--red)]/80"
            >
              Delete
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  )
}

// Account Card Component
function AccountCard({ 
  account, 
  onEdit, 
  onDelete 
}: { 
  account: AccountWithStats
  onEdit: () => void
  onDelete: () => void
}) {
  const entityInfo = ENTITY_MAP[account.entity]
  
  const getBorderClass = () => {
    if (account.entity === 'personal') return 'border-top-personal'
    if (account.entity === 'huf') return 'border-top-huf'
    return 'border-top-firm'
  }
  
  return (
    <div className={cn(
      'card min-w-72 p-4 flex-shrink-0',
      getBorderClass()
    )}>
      <div className="flex items-start justify-between mb-3">
        <div>
          <p className="text-sm font-medium text-[var(--text)]">{account.bank}</p>
          <p className="text-xs text-[var(--text3)]">{account.name}</p>
        </div>
        <div className="flex items-center gap-1">
          <EntityBadge entity={account.entity} />
          <button
            onClick={onEdit}
            className="p-1.5 hover:bg-[var(--surface2)] rounded-lg transition-colors ml-1"
            title="Edit"
          >
            <Pencil className="w-3.5 h-3.5 text-[var(--text2)]" />
          </button>
          <button
            onClick={onDelete}
            className="p-1.5 hover:bg-[var(--red)]/10 rounded-lg transition-colors"
            title="Delete"
          >
            <Trash2 className="w-3.5 h-3.5 text-[var(--red)]" />
          </button>
        </div>
      </div>
      
      <div className="text-2xl font-bold font-playfair text-[var(--gold)] mb-3">
        {fmt(account.balance, true)}
      </div>
      
      <div className="flex items-center gap-4 text-xs">
        <div className="flex items-center gap-1 text-[var(--green)]">
          <TrendingUp className="w-3 h-3" />
          <span>{fmt(account.monthlyInflow)}</span>
        </div>
        <div className="flex items-center gap-1 text-[var(--red)]">
          <TrendingDown className="w-3 h-3" />
          <span>{fmt(account.monthlyOutflow)}</span>
        </div>
      </div>
      
      {(account.isClubbed || account.isAutoFD) && (
        <div className="flex gap-2 mt-3">
          {account.isClubbed && (
            <span className="badge badge-blue text-[9px]">Clubbed</span>
          )}
          {account.isAutoFD && (
            <span className="badge badge-amber text-[9px]">Auto-FD</span>
          )}
        </div>
      )}
    </div>
  )
}
