import { NextRequest, NextResponse } from 'next/server'
import { z } from 'zod'
import { db } from '@/lib/db'
import { requireAuth } from '@/lib/middleware'

const updateGroupSchema = z.object({
  name: z.string().min(1, 'اسم المجموعة مطلوب').max(100, 'اسم المجموعة يجب أن يكون أقل من 100 حرف').optional(),
  description: z.string().optional(),
  currency: z.string().optional(),
})

const addMemberSchema = z.object({
  email: z.string().email('البريد الإلكتروني غير صالح'),
})

export async function GET(request: NextRequest, { params }: { params: { id: string } }) {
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
        { error: 'غير مصرح لك بالوصول إلى هذه المجموعة' },
        { status: 403 }
      )
    }

    const group = await db.group.findUnique({
      where: { id: groupId },
      include: {
        members: {
          include: {
            user: {
              select: {
                id: true,
                name: true,
                email: true,
              }
            }
          }
        },
        creator: {
          select: {
            id: true,
            name: true,
            email: true,
          }
        },
        expenses: {
          where: { isDeleted: false },
          include: {
            paidByUser: {
              select: {
                id: true,
                name: true,
              }
            },
            participants: {
              include: {
                user: {
                  select: {
                    id: true,
                    name: true,
                  }
                }
              }
            },
            splits: {
              include: {
                user: {
                  select: {
                    id: true,
                    name: true,
                  }
                }
              }
            }
          },
          orderBy: {
            date: 'desc',
          }
        }
      }
    })

    if (!group) {
      return NextResponse.json(
        { error: 'المجموعة غير موجودة' },
        { status: 404 }
      )
    }

    return NextResponse.json(group)
  } catch (error) {
    console.error('Get group error:', error)
    return NextResponse.json(
      { error: 'حدث خطأ في جلب المجموعة' },
      { status: 500 }
    )
  }
}

export async function PUT(request: NextRequest, { params }: { params: { id: string } }) {
  try {
    const auth = await requireAuth(request)
    const groupId = params.id
    const body = await request.json()
    
    // Check if user is admin of the group
    const membership = await db.groupMember.findUnique({
      where: {
        userId_groupId: {
          userId: auth.userId,
          groupId: groupId,
        },
        isActive: true,
      }
    })

    if (!membership || membership.role !== 'ADMIN') {
      return NextResponse.json(
        { error: 'غير مصرح لك بتعديل هذه المجموعة' },
        { status: 403 }
      )
    }

    // Validate input
    const validatedData = updateGroupSchema.safeParse(body)
    if (!validatedData.success) {
      return NextResponse.json(
        { error: validatedData.error.issues[0].message },
        { status: 400 }
      )
    }

    const updateData = validatedData.data

    // Update group
    const group = await db.group.update({
      where: { id: groupId },
      data: updateData,
      include: {
        members: {
          include: {
            user: {
              select: {
                id: true,
                name: true,
                email: true,
              }
            }
          }
        },
        creator: {
          select: {
            id: true,
            name: true,
            email: true,
          }
        }
      }
    })

    return NextResponse.json({
      message: 'تم تحديث المجموعة بنجاح',
      group,
    })
  } catch (error) {
    console.error('Update group error:', error)
    return NextResponse.json(
      { error: 'حدث خطأ في تحديث المجموعة' },
      { status: 500 }
    )
  }
}

export async function DELETE(request: NextRequest, { params }: { params: { id: string } }) {
  try {
    const auth = await requireAuth(request)
    const groupId = params.id

    // Check if user is admin of the group
    const membership = await db.groupMember.findUnique({
      where: {
        userId_groupId: {
          userId: auth.userId,
          groupId: groupId,
        },
        isActive: true,
      }
    })

    if (!membership || membership.role !== 'ADMIN') {
      return NextResponse.json(
        { error: 'غير مصرح لك بحذف هذه المجموعة' },
        { status: 403 }
      )
    }

    // Archive group (soft delete)
    await db.group.update({
      where: { id: groupId },
      data: {
        isArchived: true,
      }
    })

    return NextResponse.json({
      message: 'تم أرشفة المجموعة بنجاح',
    })
  } catch (error) {
    console.error('Delete group error:', error)
    return NextResponse.json(
      { error: 'حدث خطأ في أرشفة المجموعة' },
      { status: 500 }
    )
  }
}

export async function POST(request: NextRequest, { params }: { params: { id: string } }) {
  try {
    const auth = await requireAuth(request)
    const groupId = params.id
    const body = await request.json()
    
    // Check if user is admin of the group
    const membership = await db.groupMember.findUnique({
      where: {
        userId_groupId: {
          userId: auth.userId,
          groupId: groupId,
        },
        isActive: true,
      }
    })

    if (!membership || membership.role !== 'ADMIN') {
      return NextResponse.json(
        { error: 'غير مصرح لك بإضافة أعضاء إلى هذه المجموعة' },
        { status: 403 }
      )
    }

    // Validate input for adding member
    const validatedData = addMemberSchema.safeParse(body)
    if (!validatedData.success) {
      return NextResponse.json(
        { error: validatedData.error.issues[0].message },
        { status: 400 }
      )
    }

    const { email } = validatedData.data

    // Find user by email
    const user = await db.user.findUnique({
      where: { email }
    })

    if (!user) {
      return NextResponse.json(
        { error: 'المستخدم غير موجود' },
        { status: 404 }
      )
    }

    // Check if user is already a member
    const existingMembership = await db.groupMember.findUnique({
      where: {
        userId_groupId: {
          userId: user.id,
          groupId: groupId,
        }
      }
    })

    if (existingMembership) {
      if (existingMembership.isActive) {
        return NextResponse.json(
          { error: 'المستخدم عضو بالفعل في المجموعة' },
          { status: 409 }
        )
      } else {
        // Reactivate inactive member
        await db.groupMember.update({
          where: { id: existingMembership.id },
          data: { isActive: true }
        })
      }
    } else {
      // Add new member
      await db.groupMember.create({
        data: {
          userId: user.id,
          groupId: groupId,
          role: 'MEMBER',
        }
      })
    }

    return NextResponse.json({
      message: 'تم إضافة العضو بنجاح',
    })
  } catch (error) {
    console.error('Add member error:', error)
    return NextResponse.json(
      { error: 'حدث خطأ في إضافة العضو' },
      { status: 500 }
    )
  }
}