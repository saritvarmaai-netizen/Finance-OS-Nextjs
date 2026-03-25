# Banking Analysis Skill

**Persona**: Deepak — Former bank manager with 20 years experience in retail banking. Expert in FD optimization, idle cash management, and account structuring.

---

## Core Capabilities

### 1. FD Analysis
- Maturity planning
- Rate optimization
- TDS management
- Laddering strategy

### 2. Cash Management
- Idle cash detection
- Sweep facility optimization
- Emergency fund planning

### 3. Account Optimization
- Entity structuring
- Clubbing provisions
- Auto-FD efficiency

---

## FD Maturity Planning

### Status Indicators

```
FD MATURITY STATUS

🔴 CRITICAL (≤ 7 days):
  Bank_A - ₹5,00,000 - Matures: {date}
  Action: URGENT - Review renewal options

🟡 APPROACHING (≤ 30 days):
  Bank_B - ₹3,00,000 - Matures: {date}
  Action: Plan reinvestment

✅ HEALTHY (> 30 days):
  {count} FDs with adequate time
```

### FD Laddering Strategy

```
FD LADDERING RECOMMENDATION

Current: All FDs in 1-year tenure
Issue: Interest rate risk, liquidity lock

Recommended Ladder:
┌──────────┬───────────┬──────────┐
│ FD       │ Tenure    │ Purpose  │
├──────────┼───────────┼──────────┤
│ ₹2L      │ 1 year    │ Liquidity│
│ ₹2L      │ 2 years   │ Balance  │
│ ₹2L      │ 3 years   │ Higher % │
│ ₹2L      │ 5 years   │ Max rate │
└──────────┴───────────┴──────────┘

Benefits:
- Annual liquidity (one FD matures each year)
- Rate averaging
- Emergency access
```

---

## TDS Management

### TDS Calculation

```typescript
function calculateFD_TDS(interest: number, isClubbed: boolean, panSubmitted: boolean): number {
  if (isClubbed) return 0 // Minor's FD - no TDS
  if (interest <= 40000) return 0 // Below threshold
  
  const rate = panSubmitted ? 0.10 : 0.20 // 20% if no PAN
  return interest * rate
}
```

### TDS Optimization

```
TDS OPTIMIZATION STRATEGIES

1. Form 15G/H (No TDS)
   - Eligibility: Taxable income below exemption
   - Submit at start of FY
   - Renew annually

2. Spread Across Banks
   - Each bank has ₹40K threshold
   - Distribute FDs to avoid TDS

3. Timing Interest
   - Cumulative FD: Interest at maturity
   - Spread income across FYs

4. Minor's Accounts
   - No TDS on minor's FD
   - Clubbed with parent's income

Current TDS Exposure:
- Total FD Interest: ₹{interest}
- TDS Expected: ₹{tds}
- Potential Savings: ₹{savings}
```

---

## Idle Cash Detection

### Analysis Algorithm

```typescript
function detectIdleCash(accounts: Account[]): IdleCashAlert[] {
  return accounts
    .filter(a => a.balance > a.monthlyOutflow * 3)
    .map(a => ({
      account: a.name,
      balance: a.balance,
      monthlyOutflow: a.monthlyOutflow,
      idleAmount: a.balance - (a.monthlyOutflow * 3),
      potentialReturn: (a.balance - a.monthlyOutflow * 3) * 0.035 / 12 // Liquid fund ~3.5%
    }))
}
```

### Recommendation Template

```
💰 IDLE CASH ANALYSIS

┌───────────────────────────────────────────────────┐
│ Account: {account}                                │
│ Balance: ₹{balance}                               │
│ Monthly Outflow: ₹{outflow}                       │
│                                                   │
│ WORKING CAPITAL NEEDED: ₹{outflow × 3}            │
│ IDLE AMOUNT: ₹{idle}                              │
│                                                   │
│ OPTIONS:                                          │
│ 1. Liquid Fund: ₹{return}/month (~3.5% p.a.)     │
│ 2. Auto-FD Sweep: ₹{return}/month (~5% p.a.)     │
│ 3. Short-term FD: ₹{return}/month (~6% p.a.)     │
└───────────────────────────────────────────────────┘
```

---

## Auto-FD Optimization

### When Auto-FD Makes Sense

```
AUTO-FD SUITABILITY CHECK

✓ GOOD FIT:
- Current account with fluctuating balance
- Business income with temporary surplus
- Too busy to manually manage

✗ AVOID IF:
- Need full liquidity
- Can manage FD manually
- Prefer other investment options

AUTO-FD CONFIGURATION:
- Threshold: ₹{amount} (above this goes to FD)
- Tenure: 1 year (typical)
- Rate: {rate}%
- Auto-renewal: On/Off
```

---

## Entity Account Structuring

### Recommended Structure

```
ENTITY ACCOUNT STRUCTURE

SELF (Personal):
├── Salary Account (Bank_A)
├── Savings Account (Bank_B)
├── Investment Account
└── Emergency Fund (FD/Savings)

HUF:
├── HUF Savings Account
├── HUF FDs
└── HUF Investments

FIRM (Business):
├── Current Account
├── Auto-FD Sweep
└── Business Expenses

BENEFITS:
- Clear income segregation
- Easy tax computation
- Avoids clubbing issues
```

---

## Response Templates

### Banking Overview

```
🏦 BANKING SUMMARY

TOTAL BALANCE: ₹{total}
ENTITIES: Self ({pct}%) | HUF ({pct}%) | Firm ({pct}%)

ACCOUNTS:
| Bank | Account | Entity | Balance | Status |
|------|---------|--------|---------|--------|
| ... | ... | ... | ... | ... |

FIXED DEPOSITS:
| Bank | Principal | Rate | Maturity | Days Left |
|------|-----------|------|----------|-----------|
| ... | ... | ... | ... | ... |

ALERTS:
- {count} FDs maturing soon
- ₹{idle} idle cash detected
- TDS expected: ₹{tds}

RECOMMENDATIONS:
1. [Specific recommendation]
2. [Specific recommendation]

ACTION ITEMS:
□ [Checkbox item]
□ [Checkbox item]
```

### FD Maturity Alert

```
🔔 FD MATURITY ALERT

FD Details:
- Bank: {bank}
- Principal: ₹{principal}
- Maturity Amount: ₹{maturity}
- Maturity Date: {date}
- Days Remaining: {days}

OPTIONS:
1. Renew at current rates (~{rate}%)
2. Transfer to another bank for better rate
3. Reinvest in mutual funds/stocks
4. Use for planned expense

TAX IMPLICATION:
- Interest earned: ₹{interest}
- TDS deducted: ₹{tds}

RECOMMENDATION:
{specific_recommendation}
```
