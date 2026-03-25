import { clsx, type ClassValue } from "clsx"
import { twMerge } from "tailwind-merge"

// ─── Class Names ─────────────────────────────────────

export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs))
}

// ─── Money Formatting ────────────────────────────────

/**
 * Format number as Indian currency
 * Always rounds to 2 decimal places for precision
 */
export function fmt(n: number, compact = false): string {
  // Round to 2 decimal places to avoid floating point issues
  const abs = Math.abs(Math.round(n * 100) / 100)
  
  if (compact) {
    if (abs >= 10000000) return `₹${(abs / 10000000).toFixed(2)}Cr`
    if (abs >= 100000)   return `₹${(abs / 100000).toFixed(2)}L`
    if (abs >= 1000)     return `₹${(abs / 1000).toFixed(1)}K`
  }
  
  return new Intl.NumberFormat('en-IN', {
    style: 'currency',
    currency: 'INR',
    maximumFractionDigits: 0,
  }).format(abs)
}

/**
 * Format number with full decimal precision (for detailed views)
 */
export function fmtPrecise(n: number): string {
  const abs = Math.abs(Math.round(n * 100) / 100)
  return new Intl.NumberFormat('en-IN', {
    style: 'currency',
    currency: 'INR',
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  }).format(abs)
}

/**
 * Format percentage
 */
export function fmtPct(n: number, decimals = 1): string {
  return `${n >= 0 ? '+' : ''}${n.toFixed(decimals)}%`
}

/**
 * Round to 2 decimal places (for storage)
 * IMPORTANT: Always use this before saving money to DB
 */
export function roundMoney(n: number): number {
  return Math.round(n * 100) / 100
}

// ─── Safe Math Operations ────────────────────────────

/**
 * Safe percentage - never returns NaN or Infinity
 */
export function safePct(numerator: number, denominator: number): number {
  if (!denominator || denominator === 0) return 0
  return (numerator / denominator) * 100
}

/**
 * Safe divide - never returns NaN or Infinity
 */
export function safeDiv(numerator: number, denominator: number): number {
  if (!denominator || denominator === 0) return 0
  return numerator / denominator
}

// ─── Date Utilities (DD-MM-YYYY Indian Format) ───────

const MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec']
const MONTHS_FULL = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December']

/**
 * Parse DD-MM-YYYY date string to Date object
 */
export function parseDate(dateStr: string): Date | null {
  if (!dateStr) return null
  
  const parts = dateStr.split('-')
  if (parts.length !== 3) return null
  
  const [day, month, year] = parts.map(Number)
  if (!day || !month || !year) return null
  
  return new Date(year, month - 1, day)
}

/**
 * Format Date to DD-MM-YYYY string (Indian format)
 */
export function formatDate(date: Date | string): string {
  const d = typeof date === 'string' ? parseDate(date) || new Date() : date
  const day = d.getDate().toString().padStart(2, '0')
  const month = (d.getMonth() + 1).toString().padStart(2, '0')
  const year = d.getFullYear()
  return `${day}-${month}-${year}`
}

/**
 * Format Date object to DD-MM-YYYY string (alias for convenience)
 */
export function formatDateDMY(date: Date): string {
  const day = date.getDate().toString().padStart(2, '0')
  const month = (date.getMonth() + 1).toString().padStart(2, '0')
  const year = date.getFullYear()
  return `${day}-${month}-${year}`
}

/**
 * Format date to readable format (e.g., "21 Mar 2025")
 */
export function formatDateReadable(dateStr: string): string {
  const d = parseDate(dateStr)
  if (!d) return dateStr
  
  const day = d.getDate()
  const month = MONTHS[d.getMonth()]
  const year = d.getFullYear()
  
  return `${day} ${month} ${year}`
}

/**
 * Get today's date in DD-MM-YYYY format
 */
export function today(): string {
  return formatDate(new Date())
}

/**
 * Get current financial year (e.g., "2025-26")
 */
export function getCurrentFY(): string {
  const now = new Date()
  const year = now.getFullYear()
  const month = now.getMonth() + 1
  
  // FY starts April 1st
  if (month >= 4) {
    return `${year}-${(year + 1).toString().slice(-2)}`
  }
  return `${year - 1}-${year.toString().slice(-2)}`
}

/**
 * Get all available financial years
 */
export function getFYs(count = 5): string[] {
  const currentFY = getCurrentFY()
  const [startYear] = currentFY.split('-').map(s => parseInt('20' + s))
  
  return Array.from({ length: count }, (_, i) => {
    const year = startYear - i
    return `${year}-${(year + 1).toString().slice(-2)}`
  })
}

