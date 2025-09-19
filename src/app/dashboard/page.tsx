'use client'

import { useState, useEffect } from 'react'
import GroupList from '@/components/groups/GroupList'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import { Avatar, AvatarFallback } from '@/components/ui/avatar'
import { Badge } from '@/components/ui/badge'
import { LogOut, Settings, Bell } from 'lucide-react'

interface User {
  id: string
  name: string
  email: string
  twoFactorEnabled: boolean
}

export default function Dashboard() {
  const [user, setUser] = useState<User | null>(null)
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    // Check if user is authenticated
    const authToken = localStorage.getItem('authToken')
    if (!authToken) {
      // Redirect to home page
      window.location.href = '/'
      return
    }

    // In a real app, you would fetch user data from an API
    // For now, we'll use dummy data
    setUser({
      id: '1',
      name: 'عزام محمد',
      email: 'azzam@example.com',
      twoFactorEnabled: false,
    })
    setLoading(false)
  }, [])

  const handleLogout = () => {
    // Clear tokens
    localStorage.removeItem('authToken')
    localStorage.removeItem('sessionToken')
    
    // Redirect to home page
    window.location.href = '/'
  }

  const getInitials = (name: string) => {
    return name.split(' ').map(n => n[0]).join('').toUpperCase()
  }

  if (loading) {
    return (
      <div className="min-h-screen bg-gray-50 flex items-center justify-center">
        <div className="text-center">
          <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-600 mx-auto"></div>
          <p className="mt-4 text-gray-600">جاري التحميل...</p>
        </div>
      </div>
    )
  }

  if (!user) {
    return null
  }

  return (
    <div className="min-h-screen bg-gray-50">
      {/* Header */}
      <header className="bg-white shadow-sm border-b">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex justify-between items-center h-16">
            <div className="flex items-center">
              <h1 className="text-2xl font-bold text-gray-900">رفقاء الدرب</h1>
            </div>
            
            <div className="flex items-center gap-4">
              <Button variant="ghost" size="sm">
                <Bell className="h-4 w-4 ml-2" />
                الإشعارات
              </Button>
              
              <div className="flex items-center gap-3">
                <div className="text-right">
                  <p className="text-sm font-medium text-gray-900">{user.name}</p>
                  <p className="text-xs text-gray-500">{user.email}</p>
                </div>
                <Avatar className="h-8 w-8">
                  <AvatarFallback>{getInitials(user.name)}</AvatarFallback>
                </Avatar>
              </div>
              
              <Button variant="ghost" size="sm" onClick={handleLogout}>
                <LogOut className="h-4 w-4 ml-2" />
                خروج
              </Button>
            </div>
          </div>
        </div>
      </header>

      {/* Main Content */}
      <main className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        <div className="mb-8">
          <h2 className="text-3xl font-bold text-gray-900">مرحباً بك، {user.name}</h2>
          <p className="text-gray-600 mt-2">إدارة مجموعاتك والمصاريف المشتركة</p>
        </div>

        {/* Quick Stats */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-6 mb-8">
          <Card>
            <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
              <CardTitle className="text-sm font-medium">المجموعات النشطة</CardTitle>
              <div className="h-4 w-4 text-muted-foreground">👥</div>
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold">3</div>
              <p className="text-xs text-muted-foreground">مجموعات</p>
            </CardContent>
          </Card>
          
          <Card>
            <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
              <CardTitle className="text-sm font-medium">إجمالي المصاريف</CardTitle>
              <div className="h-4 w-4 text-muted-foreground">💰</div>
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold">12,450</div>
              <p className="text-xs text-muted-foreground">ريال يمني</p>
            </CardContent>
          </Card>
          
          <Card>
            <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
              <CardTitle className="text-sm font-medium">هذا الشهر</CardTitle>
              <div className="h-4 w-4 text-muted-foreground">📅</div>
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold">2,850</div>
              <p className="text-xs text-muted-foreground">ريال يمني</p>
            </CardContent>
          </Card>
        </div>

        {/* Security Status */}
        <Card className="mb-8">
          <CardHeader>
            <CardTitle className="text-lg">حماية الحساب</CardTitle>
            <CardDescription>
              تأكد من أن حسابك محمي بأحدث وسائل الأمان
            </CardDescription>
          </CardHeader>
          <CardContent>
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-3">
                <div className={`w-3 h-3 rounded-full ${user.twoFactorEnabled ? 'bg-green-500' : 'bg-red-500'}`}></div>
                <span>المصادقة الثنائية</span>
              </div>
              <Badge variant={user.twoFactorEnabled ? 'default' : 'secondary'}>
                {user.twoFactorEnabled ? 'مفعّلة' : 'غير مفعّلة'}
              </Badge>
            </div>
            {!user.twoFactorEnabled && (
              <Button variant="outline" size="sm" className="mt-3">
                <Settings className="h-4 w-4 ml-2" />
                تفعيل المصادقة الثنائية
              </Button>
            )}
          </CardContent>
        </Card>

        {/* Groups List */}
        <GroupList />
      </main>
    </div>
  )
}