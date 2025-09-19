import { NextRequest, NextResponse } from 'next/server'
import { z } from 'zod'
import { db } from '@/lib/db'
import { verifyPassword, generateJWT, generateSessionToken } from '@/lib/auth'
import { RateLimiterMemory } from 'rate-limiter-flexible'

const loginSchema = z.object({
  email: z.string().email('البريد الإلكتروني غير صالح'),
  password: z.string().min(1, 'كلمة المرور مطلوبة'),
})

// Rate limiter for login attempts
const loginRateLimiter = new RateLimiterMemory({
  points: 5, // Number of requests
  duration: 300, // Per 5 minutes (300 seconds)
})

export async function POST(request: NextRequest) {
  try {
    const body = await request.json()
    
    // Validate input
    const validatedData = loginSchema.safeParse(body)
    if (!validatedData.success) {
      return NextResponse.json(
        { error: validatedData.error.issues[0].message },
        { status: 400 }
      )
    }

    const { email, password } = validatedData.data

    // Rate limiting by IP
    const ip = request.ip || 'unknown'
    try {
      await loginRateLimiter.consume(ip)
    } catch (rateLimiterRes) {
      return NextResponse.json(
        { error: 'محاولات تسجيل دخول كثيرة جداً. حاول مرة أخرى بعد 5 دقائق' },
        { status: 429 }
      )
    }

    // Find user
    const user = await db.user.findUnique({
      where: { email }
    })

    if (!user) {
      return NextResponse.json(
        { error: 'البريد الإلكتروني أو كلمة المرور غير صحيحة' },
        { status: 401 }
      )
    }

    // Verify password
    const isPasswordValid = await verifyPassword(password, user.passwordHash)
    if (!isPasswordValid) {
      return NextResponse.json(
        { error: 'البريد الإلكتروني أو كلمة المرور غير صحيحة' },
        { status: 401 }
      )
    }

    // Check if 2FA is enabled
    if (user.twoFactorEnabled) {
      return NextResponse.json({
        message: '2FA required',
        requires2FA: true,
        userId: user.id,
      })
    }

    // Generate JWT and session token
    const token = generateJWT({ userId: user.id, email: user.email })
    const sessionToken = generateSessionToken()

    // Create session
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
      message: 'تم تسجيل الدخول بنجاح',
      token,
      sessionToken,
      user: {
        id: user.id,
        name: user.name,
        email: user.email,
        twoFactorEnabled: user.twoFactorEnabled,
      }
    })
  } catch (error) {
    console.error('Login error:', error)
    return NextResponse.json(
      { error: 'حدث خطأ في الخادم' },
      { status: 500 }
    )
  }
}