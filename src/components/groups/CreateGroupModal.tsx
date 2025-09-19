'use client'

import { useState } from 'react'
import { useForm } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import { z } from 'zod'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Textarea } from '@/components/ui/textarea'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select'
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from '@/components/ui/dialog'
import { Alert, AlertDescription } from '@/components/ui/alert'
import { Loader2 } from 'lucide-react'

const createGroupSchema = z.object({
  name: z.string().min(1, 'اسم المجموعة مطلوب').max(100, 'اسم المجموعة يجب أن يكون أقل من 100 حرف'),
  description: z.string().optional(),
  currency: z.string().min(1, 'العملة مطلوبة'),
})

type CreateGroupFormData = z.infer<typeof createGroupSchema>

interface CreateGroupModalProps {
  open: boolean
  onOpenChange: (open: boolean) => void
  onGroupCreated: (group: any) => void
}

const currencies = [
  { code: 'YER', name: 'ريال يمني' },
  { code: 'SAR', name: 'ريال سعودي' },
  { code: 'USD', name: 'دولار أمريكي' },
  { code: 'EUR', name: 'يورو' },
  { code: 'AED', name: 'درهم إماراتي' },
  { code: 'KWD', name: 'دينار كويتي' },
  { code: 'BHD', name: 'دينار بحريني' },
  { code: 'OMR', name: 'ريال عماني' },
  { code: 'QAR', name: 'ريال قطري' },
  { code: 'JOD', name: 'دينار أردني' },
  { code: 'LBP', name: 'ليرة لبنانية' },
  { code: 'EGP', name: 'جنيه مصري' },
]

export default function CreateGroupModal({ open, onOpenChange, onGroupCreated }: CreateGroupModalProps) {
  const [isLoading, setIsLoading] = useState(false)
  const [error, setError] = useState<string | null>(null)

  const {
    register,
    handleSubmit,
    setValue,
    formState: { errors },
    reset,
  } = useForm<CreateGroupFormData>({
    resolver: zodResolver(createGroupSchema),
    defaultValues: {
      currency: 'YER',
    }
  })

  const onSubmit = async (data: CreateGroupFormData) => {
    setIsLoading(true)
    setError(null)

    try {
      const response = await fetch('/api/groups', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${localStorage.getItem('authToken')}`,
          'x-session-token': localStorage.getItem('sessionToken') || '',
        },
        body: JSON.stringify(data),
      })

      const result = await response.json()

      if (!response.ok) {
        throw new Error(result.error || 'حدث خطأ في إنشاء المجموعة')
      }

      onGroupCreated(result.group)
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

  return (
    <Dialog open={open} onOpenChange={handleClose}>
      <DialogContent className="sm:max-w-md">
        <DialogHeader>
          <DialogTitle>إنشاء مجموعة جديدة</DialogTitle>
          <DialogDescription>
            أنشئ مجموعة جديدة لتتبع المصاريف المشتركة مع أصدقائك أو عائلتك
          </DialogDescription>
        </DialogHeader>
        
        <form onSubmit={handleSubmit(onSubmit)} className="space-y-4">
          <div className="space-y-2">
            <Label htmlFor="name">اسم المجموعة *</Label>
            <Input
              id="name"
              {...register('name')}
              placeholder="مثال: سكن الشباب - غرفة 201"
              disabled={isLoading}
            />
            {errors.name && (
              <p className="text-sm text-red-600">{errors.name.message}</p>
            )}
          </div>

          <div className="space-y-2">
            <Label htmlFor="description">الوصف (اختياري)</Label>
            <Textarea
              id="description"
              {...register('description')}
              placeholder="وصف قصير للمجموعة..."
              disabled={isLoading}
              rows={3}
            />
            {errors.description && (
              <p className="text-sm text-red-600">{errors.description.message}</p>
            )}
          </div>

          <div className="space-y-2">
            <Label htmlFor="currency">العملة *</Label>
            <Select onValueChange={(value) => setValue('currency', value)} defaultValue="YER">
              <SelectTrigger disabled={isLoading}>
                <SelectValue placeholder="اختر العملة" />
              </SelectTrigger>
              <SelectContent>
                {currencies.map(currency => (
                  <SelectItem key={currency.code} value={currency.code}>
                    {currency.name} ({currency.code})
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
            {errors.currency && (
              <p className="text-sm text-red-600">{errors.currency.message}</p>
            )}
          </div>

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
                  جاري الإنشاء...
                </>
              ) : (
                'إنشاء المجموعة'
              )}
            </Button>
          </div>
        </form>
      </DialogContent>
    </Dialog>
  )
}