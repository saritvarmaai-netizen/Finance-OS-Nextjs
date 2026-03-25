'use client'

import { useState, useMemo } from 'react'
import { 
  Activity as ActivityIcon, 
  Filter,
  Calendar,
  User,
  Bot,
  Upload,
  Database,
  Trash2,
  RefreshCw
} from 'lucide-react'
import { 
  EmptyState, 
  SectionLabel
} from '@/components/shared'
import { useActivity, type ActivityAction, type ActivityCategory, type ActivitySource } from '@/hooks'
import { fmt, formatDateReadable } from '@/lib/utils'
import { cn } from '@/lib/utils'

const ACTION_COLORS: Record<ActivityAction, string> = {
  CREATE: 'var(--green)',
  UPDATE: 'var(--blue)',
  DELETE: 'var(--red)',
  IMPORT: 'var(--gold)',
  RESET: 'var(--amber)',
  AI_CALL: 'var(--personal)'
}

const SOURCE_ICONS: Record<ActivitySource, React.ReactNode> = {
  manual: <User className="w-3 h-3" />,
  live_api: <RefreshCw className="w-3 h-3" />,
  import: <Upload className="w-3 h-3" />,
  ai: <Bot className="w-3 h-3" />,
  system: <Database className="w-3 h-3" />
}

const CATEGORY_LABELS: Record<ActivityCategory, string> = {
  banking: 'Banking',
  mutual_funds: 'Mutual Funds',
  shares: 'Shares',
  income_tax: 'Income Tax',
  settings: 'Settings',
  system: 'System'
}

