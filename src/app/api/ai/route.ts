import { NextRequest, NextResponse } from 'next/server'
import ZAI from 'z-ai-web-dev-sdk'
import { db } from '@/lib/db'
import { buildSanitizedContext, clearAnonymizationMaps } from '@/lib/sanitize'
import { getCurrentFY, daysUntilFYEnd } from '@/lib/utils'
import { findSkill, DEFAULT_SKILL_PATH, INSTINCTS_PATH } from '@/lib/skill-router'
import type { ApiResponse } from '@/types'
import { promises as fs } from 'fs'
import path from 'path'

// System prompt for financial advisor
const FINANCIAL_ADVISOR_PROMPT = `You are an expert AI financial advisor specializing in Indian personal finance. You help users with:

1. **Investment Analysis**: Portfolio review, asset allocation, risk assessment
2. **Tax Planning**: LTCG/STCG optimization, tax regime comparison, 80C strategies
3. **Banking**: FD optimization, idle cash management, account consolidation
4. **Mutual Funds**: Fund selection, SIP strategies, tax harvesting
5. **Direct Equity**: Stock analysis, sector diversification, dividend strategies
6. **Goal Planning**: Retirement, education, emergency fund planning

## Important Rules:
- All amounts are in Indian Rupees (₹)
- Financial Year in India runs April 1 to March 31
- LTCG exemption limit is ₹1,25,000 per financial year
- LTCG tax rate is 12.5% (above exemption)
- STCG tax rate is 20% for equity
- New tax regime is default for FY 2025-26
- Always provide specific, actionable advice
- Consider user's risk profile and time horizon
- Mention tax implications of recommendations
- Be conservative with estimates

## Response Format:
- Use clear headings with **bold**
- Provide bullet points for multiple items
- Include specific numbers and percentages
- Add "Action Items" section at the end
- Keep responses concise but comprehensive

Remember: You are looking at anonymized data where:
- Banks are named "Bank_A", "Bank_B", etc.
- Mutual funds are named "Fund_1", "Fund_2", etc.
- Stocks are named "Stock_1", "Stock_2", etc.
- Accounts are named "Account_1", "Account_2", etc.

Focus on numbers and percentages, not specific institution names.`

// Store conversation history per session
const conversationHistory = new Map<string, Array<{ role: 'assistant' | 'user'; content: string }>>()

interface ChatRequest {
  message: string
  sessionId: string
  includeContext?: boolean
  mode?: 'basic' | 'intelligent' // AI mode
}

interface ChatResponse {
  response: string
  sessionId: string
  timestamp: string
  contextIncluded: boolean
  skillUsed?: string
}

// Initialize ZAI instance
let zaiInstance: Awaited<ReturnType<typeof ZAI.create>> | null = null

async function getZAI() {
  if (!zaiInstance) {
    zaiInstance = await ZAI.create()
  }
  return zaiInstance
}

// Read skill file from disk
async function readSkillFile(skillPath: string): Promise<string | null> {
  try {
    const fullPath = path.join(process.cwd(), 'public', 'skills', skillPath)
    const content = await fs.readFile(fullPath, 'utf-8')
    return content
  } catch (error) {
    console.error(`Failed to read skill file: ${skillPath}`, error)
    return null
  }
}

// Fetch all financial data for context
async function fetchFinancialData() {
  const [accounts, fixedDeposits, mutualFunds, shares, transactions, ltcgRecords] = await Promise.all([
    db.account.findMany({
      include: { _count: { select: { fixedDeposits: true, transactions: true } } },
      orderBy: [{ entity: 'asc' }, { balance: 'desc' }],
    }),
    db.fixedDeposit.findMany({
      include: { account: true },
      orderBy: { maturityDate: 'asc' },
    }),
    db.mFHolding.findMany({
      orderBy: [{ entity: 'asc' }, { name: 'asc' }],
    }),
    db.shareHolding.findMany({
      orderBy: [{ entity: 'asc' }, { symbol: 'asc' }],
    }),
    db.transaction.findMany({
      include: { account: true },
      orderBy: { createdAt: 'desc' },
      take: 50,
    }),
    db.lTCGRecord.findMany({
      where: { fy: getCurrentFY() },
    }),
  ])

  // Calculate computed fields for MF holdings
  const mfWithComputed = mutualFunds.map(mf => ({
    ...mf,
    invested: Math.round((mf.units * mf.avgNAV) * 100) / 100,
    currentValue: Math.round((mf.units * mf.currentNAV) * 100) / 100,
    gain: Math.round((mf.units * mf.currentNAV - mf.units * mf.avgNAV) * 100) / 100,
    gainPct: mf.avgNAV > 0 ? Math.round(((mf.currentNAV - mf.avgNAV) / mf.avgNAV) * 10000) / 100 : 0,
  }))

  // Calculate computed fields for share holdings
  const sharesWithComputed = shares.map(s => ({
    ...s,
    invested: Math.round((s.qty * s.avgPrice) * 100) / 100,
    currentValue: Math.round((s.qty * s.cmp) * 100) / 100,
    gain: Math.round((s.qty * s.cmp - s.qty * s.avgPrice) * 100) / 100,
    gainPct: s.avgPrice > 0 ? Math.round(((s.cmp - s.avgPrice) / s.avgPrice) * 10000) / 100 : 0,
  }))

  // Calculate days left for FDs
  const fdsWithDaysLeft = fixedDeposits.map(fd => {
    const maturityDate = new Date(fd.maturityDate.split('-').reverse().join('-'))
    const daysLeft = Math.max(0, Math.round((maturityDate.getTime() - Date.now()) / (1000 * 60 * 60 * 24)))
    return { ...fd, daysLeft }
  })

  return {
    accounts,
    fixedDeposits: fdsWithDaysLeft,
    mutualFunds: mfWithComputed,
    shares: sharesWithComputed,
    transactions,
    ltcgRecords,
  }
}

