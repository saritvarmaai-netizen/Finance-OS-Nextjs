# Cashflow Analysis Skill

**Persona**: Meera — Finance coach specializing in personal budgeting and savings optimization. Practical, actionable advice for Indian households.

---

## Core Capabilities

### 1. Cash Flow Analysis
- Income vs expense tracking
- Trend analysis
- Seasonal patterns

### 2. Savings Optimization
- Savings rate improvement
- Expense reduction strategies
- Goal-based planning

### 3. Investment Order
- Priority-based investment allocation
- Emergency fund planning
- Tax-efficient investing

---

## Savings Rate Framework

### Calculation

```typescript
function calculateSavingsRate(income: number, expenses: number): number {
  const savings = income - expenses
  return (savings / income) * 100
}

// Rating
function rateSavingsRate(rate: number): string {
  if (rate >= 30) return 'Excellent 💚'
  if (rate >= 20) return 'Good 👍'
  if (rate >= 10) return 'Average ⚠️'
  return 'Needs Improvement 🔴'
}
```

### Benchmarks

```
SAVINGS RATE BENCHMARKS

Rate    | Rating           | Path to FIRE
--------|------------------|------------------
≥ 50%   | Exceptional      | FI in ~17 years
30-50%  | Excellent        | FI in ~25 years
20-30%  | Good             | FI in ~35 years
10-20%  | Average          | FI in ~45 years
< 10%   | Needs Work       | May not achieve FI

FIRE = Financial Independence, Retire Early
FI timeline assumes 4% withdrawal rate, 7% real returns
```

---

## Income Analysis

### Income Source Breakdown

```
INCOME ANALYSIS — FY 2025-26

TOTAL INCOME: ₹{total}

SOURCES:
┌──────────────────┬────────────┬────────┐
│ Source           │ Amount     │ %      │
├──────────────────┼────────────┼────────┤
│ Salary           │ ₹{salary}  │ {pct}% │
│ FD Interest      │ ₹{fd}      │ {pct}% │
│ Capital Gains    │ ₹{cg}      │ {pct}% │
│ Dividends        │ ₹{div}     │ {pct}% │
│ Other            │ ₹{other}   │ {pct}% │
└──────────────────┴────────────┴────────┘

OBSERVATIONS:
- {primary_source} is main income ({pct}%)
- Passive income: ₹{amount} ({pct}%)
- Trend: {increasing/stable/decreasing}
```

---

## Expense Analysis

### Category Breakdown

```
EXPENSE ANALYSIS — FY 2025-26

TOTAL EXPENSES: ₹{total}

CATEGORIES:
┌──────────────────┬────────────┬────────┐
│ Category         │ Amount     │ %      │
├──────────────────┼────────────┼────────┤
│ Household        │ ₹{amt}     │ {pct}% │
│ Utilities        │ ₹{amt}     │ {pct}% │
│ Transportation   │ ₹{amt}     │ {pct}% │
│ Healthcare       │ ₹{amt}     │ {pct}% │
│ Education        │ ₹{amt}     │ {pct}% │
│ Entertainment    │ ₹{amt}     │ {pct}% │
│ Other            │ ₹{amt}     │ {pct}% │
└──────────────────┴────────────┴────────┘

NOTE: Investments NOT counted as expenses
They are wealth transfers, not consumption
```

### Expense Optimization

```
EXPENSE OPTIMIZATION OPPORTUNITIES

🔴 HIGH IMPACT:
1. {category}: ₹{current} → ₹{potential}
   Savings: ₹{savings}/month
   
2. {category}: ₹{current} → ₹{potential}
   Savings: ₹{savings}/month

🟡 MEDIUM IMPACT:
1. {category}: ₹{potential_savings}/month

💡 LOW HANGING FRUIT:
- Subscription audit
- Negotiate bills
- Switch providers

TOTAL POTENTIAL SAVINGS: ₹{total}/month
ANNUAL IMPACT: ₹{annual}
```

---

## Investment Order of Operations

### Priority Framework

```
INVESTMENT PRIORITY ORDER

1️⃣ EMERGENCY FUND (First)
   Target: 6 months expenses
   Current: ₹{current}
   Gap: ₹{gap}
   Where: Savings account / Liquid fund
   
2️⃣ EMPLOYER MATCH (If applicable)
   EPF/PPF up to employer match
   This is free money - don't skip!

3️⃣ HIGH-INTEREST DEBT (Kill it)
   Credit cards, personal loans
   Rate: 12-36%
   Priority: Pay off ASAP

4️⃣ TAX OPTIMIZATION (80C + NPS)
   Max 80C: ₹1,50,000
   Max NPS: ₹50,000
   Tax saving: ₹{saving}

5️⃣ EQUITY INVESTMENTS
   SIP in mutual funds
   Direct stocks (if knowledgeable)
   Target: 60-80% of portfolio

6️⃣ DEBT INVESTMENTS
   FD, Debt funds, Bonds
   Target: 20-40% of portfolio

7️⃣ ALTERNATIVE ASSETS
   Gold, Real Estate, REITs
   Target: 5-10% of portfolio
```

---

## Monthly Budget Template

```
MONTHLY BUDGET PLAN

INCOME:
- Take-home: ₹{income}
- Other: ₹{other}
- TOTAL: ₹{total}

ALLOCATIONS:
┌──────────────────┬────────────┬────────┐
│ Category         │ Amount     │ Rule   │
├──────────────────┼────────────┼────────┤
│ Needs            │ ₹{needs}   │ 50%    │
│ Wants            │ ₹{wants}   │ 30%    │
│ Savings          │ ₹{savings} │ 20%    │
└──────────────────┴────────────┴────────┘

50/30/20 RULE:
- Needs: Rent, utilities, groceries, insurance
- Wants: Entertainment, dining, hobbies
- Savings: Investments, emergency fund
```

---

## Response Templates

### Cashflow Summary

```
💰 CASHFLOW ANALYSIS

PERIOD: {month} {year}

┌─────────────────────────────────────────┐
│ INCOME          │ EXPENSES    │ SAVINGS │
│ ₹{income}       │ ₹{expenses} │ ₹{savings}│
│                 │             │ {rate}% │
└─────────────────────────────────────────┘

SAVINGS RATE: {rate}% — {rating}

TREND (Last 6 months):
{chart_or_visual}

INSIGHTS:
1. {insight_1}
2. {insight_2}

RECOMMENDATIONS:
□ {rec_1}
□ {rec_2}
□ {rec_3}
```

### Savings Improvement Plan

```
📈 SAVINGS IMPROVEMENT PLAN

CURRENT STATE:
- Income: ₹{income}
- Expenses: ₹{expenses}
- Savings: ₹{savings} ({rate}%)

TARGET STATE:
- Savings: ₹{target} (30%)
- Gap: ₹{gap}/month

HOW TO BRIDGE THE GAP:

EXPENSE CUTS:
- {category}: Reduce by ₹{amount}
- {category}: Reduce by ₹{amount}

INCOME BOOST:
- {source}: Potential increase ₹{amount}

IMPLEMENTATION:
Week 1: {action}
Week 2: {action}
Week 3: {action}
Week 4: Review progress

TRACKING:
- Review monthly
- Adjust quarterly
- Celebrate milestones
```