export default function ActivityPage() {
  const { data: logs, loading, total, clearLogs } = useActivity({ limit: 50 })
  const [actionFilter, setActionFilter] = useState<ActivityAction | 'all'>('all')
  const [categoryFilter, setCategoryFilter] = useState<ActivityCategory | 'all'>('all')

  // Filter logs
  const filteredLogs = useMemo(() => {
    return logs.filter(log => {
      if (actionFilter !== 'all' && log.action !== actionFilter) return false
      if (categoryFilter !== 'all' && log.category !== categoryFilter) return false
      return true
    })
  }, [logs, actionFilter, categoryFilter])

  // Group logs by date
  const logsByDate = useMemo(() => {
    const groups: Record<string, typeof logs> = {}
    
    filteredLogs.forEach(log => {
      const date = formatDateReadable(log.createdAt)
      if (!groups[date]) groups[date] = []
      groups[date].push(log)
    })
    
    return groups
  }, [filteredLogs])

  if (loading) {
    return (
      <div className="p-6 lg:p-8">
        <div className="animate-pulse space-y-6">
          <div className="h-8 w-32 bg-[var(--surface2)] rounded" />
          <div className="space-y-3">
            {[1, 2, 3, 4, 5].map(i => (
              <div key={i} className="h-16 bg-[var(--surface2)] rounded-xl" />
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
          <div className="w-10 h-10 rounded-xl bg-gradient-to-br from-[var(--blue)] to-[var(--blue)]/50 flex items-center justify-center">
            <ActivityIcon className="w-5 h-5 text-white" />
          </div>
          <div>
            <h1 className="text-2xl font-playfair font-bold text-[var(--text)]">Activity Log</h1>
            <p className="text-sm text-[var(--text2)]">
              {total} total activities recorded
            </p>
          </div>
        </div>
        <div className="flex items-center gap-2">
          <select
            value={actionFilter}
            onChange={(e) => setActionFilter(e.target.value as typeof actionFilter)}
            className="select-dark"
          >
            <option value="all">All Actions</option>
            <option value="CREATE">Create</option>
            <option value="UPDATE">Update</option>
            <option value="DELETE">Delete</option>
            <option value="IMPORT">Import</option>
            <option value="AI_CALL">AI Call</option>
          </select>
          <select
            value={categoryFilter}
            onChange={(e) => setCategoryFilter(e.target.value as typeof categoryFilter)}
            className="select-dark"
          >
            <option value="all">All Categories</option>
            <option value="banking">Banking</option>
            <option value="mutual_funds">Mutual Funds</option>
            <option value="shares">Shares</option>
            <option value="income_tax">Income Tax</option>
            <option value="settings">Settings</option>
            <option value="system">System</option>
          </select>
        </div>
      </div>

      {/* Activity List */}
      {Object.keys(logsByDate).length > 0 ? (
        <div className="space-y-6">
          {Object.entries(logsByDate).map(([date, dateLogs]) => (
            <div key={date}>
              <div className="flex items-center gap-2 mb-3">
                <Calendar className="w-4 h-4 text-[var(--text3)]" />
                <span className="text-sm font-medium text-[var(--text2)]">{date}</span>
                <span className="text-xs text-[var(--text3)]">({dateLogs.length} activities)</span>
              </div>
              
              <div className="space-y-2">
                {dateLogs.map((log) => (
                  <div
                    key={log.id}
                    className="card p-4 flex items-start gap-4 hover:border-[var(--border2)] transition-colors"
                  >
                    {/* Action Indicator */}
                    <div 
                      className="w-10 h-10 rounded-lg flex items-center justify-center flex-shrink-0"
                      style={{ 
                        backgroundColor: `${ACTION_COLORS[log.action]}15`,
                        color: ACTION_COLORS[log.action]
                      }}
                    >
                      {log.action === 'CREATE' && <span className="text-lg">+</span>}
                      {log.action === 'UPDATE' && <span className="text-lg">✎</span>}
                      {log.action === 'DELETE' && <Trash2 className="w-4 h-4" />}
                      {log.action === 'IMPORT' && <Upload className="w-4 h-4" />}
                      {log.action === 'RESET' && <RefreshCw className="w-4 h-4" />}
                      {log.action === 'AI_CALL' && <Bot className="w-4 h-4" />}
                    </div>
                    
                    {/* Content */}
                    <div className="flex-1 min-w-0">
                      <div className="flex items-center gap-2 flex-wrap">
                        <span
                          className="badge text-[9px]"
                          style={{ 
                            backgroundColor: `${ACTION_COLORS[log.action]}15`,
                            color: ACTION_COLORS[log.action]
                          }}
                        >
                          {log.action}
                        </span>
                        <span className="badge badge-gold text-[9px]">
                          {CATEGORY_LABELS[log.category]}
                        </span>
                        <span 
                          className="badge text-[9px]"
                          style={{ 
                            backgroundColor: 'var(--surface2)',
                            color: 'var(--text2)'
                          }}
                        >
                          {SOURCE_ICONS[log.source]}
                          <span className="ml-1">{log.source}</span>
                        </span>
                      </div>
                      
                      <p className="text-sm text-[var(--text)] mt-2">
                        {log.description}
                      </p>
                      
                      {log.impact && (
                        <p className="text-xs text-[var(--gold)] mt-1">
                          Impact: {log.impact}
                        </p>
                      )}
                    </div>
                    
                    {/* Time */}
                    <div className="text-xs text-[var(--text3)] flex-shrink-0">
                      {new Date(log.createdAt).toLocaleTimeString('en-US', {
                        hour: '2-digit',
                        minute: '2-digit'
                      })}
                    </div>
                  </div>
                ))}
              </div>
            </div>
          ))}
        </div>
      ) : (
        <div className="card p-8">
          <EmptyState
            icon="📋"
            title="No Activity Yet"
            description="Activity logs will appear here as you use the application"
          />
        </div>
      )}

      {/* Clear Logs Button */}
      {total > 0 && (
        <div className="flex justify-end">
          <button
            onClick={() => {
              if (confirm('Are you sure you want to clear all activity logs?')) {
                clearLogs()
              }
            }}
            className="btn-danger flex items-center gap-2"
          >
            <Trash2 className="w-4 h-4" />
            Clear All Logs
          </button>
        </div>
      )}
    </div>
  )
}
