import { NextRequest, NextResponse } from 'next/server'
import { db } from '@/lib/db'
import type { ActivityLog, ApiResponse, ActivityAction, ActivityCategory, ActivitySource } from '@/types'

const VALID_ACTIONS: ActivityAction[] = ['CREATE', 'UPDATE', 'DELETE', 'IMPORT', 'RESET', 'AI_CALL']
const VALID_CATEGORIES: ActivityCategory[] = ['banking', 'mutual_funds', 'shares', 'income_tax', 'settings', 'system']
const VALID_SOURCES: ActivitySource[] = ['manual', 'live_api', 'import', 'ai', 'system']

// GET /api/activity - Return activity logs with pagination
export async function GET(request: NextRequest) {
  try {
    const { searchParams } = new URL(request.url)
    const page = parseInt(searchParams.get('page') || '1', 10)
    const limit = parseInt(searchParams.get('limit') || '50', 10)
    const category = searchParams.get('category')
    const action = searchParams.get('action')

    const where: Record<string, unknown> = {}
    if (category && VALID_CATEGORIES.includes(category as ActivityCategory)) {
      where.category = category
    }
    if (action && VALID_ACTIONS.includes(action as ActivityAction)) {
      where.action = action
    }

    const skip = (page - 1) * limit

    const [logs, total] = await Promise.all([
      db.activityLog.findMany({
        where,
        orderBy: {
          createdAt: 'desc',
        },
        skip,
        take: limit,
      }),
      db.activityLog.count({ where }),
    ])

    return NextResponse.json<ApiResponse<{ logs: ActivityLog[]; total: number; page: number; limit: number }>>({
      data: {
        logs,
        total,
        page,
        limit,
      },
    })
  } catch (error) {
    console.error('Error fetching activity logs:', error)
    return NextResponse.json<ApiResponse<never>>(
      { error: 'Failed to fetch activity logs' },
      { status: 500 }
    )
  }
}

// POST /api/activity - Create activity log
export async function POST(request: NextRequest) {
  try {
    const body = await request.json()
    const { action, category, description, before, after, impact, source } = body

    // Validation
    if (!action || !category || !description) {
      return NextResponse.json<ApiResponse<never>>(
        { error: 'Action, category, and description are required' },
        { status: 400 }
      )
    }

    if (!VALID_ACTIONS.includes(action)) {
      return NextResponse.json<ApiResponse<never>>(
        { error: 'Invalid action' },
        { status: 400 }
      )
    }

    if (!VALID_CATEGORIES.includes(category)) {
      return NextResponse.json<ApiResponse<never>>(
        { error: 'Invalid category' },
        { status: 400 }
      )
    }

    if (source && !VALID_SOURCES.includes(source)) {
      return NextResponse.json<ApiResponse<never>>(
        { error: 'Invalid source' },
        { status: 400 }
      )
    }

    const log = await db.activityLog.create({
      data: {
        action,
        category,
        description,
        before: before ? JSON.stringify(before) : null,
        after: after ? JSON.stringify(after) : null,
        impact,
        source: source || 'manual',
      },
    })

    return NextResponse.json<ApiResponse<ActivityLog>>({
      data: log,
    })
  } catch (error) {
    console.error('Error creating activity log:', error)
    return NextResponse.json<ApiResponse<never>>(
      { error: 'Failed to create activity log' },
      { status: 500 }
    )
  }
}

// DELETE /api/activity - Clear all logs
export async function DELETE() {
  try {
    const result = await db.activityLog.deleteMany()

    // Log the clear action (this one will remain)
    await db.activityLog.create({
      data: {
        action: 'RESET',
        category: 'system',
        description: `Cleared all activity logs (${result.count} entries)`,
        source: 'manual',
      },
    })

    return NextResponse.json<ApiResponse<{ success: boolean; deleted: number }>>({
      data: {
        success: true,
        deleted: result.count,
      },
    })
  } catch (error) {
    console.error('Error clearing activity logs:', error)
    return NextResponse.json<ApiResponse<never>>(
      { error: 'Failed to clear activity logs' },
      { status: 500 }
    )
  }
}
