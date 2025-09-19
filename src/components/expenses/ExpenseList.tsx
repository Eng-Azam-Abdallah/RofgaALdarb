'use client'

import { useState, useEffect } from 'react'
import { Button } from '@/components/ui/button'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { Badge } from '@/components/ui/badge'
import { Avatar, AvatarFallback } from '@/components/ui/avatar'
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table'
import { Plus, Edit, Trash2, Users, DollarSign, Calendar } from 'lucide-react'
import CreateExpenseModal from './CreateExpenseModal'
import ExpenseCard from './ExpenseCard'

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

interface ExpenseListProps {
  groupId: string
  groupName: string
  groupCurrency: string
}

export default function ExpenseList({ groupId, groupName, groupCurrency }: ExpenseListProps) {
  const [expenses, setExpenses] = useState<Expense[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const [showCreateModal, setShowCreateModal] = useState(false)
  const [viewMode, setViewMode] = useState<'cards' | 'table'>('cards')

  const fetchExpenses = async () => {
    try {
      setLoading(true)
      const response = await fetch(`/api/expenses?groupId=${groupId}`, {
        headers: {
          'Authorization': `Bearer ${localStorage.getItem('authToken')}`,
          'x-session-token': localStorage.getItem('sessionToken') || '',
        }
      })

      if (!response.ok) {
        throw new Error('فشل في جلب المصاريف')
      }

      const data = await response.json()
      setExpenses(data)
    } catch (err) {
      setError(err instanceof Error ? err.message : 'حدث خطأ غير معروف')
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    fetchExpenses()
  }, [groupId])

  const handleExpenseCreated = (newExpense: Expense) => {
    setExpenses(prev => [newExpense, ...prev])
    setShowCreateModal(false)
  }

  const handleExpenseUpdated = (updatedExpense: Expense) => {
    setExpenses(prev => prev.map(expense => 
      expense.id === updatedExpense.id ? updatedExpense : expense
    ))
  }

  const handleExpenseDeleted = (expenseId: string) => {
    setExpenses(prev => prev.filter(expense => expense.id !== expenseId))
  }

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

  const getTotalAmount = () => {
    return expenses.reduce((sum, expense) => sum + expense.amount, 0)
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
          <h2 className="text-2xl font-bold">مصاريف {groupName}</h2>
          <p className="text-gray-600">إدارة المصاريف المشتركة</p>
        </div>
        <div className="flex gap-2">
          <Button
            variant="outline"
            onClick={() => setViewMode(viewMode === 'cards' ? 'table' : 'cards')}
          >
            {viewMode === 'cards' ? 'جدول' : 'بطاقات'}
          </Button>
          <Button onClick={() => setShowCreateModal(true)}>
            <Plus className="ml-2 h-4 w-4" />
            مصروف جديد
          </Button>
        </div>
      </div>

      {/* Summary */}
      <Card>
        <CardHeader>
          <CardTitle className="text-lg">ملخص المصاريف</CardTitle>
        </CardHeader>
        <CardContent>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            <div className="text-center">
              <p className="text-2xl font-bold">{expenses.length}</p>
              <p className="text-sm text-gray-600">إجمالي المصاريف</p>
            </div>
            <div className="text-center">
              <p className="text-2xl font-bold">{getTotalAmount().toLocaleString()}</p>
              <p className="text-sm text-gray-600">{groupCurrency}</p>
            </div>
            <div className="text-center">
              <p className="text-2xl font-bold">
                {expenses.length > 0 ? (getTotalAmount() / expenses.length).toLocaleString() : 0}
              </p>
              <p className="text-sm text-gray-600">متوسط المصروف</p>
            </div>
          </div>
        </CardContent>
      </Card>

      {expenses.length === 0 ? (
        <Card>
          <CardContent className="pt-6 text-center">
            <div className="space-y-4">
              <div className="w-16 h-16 bg-gray-100 rounded-full flex items-center justify-center mx-auto">
                <DollarSign className="h-8 w-8 text-gray-400" />
              </div>
              <div>
                <h3 className="text-lg font-medium">لا توجد مصاريف بعد</h3>
                <p className="text-gray-600">ابدأ بإضافة أول مصروف للمجموعة</p>
              </div>
              <Button onClick={() => setShowCreateModal(true)}>
                <Plus className="ml-2 h-4 w-4" />
                إضافة أول مصروف
              </Button>
            </div>
          </CardContent>
        </Card>
      ) : viewMode === 'cards' ? (
        <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
          {expenses.map(expense => (
            <ExpenseCard
              key={expense.id}
              expense={expense}
              onUpdated={handleExpenseUpdated}
              onDeleted={handleExpenseDeleted}
            />
          ))}
        </div>
      ) : (
        <Card>
          <CardContent className="p-0">
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>المصروف</TableHead>
                  <TableHead>المبلغ</TableHead>
                  <TableHead>دفع بواسطة</TableHead>
                  <TableHead>التاريخ</TableHead>
                  <TableHead>الإجراءات</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {expenses.map(expense => (
                  <TableRow key={expense.id}>
                    <TableCell>
                      <div>
                        <p className="font-medium">{expense.title}</p>
                        {expense.description && (
                          <p className="text-sm text-gray-600">{expense.description}</p>
                        )}
                      </div>
                    </TableCell>
                    <TableCell>
                      <span className="font-medium">{expense.amount.toLocaleString()} {expense.currency}</span>
                    </TableCell>
                    <TableCell>
                      <div className="flex items-center gap-2">
                        <Avatar className="h-6 w-6">
                          <AvatarFallback className="text-xs">
                            {expense.paidByUser ? getInitials(expense.paidByUser.name) : '?'}
                          </AvatarFallback>
                        </Avatar>
                        <span className="text-sm">{expense.paidByUser?.name || 'غير معروف'}</span>
                      </div>
                    </TableCell>
                    <TableCell>
                      <span className="text-sm">{formatDate(expense.date)}</span>
                    </TableCell>
                    <TableCell>
                      <div className="flex gap-1">
                        <Button variant="ghost" size="sm">
                          <Edit className="h-4 w-4" />
                        </Button>
                        <Button variant="ghost" size="sm">
                          <Trash2 className="h-4 w-4" />
                        </Button>
                      </div>
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </CardContent>
        </Card>
      )}

      <CreateExpenseModal
        open={showCreateModal}
        onOpenChange={setShowCreateModal}
        onExpenseCreated={handleExpenseCreated}
        groupId={groupId}
        groupCurrency={groupCurrency}
      />
    </div>
  )
}