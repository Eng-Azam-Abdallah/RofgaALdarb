'use client'

import { useState } from 'react'
import RegisterForm from '@/components/auth/RegisterForm'
import LoginForm from '@/components/auth/LoginForm'
import TwoFactorForm from '@/components/auth/TwoFactorForm'
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'

export default function Home() {
  const [currentView, setCurrentView] = useState<'auth' | '2fa'>('auth')
  const [twoFactorUserId, setTwoFactorUserId] = useState<string | null>(null)

  const handleRequire2FA = (userId: string) => {
    setTwoFactorUserId(userId)
    setCurrentView('2fa')
  }

  const handleAuthSuccess = (user: any) => {
    // Redirect to dashboard
    window.location.href = '/dashboard'
  }

  const handleBackToAuth = () => {
    setCurrentView('auth')
    setTwoFactorUserId(null)
  }

  return (
    <div className="min-h-screen bg-gradient-to-br from-blue-50 to-indigo-100 flex items-center justify-center p-4">
      <div className="w-full max-w-md">
        {/* Logo and Branding */}
        <div className="text-center mb-8">
          <div className="relative w-24 h-24 mx-auto mb-4">
            <img
              src="/logo.svg"
              alt="رفقاء الدرب"
              className="w-full h-full object-contain"
            />
          </div>
          <h1 className="text-3xl font-bold text-gray-900 mb-2">رفقاء الدرب</h1>
          <p className="text-gray-600">نظام إدارة المصاريف المشتركة بذكاء وثقة</p>
        </div>

        {/* Authentication Forms */}
        {currentView === 'auth' ? (
          <Tabs defaultValue="login" className="w-full">
            <TabsList className="grid w-full grid-cols-2">
              <TabsTrigger value="login">تسجيل الدخول</TabsTrigger>
              <TabsTrigger value="register">إنشاء حساب</TabsTrigger>
            </TabsList>
            
            <TabsContent value="login" className="mt-6">
              <LoginForm 
                onSuccess={handleAuthSuccess}
                onRequire2FA={handleRequire2FA}
              />
            </TabsContent>
            
            <TabsContent value="register" className="mt-6">
              <RegisterForm />
            </TabsContent>
          </Tabs>
        ) : twoFactorUserId ? (
          <TwoFactorForm 
            userId={twoFactorUserId}
            onSuccess={handleAuthSuccess}
            onCancel={handleBackToAuth}
          />
        ) : null}

        {/* Features Overview */}
        <Card className="mt-8">
          <CardHeader>
            <CardTitle className="text-lg">مميزات "رفقاء الدرب"</CardTitle>
          </CardHeader>
          <CardContent className="space-y-3">
            <div className="flex items-start gap-3">
              <div className="w-2 h-2 bg-blue-600 rounded-full mt-2 flex-shrink-0"></div>
              <div>
                <h4 className="font-medium">تتبع المصاريف المشتركة</h4>
                <p className="text-sm text-gray-600">سجل وتقسيم المصاريف بسهولة بين الأصدقاء والعائلة</p>
              </div>
            </div>
            <div className="flex items-start gap-3">
              <div className="w-2 h-2 bg-blue-600 rounded-full mt-2 flex-shrink-0"></div>
              <div>
                <h4 className="font-medium">أمان عالي</h4>
                <p className="text-sm text-gray-600">مصادقة ثنائية وحماية متقدمة لبياناتك المالية</p>
              </div>
            </div>
            <div className="flex items-start gap-3">
              <div className="w-2 h-2 bg-blue-600 rounded-full mt-2 flex-shrink-0"></div>
              <div>
                <h4 className="font-medium">واجهة سهلة الاستخدام</h4>
                <p className="text-sm text-gray-600">تصميم عربي متكامل مع دعم كامل للغة العربية</p>
              </div>
            </div>
            <div className="flex items-start gap-3">
              <div className="w-2 h-2 bg-blue-600 rounded-full mt-2 flex-shrink-0"></div>
              <div>
                <h4 className="font-medium">تقارير مفصلة</h4>
                <p className="text-sm text-gray-600">لوحة تحكم شاملة لتتبع الديون والمصاريف</p>
              </div>
            </div>
          </CardContent>
        </Card>
      </div>
    </div>
  )
}