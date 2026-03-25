import { NextRequest, NextResponse } from 'next/server'
import { db } from '@/lib/db'
import { roundMoney } from '@/lib/finance'
import type { LTCGRecord, ApiResponse, Entity } from '@/types'

const VALID_ENTITIES: Entity[] = ['personal', 'huf']

// GET /api/ltcg-records - Return LTCG records
export async function GET(request: NextRequest) {
  try {
    const { searchParams } = new URL(request.url)
    const fy = searchParams.get('fy')
    const entity = searchParams.get('entity')

    const where: Record<string, unknown> = {}
    if (fy) where.fy = fy
    if (entity && VALID_ENTITIES.includes(entity as Entity)) where.entity = entity

    const records = await db.lTCGRecord.findMany({
      where,
      orderBy: [
        { fy: 'desc' },
        { entity: 'asc' },
      ],
    })

    const formattedRecords: LTCGRecord[] = records.map((record) => ({
      ...record,
      booked: roundMoney(record.booked),
      limit: roundMoney(record.limit),
    }))

    return NextResponse.json<ApiResponse<LTCGRecord[]>>({
      data: formattedRecords,
    })
  } catch (error) {
    console.error('Error fetching LTCG records:', error)
    return NextResponse.json<ApiResponse<never>>(
      { error: 'Failed to fetch LTCG records' },
      { status: 500 }
    )
  }
}

// POST /api/ltcg-records - Create/update LTCG record
export async function POST(request: NextRequest) {
  try {
    const body = await request.json()
    const { fy, entity, booked, limit } = body

    // Validation
    if (!fy || !entity) {
      return NextResponse.json<ApiResponse<never>>(
        { error: 'Financial year and entity are required' },
        { status: 400 }
      )
    }

    if (!VALID_ENTITIES.includes(entity)) {
      return NextResponse.json<ApiResponse<never>>(
        { error: 'Invalid entity. Must be: personal or huf' },
        { status: 400 }
      )
    }

    // Check if record exists for this FY and entity
    const existingRecord = await db.lTCGRecord.findFirst({
      where: { fy, entity },
    })

    let record: Awaited<ReturnType<typeof db.lTCGRecord.create>> | Awaited<ReturnType<typeof db.lTCGRecord.update>>

    if (existingRecord) {
      // Update existing record
      record = await db.lTCGRecord.update({
        where: { id: existingRecord.id },
        data: {
          booked: roundMoney(booked ?? existingRecord.booked),
          limit: roundMoney(limit ?? existingRecord.limit),
        },
      })
    } else {
      // Create new record
      record = await db.lTCGRecord.create({
        data: {
          fy,
          entity,
          booked: roundMoney(booked || 0),
          limit: roundMoney(limit || 125000),
        },
      })
    }

    // Log activity
    await db.activityLog.create({
      data: {
        action: existingRecord ? 'UPDATE' : 'CREATE',
        category: 'income_tax',
        description: `${existingRecord ? 'Updated' : 'Created'} LTCG record for FY ${fy} (${entity})`,
        before: existingRecord ? JSON.stringify(existingRecord) : undefined,
        after: JSON.stringify(record),
        source: 'manual',
      },
    })

    return NextResponse.json<ApiResponse<LTCGRecord>>({
      data: {
        ...record,
        booked: roundMoney(record.booked),
        limit: roundMoney(record.limit),
      },
    })
  } catch (error) {
    console.error('Error creating/updating LTCG record:', error)
    return NextResponse.json<ApiResponse<never>>(
      { error: 'Failed to save LTCG record' },
      { status: 500 }
    )
  }
}
