/**
 * Skill Router
 * 
 * Matches user message keywords to appropriate skill files.
 * Used to provide domain-specific expertise to AI responses.
 */

export interface SkillRoute {
  keywords: string[]
  skillPath: string
  priority: number // Higher = more specific match
  description: string
}

// Skill routing configuration
const SKILL_ROUTES: SkillRoute[] = [
  // Mutual Funds
  {
    keywords: ['ltcg', 'harvest', 'tax harvest', 'capital gain', 'long term'],
    skillPath: 'mutual-funds/recommendations.md',
    priority: 10,
    description: 'LTCG harvesting and tax optimization for mutual funds',
  },
  {
    keywords: ['mutual fund', 'mf', 'nav', 'sip', 'xirr', 'overlap', 'amc', 'fund'],
    skillPath: 'mutual-funds/recommendations.md',
    priority: 5,
    description: 'Mutual fund analysis and recommendations',
  },
  {
    keywords: ['elss', 'tax saving fund', 'equity linked'],
    skillPath: 'mutual-funds/recommendations.md',
    priority: 8,
    description: 'ELSS and tax-saving mutual funds',
  },

  // Shares / Direct Equity
  {
    keywords: ['stock', 'share', 'equity', 'nse', 'bse', 'demat'],
    skillPath: 'shares/recommendations.md',
    priority: 5,
    description: 'Direct equity analysis and recommendations',
  },
  {
    keywords: ['stcg', 'short term capital', 'dividend', 'yield'],
    skillPath: 'shares/recommendations.md',
    priority: 7,
    description: 'Short-term gains and dividend analysis',
  },
  {
    keywords: ['sector', 'concentration', 'portfolio overlap'],
    skillPath: 'shares/recommendations.md',
    priority: 6,
    description: 'Sector analysis and concentration risk',
  },

  // Income Tax
  {
    keywords: ['advance tax', 'advance', 'installment', 'quarterly tax'],
    skillPath: 'income-tax/optimisation.md',
    priority: 10,
    description: 'Advance tax planning and scheduling',
  },
  {
    keywords: ['regime', 'old regime', 'new regime', 'tax slab', 'comparison'],
    skillPath: 'income-tax/optimisation.md',
    priority: 9,
    description: 'Tax regime comparison and optimization',
  },
  {
    keywords: ['80c', '80d', 'deduction', 'nps', 'ppf', 'exemption'],
    skillPath: 'income-tax/optimisation.md',
    priority: 8,
    description: 'Tax deductions and exemptions',
  },
  {
    keywords: ['itr', 'tax return', 'filing', 'refund'],
    skillPath: 'income-tax/optimisation.md',
    priority: 7,
    description: 'Income tax return filing guidance',
  },
  {
    keywords: ['huf', 'hindu undivided', 'family tax'],
    skillPath: 'income-tax/optimisation.md',
    priority: 8,
    description: 'HUF taxation and planning',
  },

  // Banking
  {
    keywords: ['fd', 'fixed deposit', 'maturity', 'renewal', 'tds'],
    skillPath: 'banking/analysis.md',
    priority: 8,
    description: 'Fixed deposit analysis and optimization',
  },
  {
    keywords: ['bank', 'account', 'balance', 'savings', 'current'],
    skillPath: 'banking/analysis.md',
    priority: 5,
    description: 'Banking analysis and account management',
  },
  {
    keywords: ['idle cash', 'sweep', 'auto fd', 'idle money'],
    skillPath: 'banking/analysis.md',
    priority: 9,
    description: 'Idle cash detection and optimization',
  },
  {
    keywords: ['interest rate', 'rate', 'ladder', 'fd ladder'],
    skillPath: 'banking/analysis.md',
    priority: 6,
    description: 'Interest rate optimization',
  },

  // Income & Expenses / Cashflow
  {
    keywords: ['expense', 'spending', 'budget', 'cashflow', 'cash flow'],
    skillPath: 'income-expenses/cashflow.md',
    priority: 6,
    description: 'Expense tracking and budgeting',
  },
  {
    keywords: ['income', 'salary', 'saving rate', 'savings rate'],
    skillPath: 'income-expenses/cashflow.md',
    priority: 6,
    description: 'Income analysis and savings optimization',
  },
  {
    keywords: ['emergency fund', 'emergency', 'contingency'],
    skillPath: 'income-expenses/cashflow.md',
    priority: 8,
    description: 'Emergency fund planning',
  },

  // Dashboard / Overview
  {
    keywords: ['briefing', 'overview', 'summary', 'dashboard', 'snapshot'],
    skillPath: 'dashboard/daily-briefing.md',
    priority: 5,
    description: 'Daily financial briefing',
  },
  {
    keywords: ['net worth', 'portfolio', 'total value', 'wealth'],
    skillPath: 'dashboard/daily-briefing.md',
    priority: 4,
    description: 'Net worth and portfolio overview',
  },
]

/**
 * Find the best matching skill for a user message
 */
export function findSkill(userMessage: string): SkillRoute | null {
  const lowerMessage = userMessage.toLowerCase()
  
  // Find all matching skills
  const matches: Array<{ route: SkillRoute; matchCount: number; priority: number }> = []
  
  for (const route of SKILL_ROUTES) {
    let matchCount = 0
    for (const keyword of route.keywords) {
      if (lowerMessage.includes(keyword.toLowerCase())) {
        matchCount++
      }
    }
    
    if (matchCount > 0) {
      matches.push({
        route,
        matchCount,
        priority: route.priority,
      })
    }
  }
  
  // Sort by match count (descending), then by priority (descending)
  matches.sort((a, b) => {
    if (a.matchCount !== b.matchCount) {
      return b.matchCount - a.matchCount
    }
    return b.priority - a.priority
  })
  
  return matches.length > 0 ? matches[0].route : null
}

/**
 * Get skill content by path
 * This is used to fetch the skill file content for AI context
 */
export async function getSkillContent(skillPath: string): Promise<string | null> {
  try {
    // Skills are served from /public/skills/
    const response = await fetch(`/skills/${skillPath}`)
    if (!response.ok) return null
    return await response.text()
  } catch {
    return null
  }
}

/**
 * Get all skill paths for reference
 */
export function getAllSkillPaths(): string[] {
  const paths = new Set<string>()
  for (const route of SKILL_ROUTES) {
    paths.add(route.skillPath)
  }
  return Array.from(paths)
}

/**
 * Get skill routes for a category
 */
export function getSkillsByCategory(category: string): SkillRoute[] {
  return SKILL_ROUTES.filter(route => route.skillPath.startsWith(category))
}

/**
 * Default skill path when no specific match
 */
export const DEFAULT_SKILL_PATH = 'dashboard/daily-briefing.md'

/**
 * Always-loaded instincts path
 */
export const INSTINCTS_PATH = 'instincts.md'

/**
 * Shared tax rules path
 */
export const TAX_RULES_PATH = '_shared/indian-tax-rules.md'
