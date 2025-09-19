'use client'

import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { Avatar, AvatarFallback } from '@/components/ui/avatar'
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger } from '@/components/ui/dropdown-menu'
import { MoreHorizontal, Users, DollarSign, Calendar, Edit, Trash2, Settings } from 'lucide-react'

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

interface GroupCardProps {
  group: Group
  onUpdated: (group: Group) => void
  onDeleted: (groupId: string) => void
}

export default function GroupCard({ group, onUpdated, onDeleted }: GroupCardProps) {
  const userMembership = group.members.find(m => m.user.id === 'current-user-id') // This should come from auth context
  const isAdmin = userMembership?.role === 'ADMIN'

  const formatDate = (dateString: string) => {
    return new Date(dateString).toLocaleDateString('ar-SA', {
      year: 'numeric',
      month: 'short',
      day: 'numeric'
    })
  }

  const getInitials = (name: string) => {
    return name.split(' ').map(n => n[0]).join('').toUpperCase()
  }

  const handleViewGroup = () => {
    // Navigate to group details page
    window.location.href = `/groups/${group.id}`
  }

  return (
    <Card className="hover:shadow-md transition-shadow cursor-pointer" onClick={handleViewGroup}>
      <CardHeader className="pb-3">
        <div className="flex justify-between items-start">
          <div className="flex-1">
            <CardTitle className="text-lg mb-1">{group.name}</CardTitle>
            {group.description && (
              <p className="text-sm text-gray-600 line-clamp-2">{group.description}</p>
            )}
          </div>
          <DropdownMenu>
            <DropdownMenuTrigger asChild>
              <Button variant="ghost" size="sm" className="h-8 w-8 p-0">
                <MoreHorizontal className="h-4 w-4" />
              </Button>
            </DropdownMenuTrigger>
            <DropdownMenuContent align="end">
              <DropdownMenuItem onClick={(e) => { e.stopPropagation(); handleViewGroup(); }}>
                <Users className="ml-2 h-4 w-4" />
                عرض التفاصيل
              </DropdownMenuItem>
              {isAdmin && (
                <>
                  <DropdownMenuItem onClick={(e) => { e.stopPropagation(); }}>
                    <Edit className="ml-2 h-4 w-4" />
                    تعديل المجموعة
                  </DropdownMenuItem>
                  <DropdownMenuItem onClick={(e) => { e.stopPropagation(); }}>
                    <Settings className="ml-2 h-4 w-4" />
                    الإعدادات
                  </DropdownMenuItem>
                  <DropdownMenuItem 
                    onClick={(e) => { 
                      e.stopPropagation(); 
                      if (confirm('هل أنت متأكد من أرشفة هذه المجموعة؟')) {
                        onDeleted(group.id);
                      }
                    }}
                    className="text-red-600"
                  >
                    <Trash2 className="ml-2 h-4 w-4" />
                    أرشفة المجموعة
                  </DropdownMenuItem>
                </>
              )}
            </DropdownMenuContent>
          </DropdownMenu>
        </div>
      </CardHeader>
      
      <CardContent className="pt-0">
        <div className="space-y-3">
          {/* Stats */}
          <div className="flex justify-between text-sm">
            <div className="flex items-center gap-1">
              <Users className="h-4 w-4 text-gray-500" />
              <span>{group._count.members} أعضاء</span>
            </div>
            <div className="flex items-center gap-1">
              <DollarSign className="h-4 w-4 text-gray-500" />
              <span>{group._count.expenses} مصاريف</span>
            </div>
          </div>

          {/* Currency */}
          <div className="flex items-center gap-2">
            <Badge variant="secondary">{group.currency}</Badge>
            {isAdmin && (
              <Badge variant="outline">مسؤول</Badge>
            )}
          </div>

          {/* Creator */}
          <div className="flex items-center gap-2">
            <Avatar className="h-6 w-6">
              <AvatarFallback className="text-xs">
                {getInitials(group.creator.name)}
              </AvatarFallback>
            </Avatar>
            <span className="text-sm text-gray-600">
              أنشأها {group.creator.name}
            </span>
          </div>

          {/* Last Activity */}
          <div className="flex items-center gap-1 text-xs text-gray-500">
            <Calendar className="h-3 w-3" />
            <span>آخر نشاط: {formatDate(group.updatedAt)}</span>
          </div>
        </div>
      </CardContent>
    </Card>
  )
}