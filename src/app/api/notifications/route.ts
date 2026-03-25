import { NextRequest, NextResponse } from 'next/server'
import { db } from '@/lib/db'
import { formatDate, daysLeft, getCurrentFY } from '@/lib/utils'

// GET /api/notifications - Get all notifications (generated from real data)
export async function GET(request: NextRequest) {
  try {
    const notifications = []
    const now = new Date()

    // 1. Check FD Maturities (within 30 days)
    const fds = await db.fixedDeposit.findMany({
      include: { account: true }
    })

    for (const fd of fds) {
      const days = daysLeft(fd.maturityDate)
      
      if (days <= 30 && days >= 0) {
        notifications.push({
          id: `fd-${fd.id}`,
          type: 'fd_maturity',
          priority: days <= 3 ? 'high' : days <= 7 ? 'medium' : 'low',
          title: `FD Maturing ${days === 0 ? 'Today' : `in ${days} days`}`,
          message: `${fd.account.bank} FD of ₹${fd.principal.toLocaleString('en-IN')} matures on ${fd.maturityDate}`,
          linkTo: '/banking',
          dueDate: fd.maturityDate,
          createdAt: now.toISOString()
        })
      }
    }

    // 2. Check Advance Tax Due Dates
    const currentYear = now.getFullYear()
    
    // Advance tax dates: Jun 15, Sep 15, Dec 15, Mar 15
    const taxDates = [
      { date: new Date(currentYear, 5, 15), label: '1st Installment (15%)', percentage: 15 },
      { date: new Date(currentYear, 8, 15), label: '2nd Installment (45%)', percentage: 45 },
      { date: new Date(currentYear, 11, 15), label: '3rd Installment (75%)', percentage: 75 },
      { date: new Date(currentYear + 1, 2, 15), label: '4th Installment (100%)', percentage: 100 },
    ]

    for (const taxDate of taxDates) {
      const days = Math.round((taxDate.date.getTime() - now.getTime()) / (1000 * 60 * 60 * 24))
      
      if (days >= 0 && days <= 15) {
        notifications.push({
          id: `tax-${formatDate(taxDate.date)}`,
          type: 'advance_tax',
          priority: days <= 3 ? 'high' : days <= 7 ? 'medium' : 'low',
          title: `Advance Tax Due ${days === 0 ? 'Today' : `in ${days} days`}`,
          message: `${taxDate.label} - ${taxDate.percentage}% of estimated tax`,
          linkTo: '/income-tax',
          dueDate: formatDate(taxDate.date),
          createdAt: now.toISOString()
        })
      }
    }

    // 3. Check LTCG Threshold
    const ltcgRecords = await db.lTCGRecord.findMany()
    const totalBooked = ltcgRecords.reduce((sum, r) => sum + r.booked, 0)
    const ltcgLimit = 125000
    const ltcgPct = (totalBooked / ltcgLimit) * 100

    if (ltcgPct >= 80) {
      notifications.push({
        id: 'ltcg-threshold',
        type: 'ltcg_threshold',
        priority: ltcgPct >= 100 ? 'high' : 'medium',
        title: ltcgPct >= 100 ? 'LTCG Limit Exceeded' : 'LTCG Threshold Warning',
        message: `You've used ${ltcgPct.toFixed(0)}% of your ₹1.25L LTCG exemption. Booked: ₹${totalBooked.toLocaleString('en-IN')}`,
        linkTo: '/mutual-funds',
        createdAt: now.toISOString()
      })
    }

    // 4. Check Idle Cash
    const accounts = await db.account.findMany({
      where: { isAutoFD: false }
    })

    for (const account of accounts) {
      if (account.balance > account.monthlyOutflow * 3 && account.balance > 50000) {
        notifications.push({
          id: `idle-${account.id}`,
          type: 'idle_cash',
          priority: 'low',
          title: 'Idle Cash Detected',
          message: `${account.bank} has ₹${account.balance.toLocaleString('en-IN')} idle. Consider FD or investment.`,
          linkTo: '/banking',
          createdAt: now.toISOString()
        })
      }
    }

    // 5. FY End Reminder (if within 60 days)
    const currentFY = getCurrentFY()
    const fyEnd = new Date(parseInt('20' + currentFY.split('-')[0]), 2, 31) // March 31
    const daysToFYEnd = Math.round((fyEnd.getTime() - now.getTime()) / (1000 * 60 * 60 * 24))

    if (daysToFYEnd >= 0 && daysToFYEnd <= 60) {
      notifications.push({
        id: 'fy-end',
        type: 'system',
        priority: daysToFYEnd <= 15 ? 'high' : 'medium',
        title: `FY ${currentFY} Ending Soon`,
        message: `${daysToFYEnd} days left. Review tax-saving investments and harvest LTCG.`,
        linkTo: '/income-tax',
        dueDate: formatDate(fyEnd),
        createdAt: now.toISOString()
      })
    }

    // Sort by priority
    const priorityOrder = { high: 0, medium: 1, low: 2 }
    notifications.sort((a, b) => priorityOrder[a.priority as keyof typeof priorityOrder] - priorityOrder[b.priority as keyof typeof priorityOrder])

    return NextResponse.json({
      data: notifications,
      unreadCount: notifications.length
    })
  } catch (error) {
    console.error('Error fetching notifications:', error)
    return NextResponse.json(
      { error: 'Failed to fetch notifications' },
      { status: 500 }
    )
  }
}
