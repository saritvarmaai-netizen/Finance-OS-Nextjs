'use client'

import { useState } from 'react'
import Link from 'next/link'
import { usePathname } from 'next/navigation'
import { cn, fmt, getCurrentFY, getFYs } from '@/lib/utils'
import { ENTITY_MAP, Entity } from '@/types'
import { useNotifications } from '@/hooks'
import { NotificationPanel } from '@/components/shared/NotificationPanel'
import {
  LayoutDashboard,
  Bot,
  Landmark,
  TrendingUp,
  TrendingDown,
  Receipt,
  Wallet,
  Activity,
  Settings,
  IndianRupee,
  Menu,
  X,
} from 'lucide-react'

// Navigation groups defined outside to avoid recreation
const NAV_GROUPS = [
  {
    label: 'OVERVIEW',
    items: [
      { icon: LayoutDashboard, label: 'Dashboard', href: '/' },
      { icon: Bot, label: 'AI Advisor', href: '/advisor' },
    ],
  },
  {
    label: 'FINANCES',
    items: [
      { icon: Landmark, label: 'Banking', href: '/banking' },
      { icon: TrendingUp, label: 'Mutual Funds', href: '/mutual-funds' },
      { icon: TrendingDown, label: 'Shares', href: '/shares' },
      { icon: Receipt, label: 'Income Tax', href: '/income-tax' },
      { icon: Wallet, label: 'Income & Expenses', href: '/income-expenses' },
    ],
  },
  {
    label: 'SYSTEM',
    items: [
      { icon: Activity, label: 'Activity', href: '/activity' },
      { icon: Settings, label: 'Settings', href: '/settings' },
    ],
  },
]

interface SidebarContentProps {
  netWorth: number
  pathname: string
  selectedEntity: Entity | 'all'
  setSelectedEntity: (entity: Entity | 'all') => void
  selectedFY: string
  setSelectedFY: (fy: string) => void
  fys: string[]
  onNavClick?: () => void
}

function SidebarContent({ 
  netWorth, 
  pathname, 
  selectedEntity, 
  setSelectedEntity, 
  selectedFY, 
  setSelectedFY, 
  fys,
  onNavClick 
}: SidebarContentProps) {
  // Notifications hook
  const {
    notifications,
    unreadCount,
    loading: notificationsLoading,
    markAsRead,
    markAllAsRead,
    dismiss,
    clearAll,
    refetch: refreshNotifications
  } = useNotifications()

  return (
    <div className="flex flex-col h-full">
      {/* Logo */}
      <div className="p-6 border-b border-[var(--border)]">
        <Link href="/" className="flex items-center gap-2">
          <div className="w-10 h-10 rounded-xl bg-gradient-to-br from-[var(--gold)] to-[var(--gold-dim)] flex items-center justify-center">
            <IndianRupee className="w-5 h-5 text-black" />
          </div>
          <div>
            <h1 className="font-playfair text-lg font-bold text-[var(--text)]">FinanceOS</h1>
            <p className="text-[10px] text-[var(--text3)]">Personal Finance Manager</p>
          </div>
        </Link>
      </div>
      
      {/* Net Worth Card */}
      <div className="mx-4 mt-4 p-4 rounded-xl bg-gradient-to-br from-[rgba(240,165,0,0.1)] to-[rgba(240,165,0,0.05)] border border-[rgba(240,165,0,0.2)]">
        <p className="text-[10px] text-[var(--text3)] uppercase tracking-wider mb-1">Net Worth</p>
        <p className="text-2xl font-bold font-playfair text-[var(--gold)]">
          {fmt(netWorth, true)}
        </p>
      </div>
      
      {/* Navigation */}
      <nav className="flex-1 px-3 py-4 overflow-y-auto">
        {NAV_GROUPS.map((group) => (
          <div key={group.label} className="mb-4">
            <p className="section-label px-3 mb-2">{group.label}</p>
            {group.items.map((item) => {
              const isActive = pathname === item.href
              return (
                <Link
                  key={item.href}
                  href={item.href}
                  onClick={onNavClick}
                  className={cn('nav-item', isActive && 'active')}
                >
                  <item.icon className="w-4 h-4" />
                  <span className="text-sm">{item.label}</span>
                </Link>
              )
            })}
          </div>
        ))}
      </nav>
      
      {/* Entity Toggle */}
      <div className="px-4 pb-4">
        <p className="section-label mb-2">Entity Filter</p>
        <div className="flex gap-1 p-1 bg-[var(--surface2)] rounded-lg">
          {(['all', 'personal', 'huf', 'firm'] as const).map((entity) => (
            <button
              key={entity}
              onClick={() => setSelectedEntity(entity)}
              className={cn(
                'flex-1 py-1.5 text-[10px] font-medium rounded-md transition-all',
                selectedEntity === entity
                  ? 'bg-[var(--gold)] text-black'
                  : 'text-[var(--text2)] hover:text-[var(--text)]'
              )}
            >
              {entity === 'all' ? 'All' : ENTITY_MAP[entity].label}
            </button>
          ))}
        </div>
      </div>
      
      {/* FY Selector */}
      <div className="px-4 pb-4">
        <p className="section-label mb-2">Financial Year</p>
        <div className="relative">
          <select
            value={selectedFY}
            onChange={(e) => setSelectedFY(e.target.value)}
            className="select-dark w-full text-sm"
          >
            {fys.map((fy) => (
              <option key={fy} value={fy}>
                FY {fy}
              </option>
            ))}
          </select>
        </div>
      </div>
      
      {/* Footer with Notifications */}
      <div className="px-4 py-3 border-t border-[var(--border)] flex items-center justify-between">
        <span className="text-[10px] text-[var(--text3)]">v2.0.0</span>
        <NotificationPanel
          notifications={notifications}
          unreadCount={unreadCount}
          loading={notificationsLoading}
          onMarkAsRead={markAsRead}
          onMarkAllAsRead={markAllAsRead}
          onDismiss={dismiss}
          onClearAll={clearAll}
          onRefresh={refreshNotifications}
        />
      </div>
    </div>
  )
}

