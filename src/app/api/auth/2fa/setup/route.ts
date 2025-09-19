import { NextRequest, NextResponse } from 'next/server'
import { z } from 'zod'
import { db } from '@/lib/db'
import { generate2FASecret, verify2FAToken, generateBackupCodes } from '@/lib/auth'

const setup2FASchema = z.object({
  token: z.string().length(6, 'رمز التحقق يجب أن يكون 6 أرقام'),
  secret: z.string(),
})

export async function POST(request: NextRequest) {
  try {
    const body = await request.json()
    const userId = request.headers.get('x-user-id')

    if (!userId) {
      return NextResponse.json(
        { error: 'غير مصرح لك بالوصول' },
        { status: 401 }
      )
    }

    // Validate input
    const validatedData = setup2FASchema.safeParse(body)
    if (!validatedData.success) {
      return NextResponse.json(
        { error: validatedData.error.issues[0].message },
        { status: 400 }
      )
    }

    const { token, secret } = validatedData.data

    // Verify the token
    const isValid = verify2FAToken(token, secret)
    if (!isValid) {
      return NextResponse.json(
        { error: 'رمز التحقق غير صحيح' },
        { status: 401 }
      )
    }

    // Generate backup codes
    const backupCodes = generateBackupCodes()

    // Enable 2FA for user
    const user = await db.user.update({
      where: { id: userId },
      data: {
        twoFactorSecret: secret,
        twoFactorEnabled: true,
        backupCodes: JSON.stringify(backupCodes),
      },
      select: {
        id: true,
        name: true,
        email: true,
        twoFactorEnabled: true,
      }
    })

    return NextResponse.json({
      message: 'تم تفعيل المصادقة الثنائية بنجاح',
      user,
      backupCodes,
    })
  } catch (error) {
    console.error('2FA setup error:', error)
    return NextResponse.json(
      { error: 'حدث خطأ في الخادم' },
      { status: 500 }
    )
  }
}

export async function GET(request: NextRequest) {
  try {
    const userId = request.headers.get('x-user-id')

    if (!userId) {
      return NextResponse.json(
        { error: 'غير مصرح لك بالوصول' },
        { status: 401 }
      )
    }

    // Find user
    const user = await db.user.findUnique({
      where: { id: userId },
      select: {
        id: true,
        email: true,
        twoFactorEnabled: true,
      }
    })

    if (!user) {
      return NextResponse.json(
        { error: 'المستخدم غير موجود' },
        { status: 404 }
      )
    }

    if (user.twoFactorEnabled) {
      return NextResponse.json(
        { error: 'المصادقة الثنائية مفعّلة بالفعل' },
        { status: 400 }
      )
    }

    // Generate 2FA secret
    const { secret, qrCodeUrl } = generate2FASecret(user.email)

    return NextResponse.json({
      secret,
      qrCodeUrl,
    })
  } catch (error) {
    console.error('2FA setup error:', error)
    return NextResponse.json(
      { error: 'حدث خطأ في الخادم' },
      { status: 500 }
    )
  }
}