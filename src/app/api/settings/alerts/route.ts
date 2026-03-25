import { NextRequest, NextResponse } from 'next/server'
import { db } from '@/lib/db'
import type { ApiResponse } from '@/types'

// Alert settings interface
interface AlertSettings {
  advanceTaxReminders: boolean
  fdMaturityAlerts: boolean
  fdAlertDaysAhead: number
  ltcgThresholdWarning: number // percentage
  idleCashAlert: boolean
  autoBackup: 'daily' | 'weekly' | 'manual'
  lastBackup: string | null
}

// Default alert settings
const DEFAULT_ALERT_SETTINGS: AlertSettings = {
  advanceTaxReminders: true,
  fdMaturityAlerts: true,
  fdAlertDaysAhead: 7,
  ltcgThresholdWarning: 80,
  idleCashAlert: true,
  autoBackup: 'manual',
  lastBackup: null,
}

// GET /api/settings/alerts - Get alert settings
export async function GET() {
  try {
    const settings = await db.appSetting.findMany({
      where: {
        key: {
          startsWith: 'alert_',
        },
      },
    })

    // Build settings object from database
    const alertSettings: AlertSettings = { ...DEFAULT_ALERT_SETTINGS }

    for (const setting of settings) {
      const key = setting.key.replace('alert_', '') as keyof AlertSettings
      try {
        const value = JSON.parse(setting.value)
        ;(alertSettings as Record<string, unknown>)[key] = value
      } catch {
        // Keep default if parse fails
      }
    }

    return NextResponse.json<ApiResponse<AlertSettings>>({
      data: alertSettings,
    })
  } catch (error) {
    console.error('Error fetching alert settings:', error)
    return NextResponse.json<ApiResponse<never>>(
      { error: 'Failed to fetch alert settings' },
      { status: 500 }
    )
  }
}

// PUT /api/settings/alerts - Update alert settings
export async function PUT(request: NextRequest) {
  try {
    const body: Partial<AlertSettings> = await request.json()

    // Update each setting in the database
    const updates = []
    for (const [key, value] of Object.entries(body)) {
      if (key in DEFAULT_ALERT_SETTINGS) {
        updates.push(
          db.appSetting.upsert({
            where: { key: `alert_${key}` },
            update: { value: JSON.stringify(value) },
            create: {
              key: `alert_${key}`,
              value: JSON.stringify(value),
            },
          })
        )
      }
    }

    if (updates.length > 0) {
      await Promise.all(updates)
    }

    // Log activity
    await db.activityLog.create({
      data: {
        action: 'UPDATE',
        category: 'settings',
        description: 'Updated alert settings',
        source: 'manual',
      },
    }).catch(() => {})

    return NextResponse.json<ApiResponse<{ success: boolean }>>({
      data: { success: true },
    })
  } catch (error) {
    console.error('Error updating alert settings:', error)
    return NextResponse.json<ApiResponse<never>>(
      { error: 'Failed to update alert settings' },
      { status: 500 }
    )
  }
}

// POST /api/settings/alerts/backup - Record backup
export async function POST(request: NextRequest) {
  try {
    const { searchParams } = new URL(request.url)
    const action = searchParams.get('action')

    if (action === 'backup') {
      // Update last backup timestamp
      await db.appSetting.upsert({
        where: { key: 'alert_lastBackup' },
        update: { value: JSON.stringify(new Date().toISOString()) },
        create: {
          key: 'alert_lastBackup',
          value: JSON.stringify(new Date().toISOString()),
        },
      })

      return NextResponse.json<ApiResponse<{ success: boolean; timestamp: string }>>({
        data: {
          success: true,
          timestamp: new Date().toISOString(),
        },
      })
    }

    return NextResponse.json<ApiResponse<never>>(
      { error: 'Invalid action' },
      { status: 400 }
    )
  } catch (error) {
    console.error('Error recording backup:', error)
    return NextResponse.json<ApiResponse<never>>(
      { error: 'Failed to record backup' },
      { status: 500 }
    )
  }
}
