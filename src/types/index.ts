// FinanceOS TypeScript Types
// All interfaces for the personal finance management system

// ─── Entity Types ─────────────────────────────────────

export type Entity = 'personal' | 'huf' | 'firm'

export const ENTITY_MAP: Record<Entity, { label: string; color: string; bg: string }> = {
  personal: { label: 'Self', color: 'var(--personal)', bg: 'rgba(129,140,248,0.15)' },
  huf: { label: 'HUF', color: 'var(--huf)', bg: 'rgba(52,211,153,0.15)' },
  firm: { label: 'Firm', color: 'var(--firm)', bg: 'rgba(251,146,60,0.15)' },
}

// ─── Account Types ────────────────────────────────────

export interface Account {
  id: string
  bank: string
  name: string
  entity: Entity
  balance: number
  monthlyInflow: number
  monthlyOutflow: number
  isClubbed: boolean
  isAutoFD: boolean
  createdAt: Date
  updatedAt: Date
  transactions?: Transaction[]
  fixedDeposits?: FixedDeposit[]
}

export interface AccountWithStats extends Account {
  fdCount: number
  _count?: {
    fixedDeposits: number
    transactions: number
  }
}

// ─── Fixed Deposit Types ──────────────────────────────

export type FDStatus = 'active' | 'maturing' | 'matured'

export interface FixedDeposit {
  id: string
  accountId: string
  account?: Pick<Account, 'bank' | 'name'>
  entity: Entity
  principal: number
  rate: number
  startDate: string // DD-MM-YYYY
  maturityDate: string // DD-MM-YYYY
  maturityAmount: number
  tdsExpected: number
  isAutoFD: boolean
  isClubbed: boolean
  status: FDStatus
  createdAt: Date
  updatedAt: Date
  // Computed on read
  daysLeft?: number
  interestAccrued?: number
}

// ─── Transaction Types ────────────────────────────────

export type TransactionCategory =
  | 'Salary'
  | 'Investment'
  | 'Dividend'
  | 'FD Interest'
  | 'Utilities'
  | 'FD Creation'
  | 'Transfer'
  | 'Other'

export interface Transaction {
  id: string
  accountId: string
  account?: Pick<Account, 'bank' | 'name'>
  date: string // DD-MM-YYYY (Indian format)
  description: string
  category: TransactionCategory
  debit: number
  credit: number
  entity: Entity
  aiConfidence: number // 0-100
  isTransfer: boolean
  notes?: string
  createdAt: Date
  updatedAt: Date
}

// ─── Mutual Fund Types ────────────────────────────────

export type MFCategory = 'Flexi Cap' | 'Large Cap' | 'Mid Cap' | 'Small Cap' | 'ELSS' | 'Index' | 'Debt' | 'Hybrid' | 'Liquid'
export type TaxType = 'LTCG' | 'STCG'

export interface MFHolding {
  id: string
  name: string
  amc: string
  category: MFCategory
  entity: Entity
  units: number
  avgNAV: number
  currentNAV: number
  schemeCode?: string
  xirr: number
  taxType: TaxType
  lastNavUpdate?: Date
  createdAt: Date
  updatedAt: Date
  // Computed on read
  invested?: number
  currentValue?: number
  gain?: number
  gainPct?: number
}

// ─── Share Types ──────────────────────────────────────

export type Sector = 'IT' | 'Banking' | 'Energy' | 'FMCG' | 'Pharma' | 'Auto' | 'Metals' | 'Infrastructure' | 'Real Estate' | 'Media' | 'Other'

export interface ShareHolding {
  id: string
  symbol: string
  company: string
  exchange: 'NSE' | 'BSE'
  sector: Sector
  entity: Entity
  qty: number
  avgPrice: number
  cmp: number
  dividendFY: number
  taxType: TaxType
  createdAt: Date
  updatedAt: Date
  // Computed on read
  invested?: number
  currentValue?: number
  gain?: number
  gainPct?: number
}

// ─── LTCG Record ──────────────────────────────────────

export interface LTCGRecord {
  id: string
  fy: string
  entity: Entity
  booked: number
  limit: number
  createdAt: Date
  updatedAt: Date
}

// ─── Activity Log ─────────────────────────────────────

export type ActivityAction = 'CREATE' | 'UPDATE' | 'DELETE' | 'IMPORT' | 'RESET' | 'AI_CALL'
export type ActivityCategory = 'banking' | 'mutual_funds' | 'shares' | 'income_tax' | 'settings' | 'system'
export type ActivitySource = 'manual' | 'live_api' | 'import' | 'ai' | 'system'

