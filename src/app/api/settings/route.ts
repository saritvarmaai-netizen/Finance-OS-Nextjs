import { NextRequest, NextResponse } from 'next/server'
import { db } from '@/lib/db'
import type { ApiResponse } from '@/types'

// GET /api/settings - Return all settings as key-value object
export async function GET() {
  try {
    const settings = await db.appSetting.findMany()

    // Convert to key-value object
    const settingsMap: Record<string, string> = {}
    for (const setting of settings) {
      settingsMap[setting.key] = setting.value
    }

    return NextResponse.json<ApiResponse<Record<string, string>>>({
      data: settingsMap,
    })
  } catch (error) {
    console.error('Error fetching settings:', error)
    return NextResponse.json<ApiResponse<never>>(
      { error: 'Failed to fetch settings' },
      { status: 500 }
    )
  }
}

// PUT /api/settings - Upsert setting
export async function PUT(request: NextRequest) {
  try {
    const body = await request.json()
    const { key, value } = body

    // Validation
    if (!key || value === undefined) {
      return NextResponse.json<ApiResponse<never>>(
        { error: 'Key and value are required' },
        { status: 400 }
      )
    }

    // Upsert the setting
    const setting = await db.appSetting.upsert({
      where: { key },
      update: { value: JSON.stringify(value) },
      create: {
        key,
        value: JSON.stringify(value),
      },
    })

    // Log activity
    await db.activityLog.create({
      data: {
        action: 'UPDATE',
        category: 'settings',
        description: `Updated setting: ${key}`,
        after: JSON.stringify(setting),
        source: 'manual',
      },
    })

    return NextResponse.json<ApiResponse<{ key: string; value: string }>>({
      data: {
        key: setting.key,
        value: setting.value,
      },
    })
  } catch (error) {
    console.error('Error updating setting:', error)
    return NextResponse.json<ApiResponse<never>>(
      { error: 'Failed to update setting' },
      { status: 500 }
    )
  }
}
