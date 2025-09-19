import { NextRequest, NextResponse } from 'next/server'
import { verifyJWT } from '@/lib/auth'
import { db } from '@/lib/db'

export interface AuthenticatedRequest extends NextRequest {
  user?: {
    id: string
    email: string
  }
}

export async function authenticateRequest(request: NextRequest): Promise<NextResponse | { userId: string; email: string }> {
  try {
    const authHeader = request.headers.get('authorization')
    const sessionToken = request.headers.get('x-session-token')

    if (!authHeader || !authHeader.startsWith('Bearer ')) {
      return NextResponse.json(
        { error: 'غير مصرح لك بالوصول' },
        { status: 401 }
      )
    }

    const token = authHeader.substring(7)
    const payload = verifyJWT(token)

    if (!payload) {
      return NextResponse.json(
        { error: 'رمز المصادقة غير صالح أو منتهي الصلاحية' },
        { status: 401 }
      )
    }

    // Verify session exists and is active
    if (sessionToken) {
      const session = await db.session.findUnique({
        where: { token: sessionToken, isActive: true }
      })

      if (!session || session.expiresAt < new Date()) {
        return NextResponse.json(
          { error: 'الجلسة منتهية الصلاحية' },
          { status: 401 }
        )
      }
    }

    return { userId: payload.userId, email: payload.email }
  } catch (error) {
    console.error('Authentication error:', error)
    return NextResponse.json(
      { error: 'حدث خطأ في المصادقة' },
      { status: 500 }
    )
  }
}

export async function requireAuth(request: NextRequest): Promise<{ userId: string; email: string }> {
  const result = await authenticateRequest(request)
  
  if (result instanceof NextResponse) {
    throw new Error('Unauthorized')
  }
  
  return result
}