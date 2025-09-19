'use client'

import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { Avatar, AvatarFallback } from '@/components/ui/avatar'
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger } from '@/components/ui/dropdown-menu'
import { MoreHorizontal, DollarSign, Calendar, Edit, Trash2, Users, Repeat } from 'lucide-react'

interface Expense {
  id: string
  title: string
  description?: string
  amount: number
  currency: string
  date: string
  category?: string
  isRecurring: boolean
  recurringType?: 'DAILY' | 'WEEKLY' | 'MONTHLY'
  paidByUser?: {
    id: string
    name: string
  }
  participants: Array<{
    id: string
    userId: string
    amountPaid: number
    user: {
      id: string
      name: string
    }
  }>
  splits: Array<{
    id: string
    userId: string
    amountOwed: number
    percentage?: number
    splitType: 'EQUAL' | 'UNEQUAL' | 'PERCENTAGE'
    user: {
      id: string
      name: string
    }
  }>
}

interface ExpenseCardProps {
  expense: Expense
  onUpdated: (expense: Expense) => void
  onDeleted: (expenseId: string) => void
}

export default function ExpenseCard({ expense, onUpdated, onDeleted }: ExpenseCardProps) {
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

  const getRecurringText = (type?: 'DAILY' | 'WEEKLY' | 'MONTHLY') => {
    switch (type) {
      case 'DAILY': return 'يومي'
      case 'WEEKLY': return 'أسبوعي'
      case 'MONTHLY': return 'شهري'
      default: return ''
    }
  }

  const getSplitTypeText = (type: 'EQUAL' | 'UNEQUAL' | 'PERCENTAGE') => {
    switch (type) {
      case 'EQUAL': return 'تساوي'
      case 'UNEQUAL': return 'غير متساوي'
      case 'PERCENTAGE': return 'نسبة مئوية'
      default: return ''
    }
  }

  const handleEdit = () => {
    // Open edit modal
    console.log('Edit expense:', expense.id)
  }

  const handleDelete = () => {
    if (confirm('هل أنت متأكد من حذف هذا المصروف؟')) {
      onDeleted(expense.id)
    }
  }

  return (
    <Card className="hover:shadow-md transition-shadow">
      <CardHeader className="pb-3">
        <div className="flex justify-between items-start">
          <div className="flex-1">
            <CardTitle className="text-lg mb-1 flex items-center gap-2">
              {expense.title}
              {expense.isRecurring && (
                <Badge variant="outline" className="text-xs">
                  <Repeat className="h-3 w-3 ml-1" />
                  {getRecurringText(expense.recurringType)}
                </Badge>
              )}
            </CardTitle>
            {expense.description && (
              <p className="text-sm text-gray-600 line-clamp-2">{expense.description}</p>
            )}
          </div>
          <DropdownMenu>
            <DropdownMenuTrigger asChild>
              <Button variant="ghost" size="sm" className="h-8 w-8 p-0">
                <MoreHorizontal className="h-4 w-4" />
              </Button>
            </DropdownMenuTrigger>
            <DropdownMenuContent align="end">
              <DropdownMenuItem onClick={handleEdit}>
                <Edit className="ml-2 h-4 w-4" />
                تعديل المصروف
              </DropdownMenuItem>
              <DropdownMenuItem onClick={handleDelete} className="text-red-600">
                <Trash2 className="ml-2 h-4 w-4" />
                حذف المصروف
              </DropdownMenuItem>
            </DropdownMenuContent>
          </DropdownMenu>
        </div>
      </CardHeader>
      
      <CardContent className="pt-0">
        <div className="space-y-3">
          {/* Amount */}
          <div className="flex items-center justify-between">
            <span className="text-2xl font-bold text-green-600">
              {expense.amount.toLocaleString()} {expense.currency}
            </span>
            {expense.category && (
              <Badge variant="secondary">{expense.category}</Badge>
            )}
          </div>

          {/* Date */}
          <div className="flex items-center gap-1 text-sm text-gray-500">
            <Calendar className="h-4 w-4" />
            <span>{formatDate(expense.date)}</span>
          </div>

          {/* Paid by */}
          {expense.paidByUser && (
            <div className="flex items-center gap-2">
              <Avatar className="h-6 w-6">
                <AvatarFallback className="text-xs">
                  {getInitials(expense.paidByUser.name)}
                </AvatarFallback>
              </Avatar>
              <span className="text-sm text-gray-600">
                دفع بواسطة {expense.paidByUser.name}
              </span>
            </div>
          )}

          {/* Split info */}
          {expense.splits.length > 0 && (
            <div className="space-y-2">
              <div className="flex items-center gap-1 text-sm font-medium">
                <Users className="h-4 w-4" />
                <span>التقسيم ({getSplitTypeText(expense.splits[0].splitType)})</span>
              </div>
              <div className="space-y-1">
                {expense.splits.slice(0, 3).map(split => (
                  <div key={split.id} className="flex justify-between text-xs">
                    <span>{split.user.name}</span>
                    <span>{split.amountOwed.toLocaleString()} {expense.currency}</span>
                  </div>
                ))}
                {expense.splits.length > 3 && (
                  <p className="text-xs text-gray-500">
                    +{expense.splits.length - 3} آخرون
                  </p>
                )}
              </div>
            </div>
          )}

          {/* Participants */}
          {expense.participants.length > 1 && (
            <div className="flex items-center gap-1 text-sm text-gray-500">
              <Users className="h-4 w-4" />
              <span>{expense.participants.length} دافع</span>
            </div>
          )}
        </div>
      </CardContent>
    </Card>
  )
}