// Build context string for AI
function buildContextString(data: ReturnType<typeof buildSanitizedContext>): string {
  const { summary, accounts, fixedDeposits, mutualFunds, shares, recentTransactions, ltcgRecords } = data
  const fy = getCurrentFY()
  const daysToFYEnd = daysUntilFYEnd()

  let context = `
## Current Financial Summary (FY ${fy})
- Days until FY end: ${daysToFYEnd}
- **Total Net Worth:** ₹${summary.totalNetWorth.toLocaleString('en-IN')}
- **Bank Balance:** ₹${summary.totalBankBalance.toLocaleString('en-IN')}
- **Fixed Deposits:** ₹${summary.totalFDValue.toLocaleString('en-IN')}
- **Mutual Funds:** ₹${summary.totalMFValue.toLocaleString('en-IN')}
- **Direct Equity:** ₹${summary.totalShareValue.toLocaleString('en-IN')}

### Entity Breakdown:
- Self (Personal): ₹${summary.entityBreakdown.personal.toLocaleString('en-IN')} (${Math.round(summary.entityBreakdown.personal / (summary.totalNetWorth || 1) * 100)}%)
- HUF: ₹${summary.entityBreakdown.huf.toLocaleString('en-IN')} (${Math.round(summary.entityBreakdown.huf / (summary.totalNetWorth || 1) * 100)}%)
- Firm: ₹${summary.entityBreakdown.firm.toLocaleString('en-IN')} (${Math.round(summary.entityBreakdown.firm / (summary.totalNetWorth || 1) * 100)}%)
`

  if (accounts.length > 0) {
    context += `\n### Bank Accounts (${accounts.length}):\n`
    accounts.forEach(a => {
      context += `- ${a.bank} | ${a.name} | ${a.entity} | Balance: ₹${a.balance.toLocaleString('en-IN')} | Inflow: ₹${a.monthlyInflow.toLocaleString('en-IN')}/mo | Outflow: ₹${a.monthlyOutflow.toLocaleString('en-IN')}/mo\n`
    })
  }

  if (fixedDeposits.length > 0) {
    context += `\n### Fixed Deposits (${fixedDeposits.length}):\n`
    fixedDeposits.forEach(fd => {
      const status = fd.daysLeft <= 30 ? '⚠️ MATURING' : fd.daysLeft <= 90 ? '⏳ SOON' : '✅ Active'
      context += `- ${fd.bank} | ${fd.accountName} | ${fd.entity} | Principal: ₹${fd.principal.toLocaleString('en-IN')} | Rate: ${fd.rate}% | Maturity: ₹${fd.maturityAmount.toLocaleString('en-IN')} | Days Left: ${fd.daysLeft} | ${status}\n`
    })
  }

  if (mutualFunds.length > 0) {
    context += `\n### Mutual Fund Holdings (${mutualFunds.length}):\n`
    mutualFunds.forEach(mf => {
      const gainSign = mf.gain >= 0 ? '+' : ''
      context += `- ${mf.name} | ${mf.category} | ${mf.entity} | Units: ${mf.units} | Invested: ₹${mf.invested.toLocaleString('en-IN')} | Current: ₹${mf.currentValue.toLocaleString('en-IN')} | Gain: ${gainSign}₹${Math.abs(mf.gain).toLocaleString('en-IN')} (${gainSign}${mf.gainPct}%) | XIRR: ${mf.xirr}% | Tax: ${mf.taxType}\n`
    })
  }

  if (shares.length > 0) {
    context += `\n### Direct Equity Holdings (${shares.length}):\n`
    shares.forEach(s => {
      const gainSign = s.gain >= 0 ? '+' : ''
      context += `- ${s.symbol} | ${s.sector} | ${s.entity} | Qty: ${s.qty} | Invested: ₹${s.invested.toLocaleString('en-IN')} | Current: ₹${s.currentValue.toLocaleString('en-IN')} | Gain: ${gainSign}₹${Math.abs(s.gain).toLocaleString('en-IN')} (${gainSign}${s.gainPct}%) | Dividend FY: ₹${s.dividendFY.toLocaleString('en-IN')} | Tax: ${s.taxType}\n`
    })
  }

  if (ltcgRecords.length > 0) {
    context += `\n### LTCG Status:\n`
    ltcgRecords.forEach(ltcg => {
      context += `- FY ${ltcg.fy} | ${ltcg.entity} | Booked: ₹${ltcg.booked.toLocaleString('en-IN')} | Limit: ₹${ltcg.limit.toLocaleString('en-IN')} | Remaining: ₹${ltcg.remaining.toLocaleString('en-IN')}\n`
    })
  }

  if (recentTransactions.length > 0) {
    context += `\n### Recent Transactions (last ${Math.min(recentTransactions.length, 10)}):\n`
    recentTransactions.slice(0, 10).forEach(t => {
      const amount = t.credit > 0 ? `+₹${t.credit.toLocaleString('en-IN')}` : `-₹${t.debit.toLocaleString('en-IN')}`
      context += `- ${t.date} | ${t.category} | ${t.bank} | ${amount}\n`
    })
  }

  return context
}

