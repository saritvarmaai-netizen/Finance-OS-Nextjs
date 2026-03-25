'use client'

import { useState, useEffect } from 'react'
import { 
  Settings as SettingsIcon, 
  Download, 
  Upload, 
  Trash2,
  Bell,
  Database,
  Shield,
  CheckCircle,
  AlertTriangle,
  RefreshCw,
  Server,
  Cloud,
  FolderOpen,
  Clock,
  Zap,
  TrendingUp,
  PiggyBank,
  FileText,
  AlertCircle,
  X
} from 'lucide-react'
import { SectionLabel, EmptyState } from '@/components/shared'
import { useNetWorth, useAccounts, useTransactions, useMFHoldings, useShareHoldings, useFDs } from '@/hooks'
import { fmt, getCurrentFY } from '@/lib/utils'
import { cn } from '@/lib/utils'

// Types
interface AlertSettings {
  advanceTaxReminders: boolean
  fdMaturityAlerts: boolean
  fdAlertDaysAhead: number
  ltcgThresholdWarning: number
  idleCashAlert: boolean
  autoBackup: 'daily' | 'weekly' | 'manual'
  lastBackup: string | null
}

interface HealthStatus {
  database: 'connected' | 'error'
  aiGateway: 'available' | 'unavailable' | 'not_configured'
  mfapi: 'reachable' | 'unreachable'
  fileWatcher: 'active' | 'inactive'
  lastAiCall: string | null
}

interface HealthResponse extends HealthStatus {
  timestamp: string
  counts: {
    accounts: number
    transactions: number
    mfHoldings: number
    shareHoldings: number
    fixedDeposits: number
  }
}

// Status badge component
function StatusBadge({ status, label }: { status: string; label: string }) {
  const getStatusStyle = () => {
    switch (status) {
      case 'connected':
      case 'available':
      case 'reachable':
      case 'active':
        return 'bg-[rgba(34,197,94,0.15)] text-[var(--green)]'
      case 'error':
      case 'unavailable':
      case 'unreachable':
      case 'inactive':
        return 'bg-[rgba(244,63,94,0.15)] text-[var(--red)]'
      case 'not_configured':
        return 'bg-[rgba(251,191,36,0.15)] text-[var(--amber)]'
      default:
        return 'bg-[var(--surface2)] text-[var(--text2)]'
    }
  }

  const getIcon = () => {
    switch (status) {
      case 'connected':
      case 'available':
      case 'reachable':
      case 'active':
        return <CheckCircle className="w-3 h-3" />
      case 'error':
      case 'unavailable':
      case 'unreachable':
      case 'inactive':
        return <AlertCircle className="w-3 h-3" />
      case 'not_configured':
        return <AlertTriangle className="w-3 h-3" />
      default:
        return null
    }
  }

  return (
    <span className={cn('badge gap-1', getStatusStyle())}>
      {getIcon()}
      {label}
    </span>
  )
}

// Confirmation Dialog
function ConfirmDialog({
  open,
  title,
  description,
  confirmLabel,
  onConfirm,
  onCancel,
  danger = false
}: {
  open: boolean
  title: string
  description: string
  confirmLabel: string
  onConfirm: () => void
  onCancel: () => void
  danger?: boolean
}) {
  if (!open) return null

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50">
      <div className="card p-6 max-w-md w-full mx-4 animate-in fade-in slide-in-from-bottom-4 duration-200">
        <h3 className="text-lg font-bold text-[var(--text)] mb-2">{title}</h3>
        <p className="text-sm text-[var(--text2)] mb-4">{description}</p>
        <div className="flex gap-2 justify-end">
          <button onClick={onCancel} className="btn-ghost">
            Cancel
          </button>
          <button
            onClick={onConfirm}
            className={cn(danger ? 'btn-danger' : 'btn-gold')}
          >
            {confirmLabel}
          </button>
        </div>
      </div>
    </div>
  )
}

