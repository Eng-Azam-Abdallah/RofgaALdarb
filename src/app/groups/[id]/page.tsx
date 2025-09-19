'use client'

import { useState, useEffect } from 'react'
import { useParams, useRouter } from 'next/navigation'
import ExpenseList from '@/components/expenses/ExpenseList'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import { Badge } from '@/components/ui/badge'
import { Avatar, AvatarFallback } from '@/components/ui/avatar'
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs'
import { ArrowLeft, Users, DollarSign, Calendar, Settings } from 'lucide-react'

interface Group {
  id: string
  name: string
  description?: string
  currency: string
  isActive: boolean
  isArchived: boolean
  createdAt: string
  updatedAt: string
  creator: {
    id: string
    name: string
    email: string
  }
  members: Array<{
    id: string
    role: 'ADMIN' | 'MEMBER'
    user: {
      id: string
      name: string
      email: string
    }
  }>
  _count: {
    members: number
    expenses: number
  }
}

export default function GroupPage() {
  const params = useParams()
  const router = useRouter()
  const groupId = params.id as string
  const [group, setGroup] = useState<Group | null>(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)

  const fetchGroup = async () => {
    try {
      setLoading(true)
      const response = await fetch(`/api/groups/${groupId}`, {
        headers: {
          'Authorization': `Bearer ${localStorage.getItem('authToken')}`,
          'x-session-token': localStorage.getItem('sessionToken') || '',
        }
      })

      if (!response.ok) {
        throw new Error('فشل في جلب بيانات المجموعة')
      }

      const data = await response.json()
      setGroup(data)
    } catch (err) {
      setError(err instanceof Error ? err.message : 'حدث خطأ غير معروف')
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    fetchGroup()
  }, [groupId])

  const getInitials = (name: string) => {
    return name.split(' ').map(n => n[0]).join('').toUpperCase()
  }

  const formatDate = (dateString: string) => {
    return new Date(dateString).toLocaleDateString('ar-SA', {
      year: 'numeric',
      month: 'short',
      day: 'numeric'
    })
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

  if (error) {
    return (
      <div className="min-h-screen bg-gray-50 flex items-center justify-center">
        <Card>
          <CardContent className="pt-6">
            <p className="text-red-600 text-center">{error}</p>
            <Button onClick={() => router.back()} className="mt-4">
              العودة
            </Button>
          </CardContent>
        </Card>
      </div>
    )
  }

  if (!group) {
    return null
  }

  const userMembership = group.members.find(m => m.user.id === 'current-user-id') // This should come from auth context
  const isAdmin = userMembership?.role === 'ADMIN'

  return (
    <div className="min-h-screen bg-gray-50">
      {/* Header */}
      <header className="bg-white shadow-sm border-b">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex items-center h-16">
            <Button variant="ghost" onClick={() => router.back()} className="mr-4">
              <ArrowLeft className="h-4 w-4 ml-2" />
              العودة
            </Button>
            
            <div className="flex-1">
              <h1 className="text-2xl font-bold text-gray-900">{group.name}</h1>
              {group.description && (
                <p className="text-gray-600 text-sm">{group.description}</p>
              )}
            </div>
            
            <div className="flex items-center gap-4">
              <Badge variant="outline">{group.currency}</Badge>
              {isAdmin && (
                <Badge variant="default">مسؤول</Badge>
              )}
              <Button variant="outline" size="sm">
                <Settings className="h-4 w-4 ml-2" />
                إعدادات
              </Button>
            </div>
          </div>
        </div>
      </header>

      {/* Main Content */}
      <main className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        <div className="grid grid-cols-1 lg:grid-cols-4 gap-8">
          {/* Sidebar */}
          <div className="lg:col-span-1">
            <div className="space-y-6">
              {/* Group Info */}
              <Card>
                <CardHeader>
                  <CardTitle className="text-lg">معلومات المجموعة</CardTitle>
                </CardHeader>
                <CardContent className="space-y-4">
                  <div className="flex items-center gap-3">
                    <div className="w-3 h-3 bg-green-500 rounded-full"></div>
                    <span className="text-sm">نشطة</span>
                  </div>
                  
                  <div className="flex items-center gap-2 text-sm">
                    <Calendar className="h-4 w-4 text-gray-500" />
                    <span>أنشئت: {formatDate(group.createdAt)}</span>
                  </div>
                  
                  <div className="flex items-center gap-2 text-sm">
                    <Users className="h-4 w-4 text-gray-500" />
                    <span>{group._count.members} أعضاء</span>
                  </div>
                  
                  <div className="flex items-center gap-2 text-sm">
                    <DollarSign className="h-4 w-4 text-gray-500" />
                    <span>{group._count.expenses} مصاريف</span>
                  </div>
                  
                  <div className="pt-2">
                    <p className="text-sm text-gray-600">أنشأها:</p>
                    <div className="flex items-center gap-2 mt-1">
                      <Avatar className="h-6 w-6">
                        <AvatarFallback className="text-xs">
                          {getInitials(group.creator.name)}
                        </AvatarFallback>
                      </Avatar>
                      <span className="text-sm font-medium">{group.creator.name}</span>
                    </div>
                  </div>
                </CardContent>
              </Card>

              {/* Members */}
              <Card>
                <CardHeader>
                  <CardTitle className="text-lg">الأعضاء</CardTitle>
                </CardHeader>
                <CardContent className="space-y-3">
                  {group.members.map(member => (
                    <div key={member.id} className="flex items-center justify-between">
                      <div className="flex items-center gap-2">
                        <Avatar className="h-8 w-8">
                          <AvatarFallback className="text-xs">
                            {getInitials(member.user.name)}
                          </AvatarFallback>
                        </Avatar>
                        <div>
                          <p className="text-sm font-medium">{member.user.name}</p>
                          <p className="text-xs text-gray-500">{member.user.email}</p>
                        </div>
                      </div>
                      <Badge 
                        variant={member.role === 'ADMIN' ? 'default' : 'secondary'}
                        className="text-xs"
                      >
                        {member.role === 'ADMIN' ? 'مسؤول' : 'عضو'}
                      </Badge>
                    </div>
                  ))}
                </CardContent>
              </Card>
            </div>
          </div>

          {/* Main Content Area */}
          <div className="lg:col-span-3">
            <Tabs defaultValue="expenses" className="space-y-6">
              <TabsList>
                <TabsTrigger value="expenses">المصاريف</TabsTrigger>
                <TabsTrigger value="balances">الأرصدة</TabsTrigger>
                <TabsTrigger value="activity">النشاط</TabsTrigger>
              </TabsList>
              
              <TabsContent value="expenses">
                <ExpenseList
                  groupId={group.id}
                  groupName={group.name}
                  groupCurrency={group.currency}
                />
              </TabsContent>
              
              <TabsContent value="balances">
                <Card>
                  <CardContent className="pt-6">
                    <p className="text-center text-gray-500">قيد التطوير</p>
                  </CardContent>
                </Card>
              </TabsContent>
              
              <TabsContent value="activity">
                <Card>
                  <CardContent className="pt-6">
                    <p className="text-center text-gray-500">قيد التطوير</p>
                  </CardContent>
                </Card>
              </TabsContent>
            </Tabs>
          </div>
        </div>
      </main>
    </div>
  )
}