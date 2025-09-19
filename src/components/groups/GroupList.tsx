'use client'

import { useState, useEffect } from 'react'
import { Button } from '@/components/ui/button'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { Badge } from '@/components/ui/badge'
import { Avatar, AvatarFallback } from '@/components/ui/avatar'
import { Plus, Users, DollarSign, Calendar } from 'lucide-react'
import CreateGroupModal from './CreateGroupModal'
import GroupCard from './GroupCard'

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

export default function GroupList() {
  const [groups, setGroups] = useState<Group[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const [showCreateModal, setShowCreateModal] = useState(false)

  const fetchGroups = async () => {
    try {
      setLoading(true)
      const response = await fetch('/api/groups', {
        headers: {
          'Authorization': `Bearer ${localStorage.getItem('authToken')}`,
          'x-session-token': localStorage.getItem('sessionToken') || '',
        }
      })

      if (!response.ok) {
        throw new Error('فشل في جلب المجموعات')
      }

      const data = await response.json()
      setGroups(data)
    } catch (err) {
      setError(err instanceof Error ? err.message : 'حدث خطأ غير معروف')
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    fetchGroups()
  }, [])

  const handleGroupCreated = (newGroup: Group) => {
    setGroups(prev => [newGroup, ...prev])
    setShowCreateModal(false)
  }

  const handleGroupUpdated = (updatedGroup: Group) => {
    setGroups(prev => prev.map(group => 
      group.id === updatedGroup.id ? updatedGroup : group
    ))
  }

  const handleGroupDeleted = (groupId: string) => {
    setGroups(prev => prev.filter(group => group.id !== groupId))
  }

  if (loading) {
    return (
      <div className="space-y-4">
        {[1, 2, 3].map(i => (
          <Card key={i} className="animate-pulse">
            <CardHeader>
              <div className="h-4 bg-gray-200 rounded w-1/3"></div>
            </CardHeader>
            <CardContent>
              <div className="h-3 bg-gray-200 rounded w-2/3"></div>
            </CardContent>
          </Card>
        ))}
      </div>
    )
  }

  if (error) {
    return (
      <Card>
        <CardContent className="pt-6">
          <p className="text-red-600 text-center">{error}</p>
        </CardContent>
      </Card>
    )
  }

  return (
    <div className="space-y-6">
      <div className="flex justify-between items-center">
        <div>
          <h2 className="text-2xl font-bold">مجموعاتي</h2>
          <p className="text-gray-600">إدارة مجموعات المصاريف المشتركة</p>
        </div>
        <Button onClick={() => setShowCreateModal(true)}>
          <Plus className="ml-2 h-4 w-4" />
          مجموعة جديدة
        </Button>
      </div>

      {groups.length === 0 ? (
        <Card>
          <CardContent className="pt-6 text-center">
            <div className="space-y-4">
              <div className="w-16 h-16 bg-gray-100 rounded-full flex items-center justify-center mx-auto">
                <Users className="h-8 w-8 text-gray-400" />
              </div>
              <div>
                <h3 className="text-lg font-medium">لا توجد مجموعات بعد</h3>
                <p className="text-gray-600">ابدأ بإنشاء مجموعة جديدة لتتبع المصاريف المشتركة</p>
              </div>
              <Button onClick={() => setShowCreateModal(true)}>
                <Plus className="ml-2 h-4 w-4" />
                إنشاء المجموعة الأولى
              </Button>
            </div>
          </CardContent>
        </Card>
      ) : (
        <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
          {groups.map(group => (
            <GroupCard
              key={group.id}
              group={group}
              onUpdated={handleGroupUpdated}
              onDeleted={handleGroupDeleted}
            />
          ))}
        </div>
      )}

      <CreateGroupModal
        open={showCreateModal}
        onOpenChange={setShowCreateModal}
        onGroupCreated={handleGroupCreated}
      />
    </div>
  )
}