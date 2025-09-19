'use client'

import { useState } from 'react'
import { useForm } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import { z } from 'zod'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { Alert, AlertDescription } from '@/components/ui/alert'
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs'
import { Loader2, QrCode, Key } from 'lucide-react'

const twoFactorSchema = z.object({
  token: z.string().length(6, 'رمز التحقق يجب أن يكون 6 أرقام'),
})

type TwoFactorFormData = z.infer<typeof twoFactorSchema>

interface TwoFactorFormProps {
  userId: string
  onSuccess?: (user: any) => void
  onCancel?: () => void
}

export default function TwoFactorForm({ userId, onSuccess, onCancel }: TwoFactorFormProps) {
  const [isLoading, setIsLoading] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [qrCodeUrl, setQrCodeUrl] = useState<string | null>(null)
  const [secret, setSecret] = useState<string | null>(null)
  const [backupCodes, setBackupCodes] = useState<string[]>([])
  const [isSetup, setIsSetup] = useState(false)

  const {
    register,
    handleSubmit,
    formState: { errors },
  } = useForm<TwoFactorFormData>({
    resolver: zodResolver(twoFactorSchema),
  })

  const setup2FA = async () => {
    setIsLoading(true)
    setError(null)

    try {
      const response = await fetch('/api/auth/2fa/setup', {
        method: 'GET',
        headers: {
          'x-user-id': userId,
        },
      })

      const result = await response.json()

      if (!response.ok) {
        throw new Error(result.error || 'حدث خطأ في إعداد المصادقة الثنائية')
      }

      setQrCodeUrl(result.qrCodeUrl)
      setSecret(result.secret)
      setIsSetup(true)
    } catch (err) {
      setError(err instanceof Error ? err.message : 'حدث خطأ غير معروف')
    } finally {
      setIsLoading(false)
    }
  }

  const verify2FA = async (data: TwoFactorFormData, isBackupCode = false) => {
    setIsLoading(true)
    setError(null)

    try {
      const url = isSetup ? '/api/auth/2fa/setup' : '/api/auth/2fa/verify'
      const response = await fetch(url, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'x-user-id': userId,
        },
        body: JSON.stringify({
          ...data,
          secret: isSetup ? secret : undefined,
          isBackupCode,
        }),
      })

      const result = await response.json()

      if (!response.ok) {
        throw new Error(result.error || 'حدث خطأ في التحقق')
      }

      if (isSetup) {
        setBackupCodes(result.backupCodes)
      } else {
        // Store tokens in localStorage (in production, use httpOnly cookies)
        localStorage.setItem('authToken', result.token)
        localStorage.setItem('sessionToken', result.sessionToken)
        
        onSuccess?.(result.user)
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : 'حدث خطأ غير معروف')
    } finally {
      setIsLoading(false)
    }
  }

  const onSubmit = (data: TwoFactorFormData) => {
    verify2FA(data)
  }

  const onSubmitWithBackup = (data: TwoFactorFormData) => {
    verify2FA(data, true)
  }

  if (backupCodes.length > 0) {
    return (
      <Card className="w-full max-w-md mx-auto">
        <CardHeader className="text-center">
          <CardTitle className="text-2xl font-bold text-green-600">تم الإعداد بنجاح!</CardTitle>
          <CardDescription>
            تم تفعيل المصادقة الثنائية على حسابك. احفظ هذه الرموز الاحتياطية في مكان آمن.
          </CardDescription>
        </CardHeader>
        <CardContent>
          <div className="space-y-4">
            <Alert>
              <AlertDescription>
                هذه الرموز الاحتياطية تساعدك في الوصول إلى حسابك إذا فقدت هاتفك أو لم تتمكن من استخدام تطبيق المصادقة.
              </AlertDescription>
            </Alert>
            
            <div className="grid grid-cols-2 gap-2">
              {backupCodes.map((code, index) => (
                <div key={index} className="p-2 bg-gray-100 rounded text-center font-mono text-sm">
                  {code}
                </div>
              ))}
            </div>
            
            <Button onClick={() => onSuccess?.({})} className="w-full">
              إكمال
            </Button>
          </div>
        </CardContent>
      </Card>
    )
  }

  return (
    <Card className="w-full max-w-md mx-auto">
      <CardHeader className="text-center">
        <CardTitle className="text-2xl font-bold">المصادقة الثنائية</CardTitle>
        <CardDescription>
          {isSetup ? 'قم بمسح QR Code وأدخل الرمز لإعداد المصادقة الثنائية' : 'أدخل رمز التحقق للمتابعة'}
        </CardDescription>
      </CardHeader>
      <CardContent>
        <Tabs defaultValue="app" className="w-full">
          <TabsList className="grid w-full grid-cols-2">
            <TabsTrigger value="app" className="flex items-center gap-2">
              <QrCode className="h-4 w-4" />
              تطبيق المصادقة
            </TabsTrigger>
            <TabsTrigger value="backup" className="flex items-center gap-2">
              <Key className="h-4 w-4" />
              رمز احتياطي
            </TabsTrigger>
          </TabsList>
          
          <TabsContent value="app" className="space-y-4">
            {isSetup && qrCodeUrl && (
              <div className="flex justify-center">
                <img 
                  src={qrCodeUrl} 
                  alt="QR Code" 
                  className="border rounded-lg p-2"
                  style={{ width: '200px', height: '200px' }}
                />
              </div>
            )}
            
            {!isSetup && (
              <Button onClick={setup2FA} variant="outline" className="w-full" disabled={isLoading}>
                إعداد المصادقة الثنائية
              </Button>
            )}
            
            {(isSetup || !isSetup) && (
              <form onSubmit={handleSubmit(onSubmit)} className="space-y-4">
                <div className="space-y-2">
                  <Label htmlFor="token">رمز التحقق (6 أرقام)</Label>
                  <Input
                    id="token"
                    type="text"
                    {...register('token')}
                    placeholder="123456"
                    maxLength={6}
                    disabled={isLoading}
                    className="text-center text-lg font-mono"
                  />
                  {errors.token && (
                    <p className="text-sm text-red-600">{errors.token.message}</p>
                  )}
                </div>

                {error && (
                  <Alert variant="destructive">
                    <AlertDescription>{error}</AlertDescription>
                  </Alert>
                )}

                <Button type="submit" className="w-full" disabled={isLoading}>
                  {isLoading ? (
                    <>
                      <Loader2 className="ml-2 h-4 w-4 animate-spin" />
                      جاري التحقق...
                    </>
                  ) : (
                    'تحقق'
                  )}
                </Button>
              </form>
            )}
          </TabsContent>
          
          <TabsContent value="backup" className="space-y-4">
            <form onSubmit={handleSubmit(onSubmitWithBackup)} className="space-y-4">
              <div className="space-y-2">
                <Label htmlFor="backupToken">رمز احتياطي (6 أرقام)</Label>
                <Input
                  id="backupToken"
                  type="text"
                  {...register('token')}
                  placeholder="ABC123"
                  maxLength={6}
                  disabled={isLoading}
                  className="text-center text-lg font-mono"
                />
                {errors.token && (
                  <p className="text-sm text-red-600">{errors.token.message}</p>
                )}
              </div>

              {error && (
                <Alert variant="destructive">
                  <AlertDescription>{error}</AlertDescription>
                </Alert>
              )}

              <Button type="submit" className="w-full" disabled={isLoading}>
                {isLoading ? (
                  <>
                    <Loader2 className="ml-2 h-4 w-4 animate-spin" />
                    جاري التحقق...
                  </>
                ) : (
                  'استخدام الرمز الاحتياطي'
                )}
              </Button>
            </form>
          </TabsContent>
        </Tabs>

        {onCancel && (
          <div className="mt-4 text-center">
            <Button variant="ghost" onClick={onCancel}>
              إلغاء
            </Button>
          </div>
        )}
      </CardContent>
    </Card>
  )
}