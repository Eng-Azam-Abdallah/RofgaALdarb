import { NextRequest, NextResponse } from 'next/server'
import { z } from 'zod'
import { db } from '@/lib/db'
import { requireAuth } from '@/lib/middleware'

const transferAdminSchema = z.object({
  newAdminUserId: z.string(),
})

export async function POST(request: NextRequest, { params }: { params: { id: string } }) {
  try {
    const auth = await requireAuth(request)
    const groupId = params.id
    const body = await request.json()
    
    // Validate input
    const validatedData = transferAdminSchema.safeParse(body)
    if (!validatedData.success) {
      return NextResponse.json(
        { error: validatedData.error.issues[0].message },
        { status: 400 }
      )
    }

    const { newAdminUserId } = validatedData.data

    // Check if current user is admin of the group
    const currentMembership = await db.groupMember.findUnique({
      where: {
        userId_groupId: {
          userId: auth.userId,
          groupId: groupId,
        },
        isActive: true,
      }
    })

    if (!currentMembership || currentMembership.role !== 'ADMIN') {
      return NextResponse.json(
        { error: 'غير مصرح لك بنقل دور المسؤول' },
        { status: 403 }
      )
    }

    // Check if new admin is a member of the group
    const newAdminMembership = await db.groupMember.findUnique({
      where: {
        userId_groupId: {
          userId: newAdminUserId,
          groupId: groupId,
        },
        isActive: true,
      }
    })

    if (!newAdminMembership) {
      return NextResponse.json(
        { error: 'المستخدم المحدد ليس عضواً في المجموعة' },
        { status: 404 }
      )
    }

    // Transfer admin role
    await db.$transaction([
      // Demote current admin to member
      db.groupMember.update({
        where: { id: currentMembership.id },
        data: { role: 'MEMBER' }
      }),
      // Promote new member to admin
      db.groupMember.update({
        where: { id: newAdminMembership.id },
        data: { role: 'ADMIN' }
      })
    ])

    return NextResponse.json({
      message: 'تم نقل دور المسؤول بنجاح',
    })
  } catch (error) {
    console.error('Transfer admin error:', error)
    return NextResponse.json(
      { error: 'حدث خطأ في نقل دور المسؤول' },
      { status: 500 }
    )
  }
}