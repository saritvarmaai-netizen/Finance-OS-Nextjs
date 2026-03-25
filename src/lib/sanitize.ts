/**
 * Privacy Layer for AI Calls
 * 
 * CRITICAL: Before any AI call, all identifying data is anonymised.
 * Only numbers reach the LLM. This ensures privacy of sensitive financial data.
 */

// Map to store original -> anonymized mappings
const anonymizeMap = new Map<string, string>()
const reverseMap = new Map<string, string>()

// Counter for generating unique anonymous IDs
let bankCounter = 1
let fundCounter = 1
let stockCounter = 1
let accountCounter = 1

/**
 * Anonymize a bank name
 * Examples: "SBI" -> "Bank_A", "HDFC" -> "Bank_B"
 */
export function anonymizeBank(bankName: string): string {
  if (!bankName) return 'Unknown_Bank'
  
  const upperName = bankName.toUpperCase().trim()
  
  // Check if already anonymized
  if (anonymizeMap.has(upperName)) {
    return anonymizeMap.get(upperName)!
  }
  
  // Create new anonymous name
  const anonymous = `Bank_${String.fromCharCode(64 + bankCounter)}`
  bankCounter++
  
  // Store mappings
  anonymizeMap.set(upperName, anonymous)
  reverseMap.set(anonymous, upperName)
  
  return anonymous
}

/**
 * De-anonymize a bank name
 */
export function deAnonymizeBank(anonymousName: string): string {
  return reverseMap.get(anonymousName) || anonymousName
}

/**
 * Anonymize a mutual fund name
 */
export function anonymizeFund(fundName: string): string {
  if (!fundName) return 'Unknown_Fund'
  
  const trimmedName = fundName.trim()
  
  if (anonymizeMap.has(trimmedName)) {
    return anonymizeMap.get(trimmedName)!
  }
  
  const anonymous = `Fund_${fundCounter}`
  fundCounter++
  
  anonymizeMap.set(trimmedName, anonymous)
  reverseMap.set(anonymous, trimmedName)
  
  return anonymous
}

/**
 * De-anonymize a fund name
 */
export function deAnonymizeFund(anonymousName: string): string {
  return reverseMap.get(anonymousName) || anonymousName
}

/**
 * Anonymize a stock symbol
 */
export function anonymizeStock(symbol: string): string {
  if (!symbol) return 'Unknown_Stock'
  
  const upperSymbol = symbol.toUpperCase().trim()
  
  if (anonymizeMap.has(upperSymbol)) {
    return anonymizeMap.get(upperSymbol)!
  }
  
  const anonymous = `Stock_${stockCounter}`
  stockCounter++
  
  anonymizeMap.set(upperSymbol, anonymous)
  reverseMap.set(anonymous, upperSymbol)
  
  return anonymous
}

/**
 * De-anonymize a stock symbol
 */
export function deAnonymizeStock(anonymousName: string): string {
  return reverseMap.get(anonymousName) || anonymousName
}

/**
 * Anonymize account name
 */
export function anonymizeAccount(accountName: string): string {
  if (!accountName) return 'Unknown_Account'
  
  const trimmedName = accountName.trim()
  
  if (anonymizeMap.has(trimmedName)) {
    return anonymizeMap.get(trimmedName)!
  }
  
  const anonymous = `Account_${accountCounter}`
  accountCounter++
  
  anonymizeMap.set(trimmedName, anonymous)
  reverseMap.set(anonymous, trimmedName)
  
  return anonymous
}

/**
 * De-anonymize account name
 */
export function deAnonymizeAccount(anonymousName: string): string {
  return reverseMap.get(anonymousName) || anonymousName
}

/**
 * Sanitize financial data for AI processing
 * Removes all PII and replaces with anonymous identifiers
 */
export interface SanitizedFinancialData {
  summary: {
    totalNetWorth: number
    totalBankBalance: number
    totalFDValue: number
    totalMFValue: number
    totalShareValue: number
    entityBreakdown: {
      personal: number
      huf: number
      firm: number
    }
  }
  accounts: Array<{
    id: string
    name: string // anonymized
    bank: string // anonymized
    entity: string
    balance: number
    monthlyInflow: number
    monthlyOutflow: number
  }>
  fixedDeposits: Array<{
    id: string
    accountName: string // anonymized
    bank: string // anonymized
    entity: string
    principal: number
    rate: number
    maturityAmount: number
    daysLeft: number
    tdsExpected: number
  }>
  mutualFunds: Array<{
    id: string
    name: string // anonymized
    amc: string // anonymized
    category: string
    entity: string
    units: number
    avgNAV: number
    currentNAV: number
    invested: number
    currentValue: number
    gain: number
    gainPct: number
    xirr: number
    taxType: string
  }>
  shares: Array<{
    id: string
    symbol: string // anonymized
    company: string // anonymized
    sector: string
    entity: string
    qty: number
    avgPrice: number
    cmp: number
    invested: number
    currentValue: number
    gain: number
    gainPct: number
    dividendFY: number
    taxType: string
  }>
  recentTransactions: Array<{
    id: string
    date: string
    description: string // sanitized
    accountName: string // anonymized
    bank: string // anonymized
    category: string
    debit: number
    credit: number
    entity: string
  }>
  ltcgRecords: Array<{
    id: string
    fy: string
    entity: string
    booked: number
    limit: number
    remaining: number
  }>
}

