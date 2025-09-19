'use client'

import { useState, useEffect } from 'react'
import { useForm, useFieldArray } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import { z } from 'zod'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Textarea } from '@/components/ui/textarea'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select'
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from '@/components/ui/dialog'
import { Alert, AlertDescription } from '@/components/ui/alert'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs'
import { Badge } from '@/components/ui/badge'
import { RadioGroup, RadioGroupItem } from '@/components/ui/radio-group'
import { Loader2, Plus, Trash2, Users, Divide } from 'lucide-react'

const createExpenseSchema = z.object({
  title: z.string().min(1, 'عنوان المصروف مطلوب'),
  description: z.string().optional(),
  amount: z.number().positive('المبلغ يجب أن يكون رقماً موجباً'),
  currency: z.string().min(1, 'العملة مطلوبة'),
  date: z.string().min(1, 'التاريخ مطلوب'),
  categoryId: z.string().optional(),
  isRecurring: z.boolean().default(false),
  recurringType: z.enum(['DAILY', 'WEEKLY', 'MONTHLY']).optional(),
  recurringEnd: z.string().optional(),
  splitType: z.enum(['EQUAL', 'UNEQUAL', 'PERCENTAGE']).default('EQUAL'),
  participants: z.array(z.object({
    userId: z.string(),
    amountPaid: z.number().min(0),
  })).optional(),
  splits: z.array(z.object({
    userId: z.string(),
    amountOwed: z.number().min(0),
    percentage: z.number().min(0).max(100).optional(),
  })).optional(),
})

type CreateExpenseFormData = z.infer<typeof createExpenseSchema>

interface GroupMember {
  id: string
  user: {
    id: string
    name: string
    email: string
  }
  role: 'ADMIN' | 'MEMBER'
}

interface CreateExpenseModalProps {
  open: boolean
  onOpenChange: (open: boolean) => void
  onExpenseCreated: (expense: any) => void
  groupId: string
  groupCurrency: string
}

const categories = [
  'طعام وشراب',
  'مواصلات',
  'سكن',
  'تسوق',
  'ترفيه',
  'صحة',
  'تعليم',
  'فواتير',
  'أخرى',
]

const recurringTypes = [
  { value: 'DAILY', label: 'يومي' },
  { value: 'WEEKLY', label: 'أسبوعي' },
  { value: 'MONTHLY', label: 'شهري' },
]

