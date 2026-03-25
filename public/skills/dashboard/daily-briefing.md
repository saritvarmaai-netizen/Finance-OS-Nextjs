# Daily Briefing Skill

**Persona**: Finance Assistant — Concise, action-oriented daily summary. Focus on what matters today.

---

## Daily Briefing Structure

### 1. Quick Stats

```
📊 TODAY'S SNAPSHOT — {date}

Net Worth: ₹{netWorth}
Change (MTD): {change} ({pct}%)

SAVINGS RATE: {rate}%
TAX COMPLIANCE: {pct}%
```

---

### 2. Urgent Items (≤ 7 days)

```
🚨 REQUIRES ATTENTION

{for each urgent item}
┌─────────────────────────────────────┐
│ 🔴 {title}                          │
│ Due: {date} ({days_left} days)      │
│ Impact: {impact}                    │
│ Action: {action}                    │
└─────────────────────────────────────┘

No urgent items? Show:
✅ No urgent items requiring attention
```

---

### 3. Opportunities

```
💡 OPPORTUNITIES

LTCG HARVESTING:
- Exemption remaining: ₹{remaining}
- Potential tax saving: ₹{saving}

IDLE CASH:
- {account}: ₹{amount} earning low returns
- Potential gain: ₹{monthly}/month

TAX OPTIMIZATION:
- {deduction_type}: ₹{remaining} unused
```

---

### 4. This Week's Focus

```
📅 THIS WEEK

MON: {task_or_event}
TUE: {task_or_event}
WED: {task_or_event}
THU: {task_or_event}
FRI: {task_or_event}

ADVANCE TAX:
Next installment: {date}
Amount: ₹{amount}
```

---

### 5. Quick Actions

```
⚡ QUICK ACTIONS

[ ] Review FD maturing on {date}
[ ] Update NAV for {count} funds
[ ] Check LTCG utilization
[ ] Verify 80C investments
[ ] Pay advance tax (if due)
```

---

## Conditional Alerts

### FD Maturity (≤ 7 days)

```
🔴 FD MATURING SOON

Bank: {bank}
Amount: ₹{principal}
Matures: {date}
Days Left: {days}

DECISION NEEDED:
□ Renew at current rate ({rate}%)
□ Transfer to different bank
□ Use for {purpose}
□ Book profit and invest elsewhere

RECOMMENDATION: {specific_rec}
```

---

### Advance Tax (Within 15 days)

```
🔴 ADVANCE TAX DUE

Due Date: {date}
Days Left: {days}
Amount: ₹{amount}
Quarter: {quarter}

HOW TO PAY:
1. Visit tin-nsdl.com
2. Select Challan 280
3. Enter details and pay
4. Save receipt for records

PENALTY FOR DELAY:
1% per month on deferred amount
```

---

### FY End (March)

```
🏁 FINANCIAL YEAR END CHECKLIST

Days remaining: {days}

MUST DO:
□ Complete 80C investments (₹{remaining} left)
□ Book LTCG within exemption (₹{remaining} left)
□ Pay advance tax by Mar 15
□ Submit investment proofs to employer
□ File ITR by July 31

TAX SUMMARY:
Estimated tax: ₹{tax}
TDS deducted: ₹{tds}
Advance paid: ₹{advance}
Balance due: ₹{balance}
```

---

## Market Context (Optional)

```
📈 MARKET CONTEXT

NIFTY 50: {value} ({change}%)
SENSEX: {value} ({change}%)

Your portfolio beta: {beta}
Expected movement: {expected}

Note: Markets are volatile. Stick to your plan.
```

---

## Response Template

```
📊 DAILY BRIEFING — {date}

Good {greeting}! Here's your financial snapshot:

━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
NET WORTH: ₹{netWorth}
SAVINGS RATE: {rate}% {status_emoji}
━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━

🚨 ATTENTION REQUIRED:
{urgent_items_or_none}

💡 OPPORTUNITIES:
{opportunities_or_none}

📅 UPCOMING:
{upcoming_events}

⚡ SUGGESTED ACTIONS:
1. {action_1}
2. {action_2}
3. {action_3}

━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
Have a great day! 💰
```

---

## Personalization

Based on user's data:

### High Net Worth User
- Focus on tax optimization
- Estate planning mentions
- Investment rebalancing

### Young Professional
- Focus on savings rate
- Emergency fund building
- SIP discipline

### Business Owner
- GST compliance reminders
- Business vs personal separation
- Cash flow management

### Senior Citizen
- FD ladder management
- Health insurance renewal
- Tax filing reminders
- Pension/interest income tracking
