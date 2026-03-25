import { NextRequest, NextResponse } from 'next/server'
import { db } from '@/lib/db'
import { roundMoney, calculateFDMaturity } from '@/lib/finance'
import type { FixedDeposit, ApiResponse, Entity, FDStatus } from '@/types'

const VALID_ENTITIES: Entity[] = ['personal', 'huf', 'firm']
const VALID_STATUSES: FDStatus[] = ['active', 'maturing', 'matured']

// Helper: Parse DD-MM-YYYY to Date
function parseDate(dateStr: string): Date {
  const [day, month, year] = dateStr.split('-').map(Number)
  return new Date(year, month - 1, day)
}

// Helper: Calculate days left until maturity
function calculateDaysLeft(maturityDate: string): number {
  const maturity = parseDate(maturityDate)
  const today = new Date()
  today.setHours(0, 0, 0, 0)
  const diffTime = maturity.getTime() - today.getTime()
  return Math.ceil(diffTime / (1000 * 60 * 60 * 24))
}

// Helper: Calculate TDS expected (assuming 10% TDS on interest for amounts above ₹40,000)
function calculateTDsExpected(principal: number, interestAmount: number, entity: Entity): number {
  // TDS is applicable at 10% on interest if interest exceeds ₹40,000 (₹50,000 for seniors)
  // For simplicity, we assume standard 10% TDS on interest
  if (interestAmount <= 40000) return 0
  return roundMoney(interestAmount * 0.10)
}

// GET /api/fixed-deposits - Return all FDs with computed daysLeft
export async function GET() {
  try {
    const fds = await db.fixedDeposit.findMany({
      include: {
        account: {
          select: {
            bank: true,
            name: true,
          },
        },
      },
      orderBy: {
        createdAt: 'desc',
      },
    })

    const fdsWithComputed: FixedDeposit[] = fds.map((fd) => {
      const daysLeft = calculateDaysLeft(fd.maturityDate)
      const startDate = parseDate(fd.startDate)
      const today = new Date()
      today.setHours(0, 0, 0, 0)
      
      // Calculate accrued interest
      const daysElapsed = Math.max(0, Math.floor((today.getTime() - startDate.getTime()) / (1000 * 60 * 60 * 24)))
      const totalDays = Math.max(1, calculateDaysLeft(fd.startDate) - daysLeft)
      const interestAccrued = roundMoney((fd.maturityAmount - fd.principal) * (daysElapsed / totalDays))

      return {
        ...fd,
        principal: roundMoney(fd.principal),
        rate: roundMoney(fd.rate),
        maturityAmount: roundMoney(fd.maturityAmount),
        tdsExpected: roundMoney(fd.tdsExpected),
        daysLeft,
        interestAccrued,
      }
    })

    return NextResponse.json<ApiResponse<FixedDeposit[]>>({
      data: fdsWithComputed,
    })
  } catch (error) {
    console.error('Error fetching FDs:', error)
    return NextResponse.json<ApiResponse<never>>(
      { error: 'Failed to fetch fixed deposits' },
      { status: 500 }
    )
  }
}

// POST /api/fixed-deposits - Create FD with auto-calculated maturityAmount and tdsExpected
export async function POST(request: NextRequest) {
  try {
    const body = await request.json()
    const { accountId, entity, principal, rate, startDate, maturityDate, isAutoFD, isClubbed } = body

    // Validation
    if (!accountId || !entity || !principal || !rate || !startDate || !maturityDate) {
      return NextResponse.json<ApiResponse<never>>(
        { error: 'Account ID, entity, principal, rate, start date, and maturity date are required' },
        { status: 400 }
      )
    }

    if (!VALID_ENTITIES.includes(entity)) {
      return NextResponse.json<ApiResponse<never>>(
        { error: 'Invalid entity. Must be: personal, huf, or firm' },
        { status: 400 }
      )
    }

    // Verify account exists
    const account = await db.account.findUnique({
      where: { id: accountId },
    })

    if (!account) {
      return NextResponse.json<ApiResponse<never>>(
        { error: 'Account not found' },
        { status: 404 }
      )
    }

    // Calculate maturity amount using compound interest (quarterly compounding)
    const maturityAmount = calculateFDMaturity(
      roundMoney(principal),
      roundMoney(rate),
      startDate,
      maturityDate
    )

    // Calculate TDS expected
    const interestAmount = maturityAmount - roundMoney(principal)
    const tdsExpected = calculateTDsExpected(roundMoney(principal), interestAmount, entity)

    // Determine status based on days left
    const daysLeft = calculateDaysLeft(maturityDate)
    let status: FDStatus = 'active'
    if (daysLeft <= 0) {
      status = 'matured'
    } else if (daysLeft <= 30) {
      status = 'maturing'
    }

    const fd = await db.fixedDeposit.create({
      data: {
        accountId,
        entity,
        principal: roundMoney(principal),
        rate: roundMoney(rate),
        startDate,
        maturityDate,
        maturityAmount,
        tdsExpected,
        isAutoFD: isAutoFD || false,
        isClubbed: isClubbed || false,
        status,
      },
      include: {
        account: {
          select: {
            bank: true,
            name: true,
          },
        },
      },
    })

    // Log activity
    await db.activityLog.create({
      data: {
        action: 'CREATE',
        category: 'banking',
        description: `Created FD: ₹${principal} at ${rate}% in ${account.bank}`,
        after: JSON.stringify(fd),
        impact: `FD value: ₹${maturityAmount.toFixed(2)} (Interest: ₹${interestAmount.toFixed(2)})`,
        source: 'manual',
      },
    })

    return NextResponse.json<ApiResponse<FixedDeposit>>({
      data: {
        ...fd,
        principal: roundMoney(fd.principal),
        rate: roundMoney(fd.rate),
        maturityAmount: roundMoney(fd.maturityAmount),
        tdsExpected: roundMoney(fd.tdsExpected),
        daysLeft,
      },
    })
  } catch (error) {
    console.error('Error creating FD:', error)
    return NextResponse.json<ApiResponse<never>>(
      { error: 'Failed to create fixed deposit' },
      { status: 500 }
    )
  }
}