export default function SettingsPage() {
  const { data: netWorthData, refetch } = useNetWorth()
  const { data: accounts } = useAccounts()
  const { data: transactions } = useTransactions({})
  const { data: mfHoldings } = useMFHoldings()
  const { data: shareHoldings } = useShareHoldings()
  const { data: fds } = useFDs()

  // State
  const [exporting, setExporting] = useState(false)
  const [importing, setImporting] = useState(false)
  const [alertSettings, setAlertSettings] = useState<AlertSettings>({
    advanceTaxReminders: true,
    fdMaturityAlerts: true,
    fdAlertDaysAhead: 7,
    ltcgThresholdWarning: 80,
    idleCashAlert: true,
    autoBackup: 'manual',
    lastBackup: null,
  })
  const [healthStatus, setHealthStatus] = useState<HealthResponse | null>(null)
  const [saving, setSaving] = useState(false)
  const [runningHealthCheck, setRunningHealthCheck] = useState(false)
  const [backingUp, setBackingUp] = useState(false)
  
  // Delete confirmation state
  const [deleteTarget, setDeleteTarget] = useState<string | null>(null)
  const [deleteStep, setDeleteStep] = useState(0) // 0: closed, 1: first confirm, 2: danger confirm

  // Load alert settings
  useEffect(() => {
    fetch('/api/settings/alerts')
      .then(res => res.json())
      .then(data => {
        if (data.data) {
          setAlertSettings(data.data)
        }
      })
      .catch(console.error)
  }, [])

  // Load health status
  const loadHealthStatus = async () => {
    setRunningHealthCheck(true)
    try {
      const response = await fetch('/api/settings/health')
      const data = await response.json()
      if (data.data) {
        setHealthStatus(data.data)
      }
    } catch (error) {
      console.error('Failed to load health status:', error)
    } finally {
      setRunningHealthCheck(false)
    }
  }

  useEffect(() => {
    loadHealthStatus()
  }, [])

  // Update alert setting
  const updateAlertSetting = async (key: keyof AlertSettings, value: unknown) => {
    setAlertSettings(prev => ({ ...prev, [key]: value }))
    
    setSaving(true)
    try {
      await fetch('/api/settings/alerts', {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ [key]: value }),
      })
    } catch (error) {
      console.error('Failed to update setting:', error)
    } finally {
      setSaving(false)
    }
  }

  // Handle export
  const handleExport = async () => {
    setExporting(true)
    try {
      const response = await fetch('/api/export')
      const data = await response.json()
      
      const blob = new Blob([JSON.stringify(data, null, 2)], { type: 'application/json' })
      const url = URL.createObjectURL(blob)
      const a = document.createElement('a')
      a.href = url
      a.download = `financeos-export-${new Date().toISOString().split('T')[0]}.json`
      document.body.appendChild(a)
      a.click()
      document.body.removeChild(a)
      URL.revokeObjectURL(url)
    } catch (error) {
      console.error('Export failed:', error)
    } finally {
      setExporting(false)
    }
  }

  // Handle import
  const handleImport = async (event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0]
    if (!file) return

    setImporting(true)
    try {
      const text = await file.text()
      const data = JSON.parse(text)
      
      const response = await fetch('/api/import', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(data)
      })
      
      if (response.ok) {
        refetch()
        loadHealthStatus()
      }
    } catch (error) {
      console.error('Import failed:', error)
    } finally {
      setImporting(false)
    }
    // Reset input
    event.target.value = ''
  }

  // Handle backup
  const handleBackup = async () => {
    setBackingUp(true)
    try {
      // Export and download
      await handleExport()
      
      // Record backup timestamp
      await fetch('/api/settings/alerts?action=backup', { method: 'POST' })
      
      // Refresh settings
      setAlertSettings(prev => ({ ...prev, lastBackup: new Date().toISOString() }))
    } catch (error) {
      console.error('Backup failed:', error)
    } finally {
      setBackingUp(false)
    }
  }

  // Handle delete
  const handleDelete = async (target: string) => {
    if (deleteStep === 0) {
      setDeleteTarget(target)
      setDeleteStep(1)
      return
    }

    if (deleteStep === 1 && target === 'all') {
      setDeleteStep(2)
      return
    }

    try {
      const response = await fetch(`/api/settings/data?target=${target}`, {
        method: 'DELETE',
      })
      
      if (response.ok) {
        refetch()
        loadHealthStatus()
      }
    } catch (error) {
      console.error('Delete failed:', error)
    } finally {
      setDeleteTarget(null)
      setDeleteStep(0)
    }
  }

  const closeDeleteDialog = () => {
    setDeleteTarget(null)
    setDeleteStep(0)
  }

  const getDeleteDescription = (target: string) => {
    const descriptions: Record<string, string> = {
      transactions: `This will permanently delete all ${transactions?.length || 0} transactions. Account balances will be preserved.`,
      mf_holdings: `This will permanently delete all ${mfHoldings?.length || 0} mutual fund holdings.`,
      share_holdings: `This will permanently delete all ${shareHoldings?.length || 0} share holdings.`,
      fixed_deposits: `This will permanently delete all ${fds?.length || 0} fixed deposits.`,
      all: 'This will permanently delete ALL data including accounts, transactions, investments, and FDs. Settings and activity logs will be preserved.',
    }
    return descriptions[target] || ''
  }

  return (
    <div className="p-4 lg:p-6 space-y-6">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 rounded-xl bg-gradient-to-br from-[var(--text2)] to-[var(--text3)] flex items-center justify-center">
            <SettingsIcon className="w-5 h-5 text-white" />
          </div>
          <div>
            <h1 className="text-2xl font-playfair font-bold text-[var(--text)]">Settings</h1>
            <p className="text-sm text-[var(--text2)]">
              Manage alerts, data, and preferences
            </p>
          </div>
        </div>
        {saving && (
          <span className="text-xs text-[var(--amber)] flex items-center gap-1">
            <RefreshCw className="w-3 h-3 animate-spin" />
            Saving...
          </span>
        )}
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Alerts & Notifications */}
        <div className="card p-4">
          <div className="flex items-center gap-2 mb-4">
            <Bell className="w-4 h-4 text-[var(--gold)]" />
            <SectionLabel>Alerts & Notifications</SectionLabel>
          </div>
          
          <div className="space-y-4">
            {/* Advance Tax Reminders */}
            <div className="flex items-center justify-between p-3 bg-[var(--surface2)] rounded-lg">
              <div>
                <p className="text-sm text-[var(--text)]">Advance Tax Reminders</p>
                <p className="text-xs text-[var(--text3)]">15 days before each installment</p>
              </div>
              <label className="relative inline-flex items-center cursor-pointer">
                <input
                  type="checkbox"
                  checked={alertSettings.advanceTaxReminders}
                  onChange={(e) => updateAlertSetting('advanceTaxReminders', e.target.checked)}
                  className="sr-only peer"
                />
                <div className="w-11 h-6 bg-[var(--surface3)] rounded-full peer peer-checked:bg-[var(--gold)] after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-white after:rounded-full after:h-5 after:w-5 after:transition-all peer-checked:after:translate-x-full"></div>
              </label>
            </div>

            {/* FD Maturity Alerts */}
            <div className="flex items-center justify-between p-3 bg-[var(--surface2)] rounded-lg">
              <div>
                <p className="text-sm text-[var(--text)]">FD Maturity Alerts</p>
                <p className="text-xs text-[var(--text3)]">Get notified before FDs mature</p>
              </div>
              <label className="relative inline-flex items-center cursor-pointer">
                <input
                  type="checkbox"
                  checked={alertSettings.fdMaturityAlerts}
                  onChange={(e) => updateAlertSetting('fdMaturityAlerts', e.target.checked)}
                  className="sr-only peer"
                />
                <div className="w-11 h-6 bg-[var(--surface3)] rounded-full peer peer-checked:bg-[var(--gold)] after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-white after:rounded-full after:h-5 after:w-5 after:transition-all peer-checked:after:translate-x-full"></div>
              </label>
            </div>

            {/* FD Alert Days Ahead */}
            <div className="flex items-center justify-between p-3 bg-[var(--surface2)] rounded-lg">
              <div>
                <p className="text-sm text-[var(--text)]">FD Alert Days Ahead</p>
                <p className="text-xs text-[var(--text3)]">Days before maturity to alert</p>
              </div>
              <input
                type="number"
                min={1}
                max={30}
                value={alertSettings.fdAlertDaysAhead}
                onChange={(e) => updateAlertSetting('fdAlertDaysAhead', parseInt(e.target.value) || 7)}
                className="input-dark w-20 text-center"
              />
            </div>

            {/* LTCG Threshold Warning */}
            <div className="flex items-center justify-between p-3 bg-[var(--surface2)] rounded-lg">
              <div>
                <p className="text-sm text-[var(--text)]">LTCG Threshold Warning</p>
                <p className="text-xs text-[var(--text3)]">Alert when % of limit consumed</p>
              </div>
              <div className="flex items-center gap-1">
                <input
                  type="number"
                  min={50}
                  max={100}
                  value={alertSettings.ltcgThresholdWarning}
                  onChange={(e) => updateAlertSetting('ltcgThresholdWarning', parseInt(e.target.value) || 80)}
                  className="input-dark w-16 text-center"
                />
                <span className="text-sm text-[var(--text2)]">%</span>
              </div>
            </div>

            {/* Idle Cash Alert */}
            <div className="flex items-center justify-between p-3 bg-[var(--surface2)] rounded-lg">
              <div>
                <p className="text-sm text-[var(--text)]">Idle Cash Alert</p>
                <p className="text-xs text-[var(--text3)]">Warn when savings balance is high</p>
              </div>
              <label className="relative inline-flex items-center cursor-pointer">
                <input
                  type="checkbox"
                  checked={alertSettings.idleCashAlert}
                  onChange={(e) => updateAlertSetting('idleCashAlert', e.target.checked)}
                  className="sr-only peer"
                />
                <div className="w-11 h-6 bg-[var(--surface3)] rounded-full peer peer-checked:bg-[var(--gold)] after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-white after:rounded-full after:h-5 after:w-5 after:transition-all peer-checked:after:translate-x-full"></div>
              </label>
            </div>
          </div>
        </div>

        {/* System Health */}
        <div className="card p-4">
          <div className="flex items-center justify-between mb-4">
            <div className="flex items-center gap-2">
              <Server className="w-4 h-4 text-[var(--gold)]" />
              <SectionLabel>System Health</SectionLabel>
            </div>
            <button
              onClick={loadHealthStatus}
              disabled={runningHealthCheck}
              className="btn-ghost text-xs flex items-center gap-1"
            >
              <RefreshCw className={cn('w-3 h-3', runningHealthCheck && 'animate-spin')} />
              Refresh
            </button>
          </div>

          {healthStatus ? (
            <div className="space-y-3">
              {/* Status Rows */}
              <div className="grid grid-cols-2 gap-3">
                <div className="flex items-center justify-between p-3 bg-[var(--surface2)] rounded-lg">
                  <div className="flex items-center gap-2">
                    <Database className="w-4 h-4 text-[var(--text2)]" />
                    <span className="text-sm text-[var(--text)]">Database</span>
                  </div>
                  <StatusBadge status={healthStatus.database} label={healthStatus.database === 'connected' ? 'OK' : 'Error'} />
                </div>

                <div className="flex items-center justify-between p-3 bg-[var(--surface2)] rounded-lg">
                  <div className="flex items-center gap-2">
                    <Zap className="w-4 h-4 text-[var(--text2)]" />
                    <span className="text-sm text-[var(--text)]">AI Gateway</span>
                  </div>
                  <StatusBadge 
                    status={healthStatus.aiGateway} 
                    label={healthStatus.aiGateway === 'available' ? 'OK' : healthStatus.aiGateway === 'not_configured' ? 'Setup' : 'Error'} 
                  />
                </div>

                <div className="flex items-center justify-between p-3 bg-[var(--surface2)] rounded-lg">
                  <div className="flex items-center gap-2">
                    <Cloud className="w-4 h-4 text-[var(--text2)]" />
                    <span className="text-sm text-[var(--text)]">MFAPI</span>
                  </div>
                  <StatusBadge status={healthStatus.mfapi} label={healthStatus.mfapi === 'reachable' ? 'OK' : 'Error'} />
                </div>

                <div className="flex items-center justify-between p-3 bg-[var(--surface2)] rounded-lg">
                  <div className="flex items-center gap-2">
                    <FolderOpen className="w-4 h-4 text-[var(--text2)]" />
                    <span className="text-sm text-[var(--text)]">File Watcher</span>
                  </div>
                  <StatusBadge status={healthStatus.fileWatcher} label={healthStatus.fileWatcher === 'active' ? 'Active' : 'Off'} />
                </div>
              </div>

              {/* Last AI Call */}
              <div className="flex items-center justify-between p-3 bg-[var(--surface2)] rounded-lg">
                <div className="flex items-center gap-2">
                  <Clock className="w-4 h-4 text-[var(--text2)]" />
                  <span className="text-sm text-[var(--text)]">Last AI Call</span>
                </div>
                <span className="text-xs text-[var(--text2)]">
                  {healthStatus.lastAiCall 
                    ? new Date(healthStatus.lastAiCall).toLocaleString()
                    : 'Never'
                  }
                </span>
              </div>

              {/* Data Counts */}
              <div className="grid grid-cols-5 gap-2 pt-2">
                <div className="text-center p-2 bg-[var(--surface2)] rounded-lg">
                  <p className="text-lg font-bold text-[var(--text)]">{healthStatus.counts.accounts}</p>
                  <p className="text-[10px] text-[var(--text3)]">Accounts</p>
                </div>
                <div className="text-center p-2 bg-[var(--surface2)] rounded-lg">
                  <p className="text-lg font-bold text-[var(--text)]">{healthStatus.counts.transactions}</p>
                  <p className="text-[10px] text-[var(--text3)]">Trans</p>
                </div>
                <div className="text-center p-2 bg-[var(--surface2)] rounded-lg">
                  <p className="text-lg font-bold text-[var(--text)]">{healthStatus.counts.mfHoldings}</p>
                  <p className="text-[10px] text-[var(--text3)]">MFs</p>
                </div>
                <div className="text-center p-2 bg-[var(--surface2)] rounded-lg">
                  <p className="text-lg font-bold text-[var(--text)]">{healthStatus.counts.shareHoldings}</p>
                  <p className="text-[10px] text-[var(--text3)]">Shares</p>
                </div>
                <div className="text-center p-2 bg-[var(--surface2)] rounded-lg">
                  <p className="text-lg font-bold text-[var(--text)]">{healthStatus.counts.fixedDeposits}</p>
                  <p className="text-[10px] text-[var(--text3)]">FDs</p>
                </div>
              </div>
            </div>
          ) : (
            <div className="flex items-center justify-center h-40">
              <RefreshCw className="w-6 h-6 animate-spin text-[var(--gold)]" />
            </div>
          )}
        </div>

        {/* Backup & Privacy */}
        <div className="card p-4">
          <div className="flex items-center gap-2 mb-4">
            <Shield className="w-4 h-4 text-[var(--gold)]" />
            <SectionLabel>Backup & Privacy</SectionLabel>
          </div>

          <div className="space-y-4">
            {/* Privacy Notice */}
            <div className="p-3 bg-[rgba(34,197,94,0.1)] border border-[rgba(34,197,94,0.2)] rounded-lg">
              <div className="flex items-center gap-2">
                <CheckCircle className="w-4 h-4 text-[var(--green)]" />
                <span className="text-sm text-[var(--text)]">All data stored locally</span>
              </div>
              <p className="text-xs text-[var(--text2)] mt-1 ml-6">
                SQLite database • FY {getCurrentFY()} • Net Worth: {fmt(netWorthData?.netWorth || 0, true)}
              </p>
            </div>

            {/* Last Backup */}
            <div className="flex items-center justify-between p-3 bg-[var(--surface2)] rounded-lg">
              <div>
                <p className="text-sm text-[var(--text)]">Last Backup</p>
                <p className="text-xs text-[var(--text3)]">
                  {alertSettings.lastBackup 
                    ? new Date(alertSettings.lastBackup).toLocaleString()
                    : 'Never'
                  }
                </p>
              </div>
              <button
                onClick={handleBackup}
                disabled={backingUp}
                className="btn-gold flex items-center gap-2"
              >
                {backingUp ? (
                  <>
                    <RefreshCw className="w-4 h-4 animate-spin" />
                    Backing up...
                  </>
                ) : (
                  <>
                    <Download className="w-4 h-4" />
                    Backup Now
                  </>
                )}
              </button>
            </div>

            {/* Auto Backup */}
            <div className="flex items-center justify-between p-3 bg-[var(--surface2)] rounded-lg">
              <div>
                <p className="text-sm text-[var(--text)]">Auto Backup</p>
                <p className="text-xs text-[var(--text3)]">Frequency of automatic backups</p>
              </div>
              <select
                value={alertSettings.autoBackup}
                onChange={(e) => updateAlertSetting('autoBackup', e.target.value)}
                className="select-dark"
              >
                <option value="manual">Manual</option>
                <option value="daily">Daily</option>
                <option value="weekly">Weekly</option>
              </select>
            </div>
          </div>
        </div>

        {/* Data Management */}
        <div className="card p-4">
          <div className="flex items-center gap-2 mb-4">
            <Database className="w-4 h-4 text-[var(--gold)]" />
            <SectionLabel>Data Management</SectionLabel>
          </div>

          <div className="space-y-3">
            {/* Export */}
            <div className="flex items-center justify-between p-3 bg-[var(--surface2)] rounded-lg">
              <div className="flex items-center gap-3">
                <Download className="w-5 h-5 text-[var(--gold)]" />
                <div>
                  <p className="text-sm text-[var(--text)]">Export All Data</p>
                  <p className="text-xs text-[var(--text3)]">Download as JSON file</p>
                </div>
              </div>
              <button
                onClick={handleExport}
                disabled={exporting}
                className="btn-ghost"
              >
                {exporting ? 'Exporting...' : 'Export'}
              </button>
            </div>

            {/* Import */}
            <div className="flex items-center justify-between p-3 bg-[var(--surface2)] rounded-lg">
              <div className="flex items-center gap-3">
                <Upload className="w-5 h-5 text-[var(--blue)]" />
                <div>
                  <p className="text-sm text-[var(--text)]">Import Data</p>
                  <p className="text-xs text-[var(--text3)]">Restore from backup</p>
                </div>
              </div>
              <label className="btn-ghost cursor-pointer">
                {importing ? 'Importing...' : 'Import'}
                <input
                  type="file"
                  accept=".json"
                  onChange={handleImport}
                  className="hidden"
                  disabled={importing}
                />
              </label>
            </div>

            <div className="border-t border-[var(--border)] pt-3 mt-3">
              <p className="text-xs text-[var(--text3)] mb-3">Individual Data Deletion</p>

              {/* Delete Transactions */}
              <div className="flex items-center justify-between p-3 bg-[var(--surface2)] rounded-lg mb-2">
                <div className="flex items-center gap-3">
                  <FileText className="w-4 h-4 text-[var(--text2)]" />
                  <div>
                    <p className="text-sm text-[var(--text)]">Delete Transactions</p>
                    <p className="text-xs text-[var(--text3)]">{transactions?.length || 0} records</p>
                  </div>
                </div>
                <button
                  onClick={() => handleDelete('transactions')}
                  className="btn-ghost text-xs text-[var(--red)] border-[var(--red)]"
                >
                  Delete
                </button>
              </div>

              {/* Delete MF Holdings */}
              <div className="flex items-center justify-between p-3 bg-[var(--surface2)] rounded-lg mb-2">
                <div className="flex items-center gap-3">
                  <TrendingUp className="w-4 h-4 text-[var(--text2)]" />
                  <div>
                    <p className="text-sm text-[var(--text)]">Delete MF Holdings</p>
                    <p className="text-xs text-[var(--text3)]">{mfHoldings?.length || 0} records</p>
                  </div>
                </div>
                <button
                  onClick={() => handleDelete('mf_holdings')}
                  className="btn-ghost text-xs text-[var(--red)] border-[var(--red)]"
                >
                  Delete
                </button>
              </div>

              {/* Delete Share Holdings */}
              <div className="flex items-center justify-between p-3 bg-[var(--surface2)] rounded-lg mb-2">
                <div className="flex items-center gap-3">
                  <TrendingUp className="w-4 h-4 text-[var(--text2)]" />
                  <div>
                    <p className="text-sm text-[var(--text)]">Delete Share Holdings</p>
                    <p className="text-xs text-[var(--text3)]">{shareHoldings?.length || 0} records</p>
                  </div>
                </div>
                <button
                  onClick={() => handleDelete('share_holdings')}
                  className="btn-ghost text-xs text-[var(--red)] border-[var(--red)]"
                >
                  Delete
                </button>
              </div>

              {/* Delete FDs */}
              <div className="flex items-center justify-between p-3 bg-[var(--surface2)] rounded-lg">
                <div className="flex items-center gap-3">
                  <PiggyBank className="w-4 h-4 text-[var(--text2)]" />
                  <div>
                    <p className="text-sm text-[var(--text)]">Delete Fixed Deposits</p>
                    <p className="text-xs text-[var(--text3)]">{fds?.length || 0} records</p>
                  </div>
                </div>
                <button
                  onClick={() => handleDelete('fixed_deposits')}
                  className="btn-ghost text-xs text-[var(--red)] border-[var(--red)]"
                >
                  Delete
                </button>
              </div>
            </div>

            {/* DANGER ZONE */}
            <div className={cn(
              "p-3 rounded-lg border transition-colors",
              deleteTarget === 'all' && deleteStep >= 1
                ? "bg-[rgba(244,63,94,0.2)] border-[var(--red)]"
                : "bg-[rgba(244,63,94,0.05)] border-[rgba(244,63,94,0.2)]"
            )}>
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-3">
                  <AlertTriangle className="w-5 h-5 text-[var(--red)]" />
                  <div>
                    <p className="text-sm font-medium text-[var(--red)]">Delete All App Data</p>
                    <p className="text-xs text-[var(--text3)]">Permanently remove everything</p>
                  </div>
                </div>
                <button
                  onClick={() => handleDelete('all')}
                  className="btn-danger flex items-center gap-2"
                >
                  <Trash2 className="w-4 h-4" />
                  {deleteStep === 2 ? 'CONFIRM DELETE ALL' : 'Delete All'}
                </button>
              </div>
            </div>
          </div>
        </div>

        {/* About */}
        <div className="card p-4 lg:col-span-2">
          <SectionLabel>About FinanceOS</SectionLabel>
          <div className="mt-4 grid grid-cols-2 md:grid-cols-4 gap-4">
            <div className="p-3 bg-[var(--surface2)] rounded-lg text-center">
              <p className="text-xl font-bold font-playfair text-[var(--gold)]">v2.0.0</p>
              <p className="text-xs text-[var(--text3)]">Version</p>
            </div>
            <div className="p-3 bg-[var(--surface2)] rounded-lg text-center">
              <p className="text-xl font-bold font-playfair text-[var(--text)]">Next.js 15</p>
              <p className="text-xs text-[var(--text3)]">Framework</p>
            </div>
            <div className="p-3 bg-[var(--surface2)] rounded-lg text-center">
              <p className="text-xl font-bold font-playfair text-[var(--text)]">SQLite</p>
              <p className="text-xs text-[var(--text3)]">Database</p>
            </div>
            <div className="p-3 bg-[var(--surface2)] rounded-lg text-center">
              <p className="text-xl font-bold font-playfair text-[var(--text)]">Local</p>
              <p className="text-xs text-[var(--text3)]">Storage</p>
            </div>
          </div>
          
          <div className="mt-4 p-4 bg-[var(--surface2)] rounded-lg">
            <div className="flex items-start gap-3">
              <Shield className="w-5 h-5 text-[var(--green)] mt-0.5" />
              <div>
                <p className="text-sm font-medium text-[var(--text)]">Privacy-First Design</p>
                <p className="text-xs text-[var(--text2)] mt-1">
                  FinanceOS is designed with privacy in mind. All your financial data is stored locally on your device 
                  and never transmitted to external servers. AI queries are anonymized before processing.
                </p>
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Delete Confirmation Dialog */}
      <ConfirmDialog
        open={deleteTarget !== null && deleteStep === 1 && deleteTarget !== 'all'}
        title={`Delete ${deleteTarget?.replace('_', ' ')}`}
        description={deleteTarget ? getDeleteDescription(deleteTarget) : ''}
        confirmLabel="Delete"
        onConfirm={() => handleDelete(deleteTarget || '')}
        onCancel={closeDeleteDialog}
        danger
      />

      {/* Danger Zone Confirmation */}
      <ConfirmDialog
        open={deleteTarget === 'all' && deleteStep === 2}
        title="⚠️ FINAL WARNING"
        description="This will permanently delete ALL your financial data including accounts, transactions, investments, and FDs. This action CANNOT be undone. Are you absolutely sure?"
        confirmLabel="YES, DELETE EVERYTHING"
        onConfirm={() => handleDelete('all')}
        onCancel={closeDeleteDialog}
        danger
      />
    </div>
  )
}
