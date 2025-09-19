import { NextRequest, NextResponse } from 'next/server'
import { z } from 'zod'
import { db } from '@/lib/db'
import { verify2FAToken, generateJWT, generateSessionToken } from '@/lib/auth'

const verify2FASchema = z.object({
  userId: z.string(),
  token: z.string().length(6, 'رمز التحقق يجب أن يكون 6 أرقام'),
  isBackupCode: z.boolean().default(false),
})

export async function POST(request: NextRequest) {
  try {
    const body = await request.json()
    
    // Validate input
    const validatedData = verify2FASchema.safeParse(body)
    if (!validatedData.success) {
      return NextResponse.json(
        { error: validatedData.error.issues[0].message },
        { status: 400 }
      )
    }

    const { userId, token, isBackupCode } = validatedData.data

    // Find user
    const user = await db.user.findUnique({
      where: { id: userId }
    })

    if (!user || !user.twoFactorEnabled) {
      return NextResponse.json(
        { error: 'المستخدم غير موجود أو 2FA غير مفعّل' },
        { status: 404 }
      )
    }

    let isValid = false

    if (isBackupCode && user.backupCodes) {
      // Verify backup code
      const backupCodes = JSON.parse(user.backupCodes)
      const codeIndex = backupCodes.indexOf(token)
      
      if (codeIndex !== -1) {
        isValid = true
        // Remove used backup code
        backupCodes.splice(codeIndex, 1)
        await db.user.update({
          where: { id: userId },
          data: { backupCodes: JSON.stringify(backupCodes) }
        })
      }
    } else if (user.twoFactorSecret) {
      // Verify 2FA token
      isValid = verify2FAToken(token, user.twoFactorSecret)
    }

    if (!isValid) {
      return NextResponse.json(
        { error: 'رمز التحقق غير صحيح' },
        { status: 401 }
      )
    }

    // Generate JWT and session token
    const jwtToken = generateJWT({ userId: user.id, email: user.email })
    const sessionToken = generateSessionToken()

    // Create session
    const ip = request.ip || 'unknown'
    const userAgent = request.headers.get('user-agent') || 'unknown'
    await db.session.create({
      data: {
        userId: user.id,
        token: sessionToken,
        ipAddress: ip,
        userAgent,
        expiresAt: new Date(Date.now() + 7 * 24 * 60 * 60 * 1000), // 7 days
      }
    })

    // Update last login
    await db.user.update({
      where: { id: user.id },
      data: { lastLoginAt: new Date() }
    })

    return NextResponse.json({
      message: 'تم التحقق بنجاح',
      token: jwtToken,
      sessionToken,
      user: {
        id: user.id,
        name: user.name,
        email: user.email,
        twoFactorEnabled: user.twoFactorEnabled,
      }
    })
  } catch (error) {
    console.error('2FA verification error:', error)
    return NextResponse.json(
      { error: 'حدث خطأ في الخادم' },
      { status: 500 }
    )
  }
}