/**
 * Days until a date
 */
export function daysUntil(dateStr: string): number {
  const d = parseDate(dateStr)
  if (!d) return 0
  
  const now = new Date()
  now.setHours(0, 0, 0, 0)
  d.setHours(0, 0, 0, 0)
  
  return Math.max(0, Math.round((d.getTime() - now.getTime()) / (1000 * 60 * 60 * 24)))
}

/**
 * Days left from a date string (alias for daysUntil)
 */
export function daysLeft(dateStr: string): number {
  return daysUntil(dateStr)
}

/**
 * Check if date is within N days
 */
export function isWithinDays(dateStr: string, days: number): boolean {
  return daysUntil(dateStr) <= days
}

/**
 * Get date N days from now
 */
export function dateFromNow(days: number): string {
  const d = new Date()
  d.setDate(d.getDate() + days)
  return formatDate(d)
}

// ─── Financial Year Helpers ──────────────────────────

/**
 * Get FY end date (31st March) for a given FY
 */
export function getFYEndDate(fy: string): string {
  const [startYear] = fy.split('-')
  return `31-03-20${startYear.slice(-2)}`
}

/**
 * Days until FY end
 */
export function daysUntilFYEnd(fy?: string): number {
  const targetFY = fy || getCurrentFY()
  return daysUntil(getFYEndDate(targetFY))
}

// ─── FD Calculations ─────────────────────────────────

/**
 * Calculate simple interest for FD
 */
export function calculateFDInterest(principal: number, rate: number, years: number): number {
  return principal * (rate / 100) * years
}

/**
 * Calculate maturity amount for FD (simple interest)
 */
export function calculateFDMaturity(principal: number, rate: number, startDate: string, maturityDate: string): number {
  const start = parseDate(startDate)
  const end = parseDate(maturityDate)
  if (!start || !end) return principal
  
  const days = Math.round((end.getTime() - start.getTime()) / (1000 * 60 * 60 * 24))
  const years = days / 365
  
  return roundMoney(principal * (1 + (rate / 100) * years))
}

/**
 * Calculate TDS for FD interest (10% if interest > 40,000)
 */
export function calculateTDS(interest: number, isClubbed: boolean = false): number {
  if (isClubbed) return 0 // Minor's FD - no TDS
  if (interest <= 40000) return 0
  return roundMoney(interest * 0.10)
}

// ─── Tax Calculations (New Regime FY 2025-26) ───────

const TAX_SLABS = [
  { min: 0, max: 300000, rate: 0 },
  { min: 300001, max: 700000, rate: 5 },
  { min: 700001, max: 1000000, rate: 10 },
  { min: 1000001, max: 1200000, rate: 15 },
  { min: 1200001, max: 1500000, rate: 20 },
  { min: 1500001, max: Infinity, rate: 30 },
]

/**
 * Calculate tax under new regime
 */
export function calculateNewRegimeTax(taxableIncome: number): number {
  if (taxableIncome <= 0) return 0
  
  let tax = 0
  let remaining = taxableIncome
  
  for (const slab of TAX_SLABS) {
    const taxableInSlab = Math.min(remaining, slab.max - slab.min + 1)
    if (taxableInSlab > 0 && slab.rate > 0) {
      tax += taxableInSlab * (slab.rate / 100)
    }
    remaining -= taxableInSlab
    if (remaining <= 0) break
  }
  
  // Add 4% cess
  return roundMoney(tax * 1.04)
}

/**
 * Calculate LTCG tax (12.5% above ₹1,25,000)
 */
export function calculateLTCGTax(gain: number): number {
  const exemption = 125000
  if (gain <= exemption) return 0
  return roundMoney((gain - exemption) * 0.125)
}

// ─── Greeting ────────────────────────────────────────

export function getGreeting(): string {
  const hour = new Date().getHours()
  if (hour < 12) return 'Good morning'
  if (hour < 17) return 'Good afternoon'
  return 'Good evening'
}

// ─── ID Generation ───────────────────────────────────

export function generateId(): string {
  return Math.random().toString(36).substring(2, 15)
}

// ─── Debounce ────────────────────────────────────────

export function debounce<T extends (...args: unknown[]) => unknown>(
  fn: T,
  delay: number
): (...args: Parameters<T>) => void {
  let timeoutId: NodeJS.Timeout
  return (...args: Parameters<T>) => {
    clearTimeout(timeoutId)
    timeoutId = setTimeout(() => fn(...args), delay)
  }
}

// ─── Deep Clone ──────────────────────────────────────

export function deepClone<T>(obj: T): T {
  return JSON.parse(JSON.stringify(obj))
}
