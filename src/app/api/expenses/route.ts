import { NextRequest, NextResponse } from 'next/server'
import { z } from 'zod'
import { db } from '@/lib/db'
import { requireAuth } from '@/lib/middleware'

const participantSchema = z.object({
  userId: z.string(),
  amountPaid: z.number().min(0),
})

const splitSchema = z.object({
  userId: z.string(),
  amountOwed: z.number().min(0),
  percentage: z.number().min(0).max(100).optional(),
  splitType: z.enum(['EQUAL', 'UNEQUAL', 'PERCENTAGE']),
})

const createExpenseSchema = z.object({
  title: z.string().min(1, 'عنوان المصروف مطلوب'),
  description: z.string().optional(),
  amount: z.number().positive('المبلغ يجب أن يكون رقماً موجباً'),
  currency: z.string().default('YER'),
  groupId: z.string(),
  categoryId: z.string().optional(),
  date: z.string().optional(),
  isRecurring: z.boolean().default(false),
  recurringType: z.enum(['DAILY', 'WEEKLY', 'MONTHLY']).optional(),
  recurringEnd: z.string().optional(),
  participants: z.array(participantSchema).optional(),
  splits: z.array(splitSchema).optional(),
})

export async function GET(request: NextRequest) {
  try {
    const auth = await requireAuth(request)
    const { searchParams } = new URL(request.url)
    const groupId = searchParams.get('groupId')

    if (!groupId) {
      return NextResponse.json(
        { error: 'معرف المجموعة مطلوب' },
        { status: 400 }
      )
    }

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
        { error: 'غير مصرح لك بالوصول إلى مصاريف هذه المجموعة' },
        { status: 403 }
      )
    }

    const expenses = await db.expense.findMany({
      where: {
        groupId: groupId,
        isDeleted: false,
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
      },
      orderBy: {
        date: 'desc',
      }
    })

    return NextResponse.json(expenses)
  } catch (error) {
    console.error('Get expenses error:', error)
    return NextResponse.json(
      { error: 'حدث خطأ في جلب المصاريف' },
      { status: 500 }
    )
  }
}

export async function POST(request: NextRequest) {
  try {
    const auth = await requireAuth(request)
    const body = await request.json()
    
    // Validate input
    const validatedData = createExpenseSchema.safeParse(body)
    if (!validatedData.success) {
      return NextResponse.json(
        { error: validatedData.error.issues[0].message },
        { status: 400 }
      )
    }

    const {
      title,
      description,
      amount,
      currency,
      groupId,
      categoryId,
      date,
      isRecurring,
      recurringType,
      recurringEnd,
      participants = [],
      splits = [],
    } = validatedData.data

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
        { error: 'غير مصرح لك بإضافة مصاريف لهذه المجموعة' },
        { status: 403 }
      )
    }

    // Create expense with transaction
    const expense = await db.$transaction(async (tx) => {
      const newExpense = await tx.expense.create({
        data: {
          title,
          description,
          amount,
          currency,
          groupId,
          paidByUserId: auth.userId, // Default to current user
          date: date ? new Date(date) : new Date(),
          categoryId,
          isRecurring,
          recurringType,
          recurringEnd: recurringEnd ? new Date(recurringEnd) : null,
        },
      })

      // Add participants if provided
      if (participants.length > 0) {
        await tx.expenseParticipant.createMany({
          data: participants.map(p => ({
            expenseId: newExpense.id,
            userId: p.userId,
            amountPaid: p.amountPaid,
          }))
        })
      }

      // Add splits if provided
      if (splits.length > 0) {
        await tx.expenseSplit.createMany({
          data: splits.map(s => ({
            expenseId: newExpense.id,
            userId: s.userId,
            amountOwed: s.amountOwed,
            percentage: s.percentage,
            splitType: s.splitType,
          }))
        })
      }

      return newExpense
    })

    // Fetch the complete expense with relations
    const completeExpense = await db.expense.findUnique({
      where: { id: expense.id },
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
      message: 'تم إضافة المصروف بنجاح',
      expense: completeExpense,
    })
  } catch (error) {
    console.error('Create expense error:', error)
    return NextResponse.json(
      { error: 'حدث خطأ في إضافة المصروف' },
      { status: 500 }
    )
  }
}