export interface ActivityLog {
  id: string
  action: ActivityAction
  category: ActivityCategory
  description: string
  before?: string
  after?: string
  impact?: string
  source: ActivitySource
  createdAt: Date
}

// ─── App Setting ──────────────────────────────────────

export interface AppSetting {
  key: string
  value: string
  updatedAt: Date
}

// ─── API Response Types ───────────────────────────────

export interface ApiResponse<T> {
  data?: T
  error?: string
  details?: string
  message?: string
}

// ─── Net Worth Breakdown ──────────────────────────────

export interface NetWorthData {
  netWorth: number
  totalBankBalance: number
  totalFDs: number
  totalMFValue: number
  totalShareValue: number
  entityBreakdown: {
    personal: number
    huf: number
    firm: number
  }
  assetAllocation: AssetAllocationItem[]
  // For Health Score calculation
  savingsRate: number
  taxCompliance: number
  diversificationScore: number
  fdMaturityHandled: boolean
}

export interface AssetAllocationItem {
  name: string
  value: number // percentage
  amount: number
  color: string
}

// ─── Dashboard Stats ──────────────────────────────────

export interface DashboardStats {
  healthScore: number
  netWorth: number
  totalInvestments: number
  taxLiability: number
  tdsDeducted: number
  advancePaid: number
  balanceDue: number
  ltcgBooked: number
  ltcgLimit: number
  ltcgRemaining: number
}

// ─── Action Queue Item ────────────────────────────────

export type ActionPriority = 'HIGH' | 'MEDIUM' | 'LOW' | 'OPPORTUNITY'

export interface ActionQueueItem {
  id: string
  icon: string
  priority: ActionPriority
  title: string
  description: string
  impact: string
  deadline: string
}

// ─── Form Types ───────────────────────────────────────

export interface AccountFormData {
  bank: string
  name: string
  entity: Entity
  balance: number
  monthlyInflow?: number
  monthlyOutflow?: number
  isClubbed?: boolean
  isAutoFD?: boolean
}

export interface FDFormData {
  accountId: string
  entity: Entity
  principal: number
  rate: number
  startDate: string
  maturityDate: string
}

export interface TransactionFormData {
  accountId: string
  date: string
  description: string
  category: TransactionCategory
  debit: number
  credit: number
  entity: Entity
  notes?: string
}

export interface MFFormData {
  name: string
  amc: string
  category: MFCategory
  entity: Entity
  units: number
  avgNAV: number
  schemeCode?: string
  taxType?: TaxType
}

export interface ShareFormData {
  symbol: string
  company: string
  exchange?: 'NSE' | 'BSE'
  sector: Sector
  entity: Entity
  qty: number
  avgPrice: number
  cmp: number
  dividendFY?: number
  taxType?: TaxType
}

// ─── Tax Slabs (New Regime FY 2025-26) ────────────────

export interface TaxSlab {
  min: number
  max: number
  rate: number
}

export const NEW_REGIME_SLABS: TaxSlab[] = [
  { min: 0, max: 300000, rate: 0 },
  { min: 300001, max: 700000, rate: 5 },
  { min: 700001, max: 1000000, rate: 10 },
  { min: 1000001, max: 1200000, rate: 15 },
  { min: 1200001, max: 1500000, rate: 20 },
  { min: 1500001, max: Infinity, rate: 30 },
]

// ─── AI Settings ──────────────────────────────────────

export type AIProvider = 'gemini' | 'openrouter' | 'nvidia' | 'claude'
export type AIMode = 'basic' | 'intelligent'

export interface AISettings {
  provider: AIProvider
  mode: AIMode
  apiKey: string
}

// ─── Export/Import Types ──────────────────────────────

export interface ExportData {
  exportedAt: string
  version: string
  accounts: Account[]
  fixedDeposits: FixedDeposit[]
  transactions: Transaction[]
  mfHoldings: MFHolding[]
  shareHoldings: ShareHolding[]
  ltcgRecords: LTCGRecord[]
}

// ─── Notification Types ────────────────────────────────

export type NotificationType = 'fd_maturity' | 'advance_tax' | 'ltcg_threshold' | 'idle_cash' | 'nav_stale' | 'system'
export type NotificationPriority = 'high' | 'medium' | 'low'

export interface Notification {
  id: string
  type: NotificationType
  priority: NotificationPriority
  title: string
  message: string
  details?: string // JSON string
  linkTo?: string
  entityId?: string
  isRead: boolean
  isDismissed: boolean
  dueDate?: string
  createdAt: Date
  readAt?: Date
}

export interface NotificationWithMeta extends Notification {
  // Computed metadata for display
  icon?: string
  color?: string
  timeAgo?: string
}
