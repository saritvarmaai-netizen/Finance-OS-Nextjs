// FinanceOS Data Hooks
// All hooks use native fetch with state management

export { useAccounts } from './useAccounts'
export { useFDs } from './useFDs'
export { useTransactions } from './useTransactions'
export { useMFHoldings } from './useMFHoldings'
export { useShareHoldings } from './useShareHoldings'
export { useLTCGRecords } from './useLTCGRecords'
export { useActivity } from './useActivity'
export { useNetWorth } from './useNetWorth'
export { useNotifications } from './useNotifications'

// Re-export types for convenience
export type { 
  Account, 
  AccountWithStats, 
  AccountFormData,
  FixedDeposit,
  FDFormData,
  Transaction,
  TransactionFormData,
  TransactionCategory,
  MFHolding,
  MFFormData,
  ShareHolding,
  ShareFormData,
  LTCGRecord,
  ActivityLog,
  NetWorthData,
  Entity,
  ApiResponse 
} from '@/types'
