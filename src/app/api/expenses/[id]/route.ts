import { NextRequest, NextResponse } from 'next/server'
import { z } from 'zod'
import { db } from '@/lib/db'
import { requireAuth } from '@/lib/middleware'

const updateExpenseSchema = z.object({
  title: z.string().min(1, 'عنوان المصروف مطلوب').optional(),
  description: z.string().optional(),
  amount: z.number().positive('المبلغ يجب أن يكون رقماً موجباً').optional(),
  currency: z.string().optional(),
  date: z.string().optional(),
  categoryId: z.string().optional(),
})

export async function GET(request: NextRequest, { params }: { params: { id: string } }) {
  try {
    const auth = await requireAuth(request)
    const expenseId = params.id

    const expense = await db.expense.findUnique({
      where: { id: expenseId },
      include: {
        group: {
          select: {
            id: true,
            name: true,
          }
        },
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
      }
    })

    if (!expense) {
      return NextResponse.json(
        { error: 'المصروف غير موجود' },
        { status: 404 }
      )
    }

    // Check if user is member of the group
    const membership = await db.groupMember.findUnique({
      where: {
        userId_groupId: {
          userId: auth.userId,
          groupId: expense.groupId,
        },
        isActive: true,
      }
    })

    if (!membership) {
      return NextResponse.json(
        { error: 'غير مصرح لك بالوصول إلى هذا المصروف' },
        { status: 403 }
      )
    }

    return NextResponse.json(expense)
  } catch (error) {
    console.error('Get expense error:', error)
    return NextResponse.json(
      { error: 'حدث خطأ في جلب المصروف' },
      { status: 500 }
    )
  }
}

export async function PUT(request: NextRequest, { params }: { params: { id: string } }) {
  try {
    const auth = await requireAuth(request)
    const expenseId = params.id
    const body = await request.json()
    
    // Find the expense first
    const existingExpense = await db.expense.findUnique({
      where: { id: expenseId },
      include: {
        group: true,
      }
    })

    if (!existingExpense) {
      return NextResponse.json(
        { error: 'المصروف غير موجود' },
        { status: 404 }
      )
    }

    // Check permissions
    const membership = await db.groupMember.findUnique({
      where: {
        userId_groupId: {
          userId: auth.userId,
          groupId: existingExpense.groupId,
        },
        isActive: true,
      }
    })

    if (!membership) {
      return NextResponse.json(
        { error: 'غير مصرح لك بتعديل هذا المصروف' },
        { status: 403 }
      )
    }

    // Check if user can edit (admin or within 24 hours)
    const isWithin24Hours = new Date().getTime() - new Date(existingExpense.createdAt).getTime() < 24 * 60 * 60 * 1000
    const canEdit = membership.role === 'ADMIN' || (membership.role === 'MEMBER' && isWithin24Hours)

    if (!canEdit) {
      return NextResponse.json(
        { error: 'لا يمكنك تعديل هذا المصروف. فقط المسؤولون يمكنهم التعديل بعد 24 ساعة' },
        { status: 403 }
      )
    }

    // Validate input
    const validatedData = updateExpenseSchema.safeParse(body)
    if (!validatedData.success) {
      return NextResponse.json(
        { error: validatedData.error.issues[0].message },
        { status: 400 }
      )
    }

    const updateData = validatedData.data

    // Check for concurrent edits (optimistic locking)
    if (body.version !== undefined && body.version !== existingExpense.version) {
      return NextResponse.json(
        { error: 'تم تعديل هذا المصروف من قبل مستخدم آخر. أعد تحميل الصفحة وحاول مرة أخرى' },
        { status: 409 }
      )
    }

    // Update expense
    const expense = await db.expense.update({
      where: { id: expenseId },
      data: {
        ...updateData,
        date: updateData.date ? new Date(updateData.date) : undefined,
        version: {
          increment: 1,
        }
      },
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
      }
    })

    return NextResponse.json({
      message: 'تم تحديث المصروف بنجاح',
      expense,
    })
  } catch (error) {
    console.error('Update expense error:', error)
    return NextResponse.json(
      { error: 'حدث خطأ في تحديث المصروف' },
      { status: 500 }
    )
  }
}

export async function DELETE(request: NextRequest, { params }: { params: { id: string } }) {
  try {
    const auth = await requireAuth(request)
    const expenseId = params.id

    // Find the expense first
    const existingExpense = await db.expense.findUnique({
      where: { id: expenseId },
      include: {
        group: true,
      }
    })

    if (!existingExpense) {
      return NextResponse.json(
        { error: 'المصروف غير موجود' },
        { status: 404 }
      )
    }

    // Check permissions
    const membership = await db.groupMember.findUnique({
      where: {
        userId_groupId: {
          userId: auth.userId,
          groupId: existingExpense.groupId,
        },
        isActive: true,
      }
    })

    if (!membership) {
      return NextResponse.json(
        { error: 'غير مصرح لك بحذف هذا المصروف' },
        { status: 403 }
      )
    }

    // Check if user can delete (admin or within 24 hours)
    const isWithin24Hours = new Date().getTime() - new Date(existingExpense.createdAt).getTime() < 24 * 60 * 60 * 1000
    const canDelete = membership.role === 'ADMIN' || (membership.role === 'MEMBER' && isWithin24Hours)

    if (!canDelete) {
      return NextResponse.json(
        { error: 'لا يمكنك حذف هذا المصروف. فقط المسؤولون يمكنهم الحذف بعد 24 ساعة' },
        { status: 403 }
      )
    }

    // Soft delete the expense
    await db.expense.update({
      where: { id: expenseId },
      data: {
        isDeleted: true,
        deletedAt: new Date(),
      }
    })

    return NextResponse.json({
      message: 'تم حذف المصروف بنجاح',
    })
  } catch (error) {
    console.error('Delete expense error:', error)
    return NextResponse.json(
      { error: 'حدث خطأ في حذف المصروف' },
      { status: 500 }
    )
  }
}