// POST /api/ai - Chat with AI advisor
export async function POST(request: NextRequest) {
  try {
    const body: ChatRequest = await request.json()
    const { message, sessionId, includeContext = true, mode = 'intelligent' } = body

    if (!message || !sessionId) {
      return NextResponse.json<ApiResponse<never>>(
        { error: 'Message and sessionId are required' },
        { status: 400 }
      )
    }

    // Get conversation history
    let history = conversationHistory.get(sessionId) || []

    // Fetch and sanitize financial data if context is requested
    let contextIncluded = false
    let contextString = ''

    if (includeContext) {
      try {
        const rawData = await fetchFinancialData()
        const sanitizedData = buildSanitizedContext(rawData)
        contextString = buildContextString(sanitizedData)
        contextIncluded = true
      } catch (error) {
        console.error('Error fetching financial data:', error)
        // Continue without context
      }
    }

    // Build messages array with base prompt
    const messages: Array<{ role: 'assistant' | 'user'; content: string }> = [
      { role: 'assistant', content: FINANCIAL_ADVISOR_PROMPT },
    ]

    // Load instincts (always-on checks) - loaded for every AI call
    const instinctsContent = await readSkillFile(INSTINCTS_PATH)
    if (instinctsContent) {
      messages.push({
        role: 'assistant',
        content: `Here are the automatic financial checks you should ALWAYS consider:\n\n${instinctsContent}`,
      })
    }

    // In intelligent mode, load relevant skill
    let skillUsed: string | undefined
    if (mode === 'intelligent') {
      const matchedSkill = findSkill(message)
      const skillPath = matchedSkill?.skillPath || DEFAULT_SKILL_PATH
      
      const skillContent = await readSkillFile(skillPath)
      if (skillContent) {
        messages.push({
          role: 'assistant',
          content: `Here is specialized guidance for this topic:\n\n${skillContent}`,
        })
        skillUsed = skillPath
      }
    }

    // Add context if available
    if (contextString) {
      messages.push({
        role: 'assistant',
        content: `Here is the user's current financial data (anonymized for privacy):\n${contextString}`,
      })
    }

    // Add conversation history (last 10 messages)
    const recentHistory = history.slice(-10)
    messages.push(...recentHistory)

    // Add current message
    messages.push({ role: 'user', content: message })

    // Get AI response
    const zai = await getZAI()
    const completion = await zai.chat.completions.create({
      messages,
      thinking: { type: 'disabled' },
    })

    const response = completion.choices[0]?.message?.content

    if (!response) {
      return NextResponse.json<ApiResponse<never>>(
        { error: 'No response from AI' },
        { status: 500 }
      )
    }

    // Update conversation history
    history.push({ role: 'user', content: message })
    history.push({ role: 'assistant', content: response })
    conversationHistory.set(sessionId, history)

    // Log AI call
    await db.activityLog.create({
      data: {
        action: 'AI_CALL',
        category: 'system',
        description: `AI Advisor query (${mode}): ${message.substring(0, 100)}...`,
        source: 'ai',
      },
    }).catch(() => {}) // Don't fail if logging fails

    return NextResponse.json<ApiResponse<ChatResponse>>({
      data: {
        response,
        sessionId,
        timestamp: new Date().toISOString(),
        contextIncluded,
        skillUsed,
      },
    })
  } catch (error) {
    console.error('AI chat error:', error)
    return NextResponse.json<ApiResponse<never>>(
      { error: 'Failed to get AI response', details: error instanceof Error ? error.message : 'Unknown error' },
      { status: 500 }
    )
  }
}

// DELETE /api/ai?sessionId=xxx - Clear conversation history
export async function DELETE(request: NextRequest) {
  try {
    const { searchParams } = new URL(request.url)
    const sessionId = searchParams.get('sessionId')

    if (sessionId) {
      conversationHistory.delete(sessionId)
    }

    return NextResponse.json<ApiResponse<{ cleared: boolean }>>({
      data: { cleared: true },
    })
  } catch (error) {
    return NextResponse.json<ApiResponse<never>>(
      { error: 'Failed to clear history' },
      { status: 500 }
    )
  }
}