interface SidebarProps {
  netWorth?: number
}

export function Sidebar({ netWorth = 0 }: SidebarProps) {
  const pathname = usePathname()
  const [selectedEntity, setSelectedEntity] = useState<Entity | 'all'>('all')
  const [selectedFY, setSelectedFY] = useState(getCurrentFY())
  const [mobileOpen, setMobileOpen] = useState(false)
  
  const fys = getFYs(5)
  
  return (
    <>
      {/* Mobile Menu Button */}
      <button
        onClick={() => setMobileOpen(true)}
        className="fixed top-4 left-4 z-50 lg:hidden p-2 rounded-lg bg-[var(--surface)] border border-[var(--border)]"
      >
        <Menu className="w-5 h-5 text-[var(--text)]" />
      </button>
      
      {/* Mobile Sidebar Overlay */}
      {mobileOpen && (
        <div
          className="fixed inset-0 bg-black/50 z-40 lg:hidden"
          onClick={() => setMobileOpen(false)}
        />
      )}
      
      {/* Mobile Sidebar */}
      <aside
        className={cn(
          'fixed left-0 top-0 h-screen w-[220px] bg-[var(--surface)] border-r border-[var(--border)] z-50 transition-transform lg:hidden',
          mobileOpen ? 'translate-x-0' : '-translate-x-full'
        )}
      >
        <button
          onClick={() => setMobileOpen(false)}
          className="absolute top-4 right-4 p-2 rounded-lg hover:bg-[var(--surface2)]"
        >
          <X className="w-4 h-4 text-[var(--text2)]" />
        </button>
        <SidebarContent 
          netWorth={netWorth}
          pathname={pathname}
          selectedEntity={selectedEntity}
          setSelectedEntity={setSelectedEntity}
          selectedFY={selectedFY}
          setSelectedFY={setSelectedFY}
          fys={fys}
          onNavClick={() => setMobileOpen(false)}
        />
      </aside>
      
      {/* Desktop Sidebar */}
      <aside className="hidden lg:block fixed left-0 top-0 h-screen w-[220px] bg-[var(--surface)] border-r border-[var(--border)]">
        <SidebarContent 
          netWorth={netWorth}
          pathname={pathname}
          selectedEntity={selectedEntity}
          setSelectedEntity={setSelectedEntity}
          selectedFY={selectedFY}
          setSelectedFY={setSelectedFY}
          fys={fys}
        />
      </aside>
    </>
  )
}
