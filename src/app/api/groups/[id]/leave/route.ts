import { NextRequest, NextResponse } from 'next/server'
import { db } from '@/lib/db'
import { requireAuth } from '@/lib/middleware'

export async function POST(request: NextRequest, { params }: { params: { id: string } }) {
  try {
    const auth = await requireAuth(request)
    const groupId = params.id

    // Check if user is member of the group
    const membership = await db.groupMember.findUnique({
      where: {
        userId_groupId: {
          userId: auth.userId,
          groupId: groupId,
        },
        isActive: true,
      }
    })

    if (!membership) {
      return NextResponse.json(
        { error: 'أنت لست عضواً في هذه المجموعة' },
        { status: 404 }
      )
    }

    // Check if user is the only admin
    if (membership.role === 'ADMIN') {
      const otherAdmins = await db.groupMember.count({
        where: {
          groupId: groupId,
          role: 'ADMIN',
          isActive: true,
          userId: { not: auth.userId }
        }
      })

      if (otherAdmins === 0) {
        return NextResponse.json(
          { error: 'لا يمكنك المغادرة لأنك المسؤول الوحيد في المجموعة. عين مسؤولاً آخر أولاً' },
          { status: 400 }
        )
      }
    }

    // Check if user has any outstanding balance
    // This is a simplified check - in a real app, you'd calculate the actual balance
    const hasOutstandingBalance = await db.expenseSplit.findFirst({
      where: {
        userId: auth.userId,
        expense: {
          groupId: groupId,
          isDeleted: false,
        },
        amountOwed: { not: 0 }
      }
    })

    if (hasOutstandingBalance) {
      return NextResponse.json(
        { error: 'لا يمكنك المغادرة لأن لديك رصيداً مالياً مستحقاً. قم بتسوية حساباتك أولاً' },
        { status: 400 }
      )
    }

    // Deactivate membership
    await db.groupMember.update({
      where: { id: membership.id },
      data: { isActive: false }
    })

    // Check if group should be archived (less than 2 active members)
    const activeMembersCount = await db.groupMember.count({
      where: {
        groupId: groupId,
        isActive: true,
      }
    })

    if (activeMembersCount < 2) {
      await db.group.update({
        where: { id: groupId },
        data: { isArchived: true }
      })
    }

    return NextResponse.json({
      message: 'تم مغادرة المجموعة بنجاح',
    })
  } catch (error) {
    console.error('Leave group error:', error)
    return NextResponse.json(
      { error: 'حدث خطأ في مغادرة المجموعة' },
      { status: 500 }
    )
  }
}