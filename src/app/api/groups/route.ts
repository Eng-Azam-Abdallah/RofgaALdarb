import { NextRequest, NextResponse } from 'next/server'
import { z } from 'zod'
import { db } from '@/lib/db'
import { requireAuth } from '@/lib/middleware'

const createGroupSchema = z.object({
  name: z.string().min(1, 'اسم المجموعة مطلوب').max(100, 'اسم المجموعة يجب أن يكون أقل من 100 حرف'),
  description: z.string().optional(),
  currency: z.string().default('YER'),
})

export async function GET(request: NextRequest) {
  try {
    const auth = await requireAuth(request)
    
    const groups = await db.group.findMany({
      where: {
        members: {
          some: {
            userId: auth.userId,
            isActive: true,
          }
        },
        isActive: true,
        isArchived: false,
      },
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
        _count: {
          select: {
            members: true,
            expenses: true,
          }
        }
      },
      orderBy: {
        updatedAt: 'desc',
      }
    })

    return NextResponse.json(groups)
  } catch (error) {
    console.error('Get groups error:', error)
    return NextResponse.json(
      { error: 'حدث خطأ في جلب المجموعات' },
      { status: 500 }
    )
  }
}

export async function POST(request: NextRequest) {
  try {
    const auth = await requireAuth(request)
    const body = await request.json()
    
    // Validate input
    const validatedData = createGroupSchema.safeParse(body)
    if (!validatedData.success) {
      return NextResponse.json(
        { error: validatedData.error.issues[0].message },
        { status: 400 }
      )
    }

    const { name, description, currency } = validatedData.data

    // Create group
    const group = await db.group.create({
      data: {
        name,
        description,
        currency,
        creatorId: auth.userId,
        members: {
          create: {
            userId: auth.userId,
            role: 'ADMIN',
          }
        }
      },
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
      message: 'تم إنشاء المجموعة بنجاح',
      group,
    })
  } catch (error) {
    console.error('Create group error:', error)
    return NextResponse.json(
      { error: 'حدث خطأ في إنشاء المجموعة' },
      { status: 500 }
    )
  }
}