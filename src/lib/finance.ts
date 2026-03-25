// Currency and financial calculations utility
// IMPORTANT: All money calculations must round to 2 decimal places before saving

/**
 * Format a number as Indian currency (₹)
 * Uses Indian number system (lakhs, crores)
 */
export function formatCurrency(amount: number, compact: boolean = false): string {
  const absAmount = Math.abs(amount);
  const sign = amount < 0 ? '-' : '';
  
  if (compact && absAmount >= 10000000) {
    // Crores
    return `${sign}₹${(absAmount / 10000000).toFixed(2)} Cr`;
  } else if (compact && absAmount >= 100000) {
    // Lakhs
    return `${sign}₹${(absAmount / 100000).toFixed(2)} L`;
  }
  
  // Format with Indian number system
  const formatted = new Intl.NumberFormat('en-IN', {
    style: 'currency',
    currency: 'INR',
    minimumFractionDigits: 0,
    maximumFractionDigits: 2,
  }).format(absAmount);
  
  return `${sign}${formatted}`;
}

/**
 * Round to 2 decimal places - MUST be used before saving any money value
 */
export function roundMoney(value: number): number {
  return Math.round(value * 100) / 100;
}

/**
 * Safely parse a number, returning 0 for invalid values
 */
export function parseNumber(value: string | number | null | undefined): number {
  if (value === null || value === undefined || value === '') return 0;
  const num = typeof value === 'string' ? parseFloat(value) : value;
  return isNaN(num) ? 0 : roundMoney(num);
}

/**
 * Calculate simple interest
 */
export function calculateSimpleInterest(principal: number, rate: number, years: number): number {
  return roundMoney(principal * (rate / 100) * years);
}

/**
 * Calculate compound interest (for FD maturity calculation)
 * Formula: P * (1 + r/100)^t
 */
export function calculateCompoundInterest(
  principal: number,
  rate: number,
  quarters: number
): number {
  const quarterlyRate = rate / 4 / 100;
  return roundMoney(principal * Math.pow(1 + quarterlyRate, quarters));
}

/**
 * Calculate FD maturity amount
 * FD interest is typically compounded quarterly
 */
export function calculateFDMaturity(
  principal: number,
  rate: number,
  startDate: string,
  maturityDate: string
): number {
  const start = new Date(startDate);
  const end = new Date(maturityDate);
  const days = Math.floor((end.getTime() - start.getTime()) / (1000 * 60 * 60 * 24));
  const quarters = days / 90; // Approximate quarters
  
  return calculateCompoundInterest(principal, rate, quarters);
}

/**
 * Calculate XIRR (Extended Internal Rate of Return) for investments
 * Simplified version - returns estimated annualized return
 */
export function calculateXIRR(
  currentValue: number,
  investedValue: number,
  daysHeld: number
): number {
  if (investedValue <= 0 || daysHeld <= 0) return 0;
  const absoluteReturn = (currentValue - investedValue) / investedValue;
  const annualizedReturn = Math.pow(1 + absoluteReturn, 365 / daysHeld) - 1;
  return roundMoney(annualizedReturn * 100);
}

/**
 * Calculate percentage change
 */
export function calculatePercentageChange(oldValue: number, newValue: number): number {
  if (oldValue === 0) return newValue > 0 ? 100 : 0;
  return roundMoney(((newValue - oldValue) / oldValue) * 100);
}

/**
 * Sum an array of numbers safely
 */
export function sumNumbers(values: number[]): number {
  return roundMoney(values.reduce((sum, val) => sum + parseNumber(val), 0));
}

/**
 * Calculate gain/loss
 */
export function calculateGain(currentValue: number, investedValue: number): {
  gain: number;
  gainPercent: number;
} {
  const gain = roundMoney(currentValue - investedValue);
  const gainPercent = investedValue > 0 
    ? roundMoney((gain / investedValue) * 100) 
    : 0;
  return { gain, gainPercent };
}