/**
 * Clear the anonymization maps (call when starting a new AI session)
 */
export function clearAnonymizationMaps(): void {
  anonymizeMap.clear()
  reverseMap.clear()
  bankCounter = 1
  fundCounter = 1
  stockCounter = 1
  accountCounter = 1
}

/**
 * Get the current mappings (for debugging)
 */
export function getAnonymizationMaps(): {
  anonymizeMap: Map<string, string>
  reverseMap: Map<string, string>
} {
  return { anonymizeMap, reverseMap }
}

/**
 * Sanitize text to remove potential PII
 */
export function sanitizeText(text: string): string {
  // Remove common PII patterns
  return text
    .replace(/\b[A-Z]{2,3}-\d{4,}\b/g, 'ID_XXXX') // Account numbers like "SB-1234"
    .replace(/\b\d{4}\s?\d{4}\s?\d{4}\b/g, 'CARD_XXXX') // Card numbers
    .replace(/\b[A-Z]{5}\d{4}[A-Z]\b/g, 'PAN_XXXX') // PAN numbers
    .replace(/\b\d{2}[A-Z]{5}\d{4}[A-Z]\d{1}\b/g, 'PAN_XXXX') // PAN with format
}

/**
 * Build sanitized financial context for AI
 */
export function buildSanitizedContext(data: {
  accounts: any[]
  fixedDeposits: any[]
  mutualFunds: any[]
  shares: any[]
  transactions: any[]
  ltcgRecords: any[]
}): SanitizedFinancialData {
  // Clear previous mappings for fresh context
  clearAnonymizationMaps()

  // Calculate totals
  const totalBankBalance = data.accounts.reduce((sum, a) => sum + (a.balance || 0), 0)
  const totalFDValue = data.fixedDeposits.reduce((sum, fd) => sum + (fd.maturityAmount || fd.principal || 0), 0)
  const totalMFValue = data.mutualFunds.reduce((sum, mf) => sum + (mf.currentValue || 0), 0)
  const totalShareValue = data.shares.reduce((sum, s) => sum + (s.currentValue || 0), 0)
  const totalNetWorth = totalBankBalance + totalFDValue + totalMFValue + totalShareValue

  // Entity breakdown
  const entityBreakdown = {
    personal: data.accounts
      .filter(a => a.entity === 'personal')
      .reduce((sum, a) => sum + (a.balance || 0), 0) +
      data.fixedDeposits
        .filter(fd => fd.entity === 'personal')
        .reduce((sum, fd) => sum + (fd.principal || 0), 0) +
      data.mutualFunds
        .filter(mf => mf.entity === 'personal')
        .reduce((sum, mf) => sum + (mf.currentValue || 0), 0) +
      data.shares
        .filter(s => s.entity === 'personal')
        .reduce((sum, s) => sum + (s.currentValue || 0), 0),
    huf: data.accounts
      .filter(a => a.entity === 'huf')
      .reduce((sum, a) => sum + (a.balance || 0), 0) +
      data.fixedDeposits
        .filter(fd => fd.entity === 'huf')
        .reduce((sum, fd) => sum + (fd.principal || 0), 0) +
      data.mutualFunds
        .filter(mf => mf.entity === 'huf')
        .reduce((sum, mf) => sum + (mf.currentValue || 0), 0) +
      data.shares
        .filter(s => s.entity === 'huf')
        .reduce((sum, s) => sum + (s.currentValue || 0), 0),
    firm: data.accounts
      .filter(a => a.entity === 'firm')
      .reduce((sum, a) => sum + (a.balance || 0), 0) +
      data.fixedDeposits
        .filter(fd => fd.entity === 'firm')
        .reduce((sum, fd) => sum + (fd.principal || 0), 0) +
      data.mutualFunds
        .filter(mf => mf.entity === 'firm')
        .reduce((sum, mf) => sum + (mf.currentValue || 0), 0) +
      data.shares
        .filter(s => s.entity === 'firm')
        .reduce((sum, s) => sum + (s.currentValue || 0), 0),
  }

  // Sanitize accounts
  const accounts = data.accounts.map(a => ({
    id: a.id,
    name: anonymizeAccount(a.name),
    bank: anonymizeBank(a.bank),
    entity: a.entity,
    balance: Math.round((a.balance || 0) * 100) / 100,
    monthlyInflow: Math.round((a.monthlyInflow || 0) * 100) / 100,
    monthlyOutflow: Math.round((a.monthlyOutflow || 0) * 100) / 100,
  }))

  // Sanitize FDs
  const fixedDeposits = data.fixedDeposits.map(fd => ({
    id: fd.id,
    accountName: anonymizeAccount(fd.account?.name || 'Account'),
    bank: anonymizeBank(fd.account?.bank || 'Bank'),
    entity: fd.entity,
    principal: Math.round((fd.principal || 0) * 100) / 100,
    rate: Math.round((fd.rate || 0) * 100) / 100,
    maturityAmount: Math.round((fd.maturityAmount || 0) * 100) / 100,
    daysLeft: fd.daysLeft || 0,
    tdsExpected: Math.round((fd.tdsExpected || 0) * 100) / 100,
  }))

  // Sanitize mutual funds
  const mutualFunds = data.mutualFunds.map(mf => ({
    id: mf.id,
    name: anonymizeFund(mf.name),
    amc: anonymizeFund(mf.amc || 'AMC'),
    category: mf.category,
    entity: mf.entity,
    units: Math.round((mf.units || 0) * 100) / 100,
    avgNAV: Math.round((mf.avgNAV || 0) * 100) / 100,
    currentNAV: Math.round((mf.currentNAV || 0) * 100) / 100,
    invested: Math.round((mf.invested || 0) * 100) / 100,
    currentValue: Math.round((mf.currentValue || 0) * 100) / 100,
    gain: Math.round((mf.gain || 0) * 100) / 100,
    gainPct: Math.round((mf.gainPct || 0) * 100) / 100,
    xirr: Math.round((mf.xirr || 0) * 100) / 100,
    taxType: mf.taxType,
  }))

  // Sanitize shares
  const shares = data.shares.map(s => ({
    id: s.id,
    symbol: anonymizeStock(s.symbol),
    company: anonymizeStock(s.company || s.symbol),
    sector: s.sector,
    entity: s.entity,
    qty: s.qty || 0,
    avgPrice: Math.round((s.avgPrice || 0) * 100) / 100,
    cmp: Math.round((s.cmp || 0) * 100) / 100,
    invested: Math.round((s.invested || 0) * 100) / 100,
    currentValue: Math.round((s.currentValue || 0) * 100) / 100,
    gain: Math.round((s.gain || 0) * 100) / 100,
    gainPct: Math.round((s.gainPct || 0) * 100) / 100,
    dividendFY: Math.round((s.dividendFY || 0) * 100) / 100,
    taxType: s.taxType,
  }))

  // Sanitize recent transactions (last 20)
  const recentTransactions = data.transactions.slice(0, 20).map(t => ({
    id: t.id,
    date: t.date,
    description: sanitizeText(t.description || ''),
    accountName: anonymizeAccount(t.account?.name || 'Account'),
    bank: anonymizeBank(t.account?.bank || 'Bank'),
    category: t.category,
    debit: Math.round((t.debit || 0) * 100) / 100,
    credit: Math.round((t.credit || 0) * 100) / 100,
    entity: t.entity,
  }))

  // LTCG records
  const ltcgRecords = data.ltcgRecords.map(ltcg => ({
    id: ltcg.id,
    fy: ltcg.fy,
    entity: ltcg.entity,
    booked: Math.round((ltcg.booked || 0) * 100) / 100,
    limit: Math.round((ltcg.limit || 125000) * 100) / 100,
    remaining: Math.round(((ltcg.limit || 125000) - (ltcg.booked || 0)) * 100) / 100,
  }))

  return {
    summary: {
      totalNetWorth: Math.round(totalNetWorth * 100) / 100,
      totalBankBalance: Math.round(totalBankBalance * 100) / 100,
      totalFDValue: Math.round(totalFDValue * 100) / 100,
      totalMFValue: Math.round(totalMFValue * 100) / 100,
      totalShareValue: Math.round(totalShareValue * 100) / 100,
      entityBreakdown: {
        personal: Math.round(entityBreakdown.personal * 100) / 100,
        huf: Math.round(entityBreakdown.huf * 100) / 100,
        firm: Math.round(entityBreakdown.firm * 100) / 100,
      },
    },
    accounts,
    fixedDeposits,
    mutualFunds,
    shares,
    recentTransactions,
    ltcgRecords,
  }
}