export default function CreateExpenseModal({ 
  open, 
  onOpenChange, 
  onExpenseCreated, 
  groupId, 
  groupCurrency 
}: CreateExpenseModalProps) {
  const [isLoading, setIsLoading] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [groupMembers, setGroupMembers] = useState<GroupMember[]>([])
  const [splitType, setSplitType] = useState<'EQUAL' | 'UNEQUAL' | 'PERCENTAGE'>('EQUAL')
  const [totalSplitAmount, setTotalSplitAmount] = useState(0)

  const {
    register,
    handleSubmit,
    control,
    watch,
    setValue,
    formState: { errors },
    reset,
  } = useForm<CreateExpenseFormData>({
    resolver: zodResolver(createExpenseSchema),
    defaultValues: {
      currency: groupCurrency,
      date: new Date().toISOString().split('T')[0],
      splitType: 'EQUAL',
      participants: [],
      splits: [],
    }
  })

  const {
    fields: participantFields,
    append: appendParticipant,
    remove: removeParticipant,
  } = useFieldArray({
    control,
    name: 'participants',
  })

  const {
    fields: splitFields,
    append: appendSplit,
    remove: removeSplit,
  } = useFieldArray({
    control,
    name: 'splits',
  })

  const amount = watch('amount')
  const isRecurring = watch('isRecurring')

  useEffect(() => {
    const fetchGroupMembers = async () => {
      try {
        const response = await fetch(`/api/groups/${groupId}`, {
          headers: {
            'Authorization': `Bearer ${localStorage.getItem('authToken')}`,
            'x-session-token': localStorage.getItem('sessionToken') || '',
          }
        })

        if (response.ok) {
          const group = await response.json()
          setGroupMembers(group.members)
        }
      } catch (error) {
        console.error('Failed to fetch group members:', error)
      }
    }

    if (open) {
      fetchGroupMembers()
    }
  }, [open, groupId])

  useEffect(() => {
    // Auto-calculate splits when amount changes for equal split
    if (splitType === 'EQUAL' && amount && groupMembers.length > 0) {
      const equalAmount = amount / groupMembers.length
      const splits = groupMembers.map(member => ({
        userId: member.user.id,
        amountOwed: equalAmount,
        splitType: 'EQUAL' as const,
      }))
      setValue('splits', splits)
      setTotalSplitAmount(equalAmount * groupMembers.length)
    }
  }, [amount, splitType, groupMembers, setValue])

  const onSubmit = async (data: CreateExpenseFormData) => {
    setIsLoading(true)
    setError(null)

    try {
      const response = await fetch('/api/expenses', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${localStorage.getItem('authToken')}`,
          'x-session-token': localStorage.getItem('sessionToken') || '',
        },
        body: JSON.stringify({
          ...data,
          groupId,
          participants: data.participants || [{
            userId: groupMembers[0]?.user.id || '',
            amountPaid: data.amount,
          }],
          splits: data.splits || groupMembers.map(member => ({
            userId: member.user.id,
            amountOwed: data.amount / groupMembers.length,
            splitType: splitType,
          })),
        }),
      })

      const result = await response.json()

      if (!response.ok) {
        throw new Error(result.error || 'حدث خطأ في إضافة المصروف')
      }

      onExpenseCreated(result.expense)
      reset()
    } catch (err) {
      setError(err instanceof Error ? err.message : 'حدث خطأ غير معروف')
    } finally {
      setIsLoading(false)
    }
  }

  const handleClose = () => {
    if (!isLoading) {
      onOpenChange(false)
      reset()
      setError(null)
    }
  }

  const addParticipant = () => {
    appendParticipant({
      userId: '',
      amountPaid: 0,
    })
  }

  const addSplit = () => {
    appendSplit({
      userId: '',
      amountOwed: 0,
    })
  }

  return (
    <Dialog open={open} onOpenChange={handleClose}>
      <DialogContent className="sm:max-w-2xl max-h-[90vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle>إضافة مصروف جديد</DialogTitle>
          <DialogDescription>
            أضف مصروفاً جديداً لمجموعة "{groupMembers[0]?.group?.name || ''}"
          </DialogDescription>
        </DialogHeader>
        
        <form onSubmit={handleSubmit(onSubmit)} className="space-y-6">
          {/* Basic Information */}
          <Card>
            <CardHeader>
              <CardTitle className="text-lg">المعلومات الأساسية</CardTitle>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="space-y-2">
                <Label htmlFor="title">عنوان المصروف *</Label>
                <Input
                  id="title"
                  {...register('title')}
                  placeholder="مثال: غداء في المطعم"
                  disabled={isLoading}
                />
                {errors.title && (
                  <p className="text-sm text-red-600">{errors.title.message}</p>
                )}
              </div>

              <div className="space-y-2">
                <Label htmlFor="description">الوصف (اختياري)</Label>
                <Textarea
                  id="description"
                  {...register('description')}
                  placeholder="وصف قصير للمصروف..."
                  disabled={isLoading}
                  rows={2}
                />
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div className="space-y-2">
                  <Label htmlFor="amount">المبلغ *</Label>
                  <Input
                    id="amount"
                    type="number"
                    step="0.01"
                    {...register('amount', { valueAsNumber: true })}
                    placeholder="0.00"
                    disabled={isLoading}
                  />
                  {errors.amount && (
                    <p className="text-sm text-red-600">{errors.amount.message}</p>
                  )}
                </div>

                <div className="space-y-2">
                  <Label htmlFor="currency">العملة *</Label>
                  <Select onValueChange={(value) => setValue('currency', value)} defaultValue={groupCurrency}>
                    <SelectTrigger disabled={isLoading}>
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value={groupCurrency}>{groupCurrency}</SelectItem>
                    </SelectContent>
                  </Select>
                </div>
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div className="space-y-2">
                  <Label htmlFor="date">التاريخ *</Label>
                  <Input
                    id="date"
                    type="date"
                    {...register('date')}
                    disabled={isLoading}
                  />
                  {errors.date && (
                    <p className="text-sm text-red-600">{errors.date.message}</p>
                  )}
                </div>

                <div className="space-y-2">
                  <Label htmlFor="categoryId">التصنيف (اختياري)</Label>
                  <Select onValueChange={(value) => setValue('categoryId', value)}>
                    <SelectTrigger disabled={isLoading}>
                      <SelectValue placeholder="اختر التصنيف" />
                    </SelectTrigger>
                    <SelectContent>
                      {categories.map(category => (
                        <SelectItem key={category} value={category}>
                          {category}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>
              </div>
            </CardContent>
          </Card>

          {/* Recurring Options */}
          <Card>
            <CardHeader>
              <CardTitle className="text-lg">المصاريف المتكررة</CardTitle>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="flex items-center space-x-2">
                <input
                  type="checkbox"
                  id="isRecurring"
                  {...register('isRecurring')}
                  disabled={isLoading}
                />
                <Label htmlFor="isRecurring">مصروف متكرر</Label>
              </div>

              {isRecurring && (
                <div className="grid grid-cols-2 gap-4">
                  <div className="space-y-2">
                    <Label>نوع التكرار</Label>
                    <Select onValueChange={(value) => setValue('recurringType', value as any)}>
                      <SelectTrigger disabled={isLoading}>
                        <SelectValue placeholder="اختر نوع التكرار" />
                      </SelectTrigger>
                      <SelectContent>
                        {recurringTypes.map(type => (
                          <SelectItem key={type.value} value={type.value}>
                            {type.label}
                          </SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                  </div>

                  <div className="space-y-2">
                    <Label htmlFor="recurringEnd">تاريخ الانتهاء (اختياري)</Label>
                    <Input
                      id="recurringEnd"
                      type="date"
                      {...register('recurringEnd')}
                      disabled={isLoading}
                    />
                  </div>
                </div>
              )}
            </CardContent>
          </Card>

          {/* Split Options */}
          <Card>
            <CardHeader>
              <CardTitle className="text-lg">خيارات التقسيم</CardTitle>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="space-y-3">
                <Label>نوع التقسيم</Label>
                <RadioGroup
                  value={splitType}
                  onValueChange={(value) => setSplitType(value as any)}
                  className="flex flex-col space-y-1"
                >
                  <div className="flex items-center space-x-2">
                    <RadioGroupItem value="EQUAL" id="equal" />
                    <Label htmlFor="equal">تساوي (التقسيم بالتساوي بين جميع الأعضاء)</Label>
                  </div>
                  <div className="flex items-center space-x-2">
                    <RadioGroupItem value="UNEQUAL" id="unequal" />
                    <Label htmlFor="unequal">غير متساوي (تحديد مبالغ مختلفة لكل عضو)</Label>
                  </div>
                  <div className="flex items-center space-x-2">
                    <RadioGroupItem value="PERCENTAGE" id="percentage" />
                    <Label htmlFor="percentage">نسبة مئوية (تحديد نسب لكل عضو)</Label>
                  </div>
                </RadioGroup>
              </div>

              {splitType === 'EQUAL' && amount && (
                <div className="p-3 bg-blue-50 rounded-lg">
                  <p className="text-sm text-blue-800">
                    سيتم تقسيم المبلغ ({amount.toLocaleString()} {groupCurrency}) بالتساوي بين {groupMembers.length} أعضاء
                  </p>
                  <p className="text-sm text-blue-600 mt-1">
                    نصيب كل عضو: {(amount / groupMembers.length).toLocaleString()} {groupCurrency}
                  </p>
                </div>
              )}

              {(splitType === 'UNEQUAL' || splitType === 'PERCENTAGE') && (
                <div className="space-y-3">
                  <div className="flex justify-between items-center">
                    <Label>تفاصيل التقسيم</Label>
                    <Button type="button" variant="outline" size="sm" onClick={addSplit}>
                      <Plus className="h-4 w-4 ml-1" />
                      إضافة عضو
                    </Button>
                  </div>
                  
                  {splitFields.map((field, index) => (
                    <div key={field.id} className="flex gap-2 items-center">
                      <Select
                        onValueChange={(value) => setValue(`splits.${index}.userId`, value)}
                        defaultValue={field.userId}
                      >
                        <SelectTrigger className="flex-1">
                          <SelectValue placeholder="اختر العضو" />
                        </SelectTrigger>
                        <SelectContent>
                          {groupMembers.map(member => (
                            <SelectItem key={member.user.id} value={member.user.id}>
                              {member.user.name}
                            </SelectItem>
                          ))}
                        </SelectContent>
                      </Select>
                      
                      <Input
                        type="number"
                        step="0.01"
                        placeholder={splitType === 'PERCENTAGE' ? 'النسبة' : 'المبلغ'}
                        {...register(`splits.${index}.amountOwed`, { valueAsNumber: true })}
                        className="w-24"
                      />
                      
                      <Button
                        type="button"
                        variant="ghost"
                        size="sm"
                        onClick={() => removeSplit(index)}
                      >
                        <Trash2 className="h-4 w-4" />
                      </Button>
                    </div>
                  ))}
                </div>
              )}
            </CardContent>
          </Card>

          {error && (
            <Alert variant="destructive">
              <AlertDescription>{error}</AlertDescription>
            </Alert>
          )}

          <div className="flex gap-2 pt-4">
            <Button type="button" variant="outline" onClick={handleClose} disabled={isLoading} className="flex-1">
              إلغاء
            </Button>
            <Button type="submit" disabled={isLoading} className="flex-1">
              {isLoading ? (
                <>
                  <Loader2 className="ml-2 h-4 w-4 animate-spin" />
                  جاري الإضافة...
                </>
              ) : (
                'إضافة المصروف'
              )}
            </Button>
          </div>
        </form>
      </DialogContent>
    </Dialog>
  )
}