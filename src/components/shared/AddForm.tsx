'use client'

import { useState } from 'react'
import { cn, roundMoney } from '@/lib/utils'
import { X, Check, Loader2 } from 'lucide-react'

export interface FormField {
  key: string
  label: string
  type: 'text' | 'number' | 'select' | 'date'
  placeholder?: string
  required?: boolean
  options?: Array<{ value: string; label: string }>
  defaultValue?: string | number
  min?: number
  max?: number
  step?: number
}

interface AddFormProps {
  fields: FormField[]
  onSubmit: (data: Record<string, string | number>) => Promise<void>
  onCancel: () => void
  title?: string
  className?: string
}

export function AddForm({ fields, onSubmit, onCancel, title, className }: AddFormProps) {
  const [formData, setFormData] = useState<Record<string, string | number>>(() => {
    const initial: Record<string, string | number> = {}
    fields.forEach((f) => {
      initial[f.key] = f.defaultValue ?? (f.type === 'number' ? 0 : '')
    })
    return initial
  })
  const [loading, setLoading] = useState(false)
  const [errors, setErrors] = useState<Record<string, string>>({})
  
  const handleChange = (key: string, value: string | number) => {
    // Round money values to 2 decimal places
    const field = fields.find(f => f.key === key)
    if (field?.type === 'number' && typeof value === 'number') {
      value = roundMoney(value)
    }
    
    setFormData((prev) => ({ ...prev, [key]: value }))
    if (errors[key]) {
      setErrors((prev) => {
        const next = { ...prev }
        delete next[key]
        return next
      })
    }
  }
  
  const validate = (): boolean => {
    const newErrors: Record<string, string> = {}
    fields.forEach((f) => {
      if (f.required && !formData[f.key]) {
        newErrors[f.key] = `${f.label} is required`
      }
      if (f.type === 'number' && f.min !== undefined && Number(formData[f.key]) < f.min) {
        newErrors[f.key] = `Minimum value is ${f.min}`
      }
    })
    setErrors(newErrors)
    return Object.keys(newErrors).length === 0
  }
  
  const handleSubmit = async () => {
    if (!validate()) return
    
    setLoading(true)
    try {
      await onSubmit(formData)
      onCancel()
    } catch (error) {
      console.error('Form submission error:', error)
    } finally {
      setLoading(false)
    }
  }
  
  return (
    <div className={cn('card p-4 mb-4', className)}>
      {title && (
        <h3 className="text-sm font-semibold text-[var(--text)] mb-4">{title}</h3>
      )}
      
      <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
        {fields.map((field) => (
          <div key={field.key} className="space-y-1">
            <label className="text-[10px] text-[var(--text2)] uppercase tracking-wide">
              {field.label}
              {field.required && <span className="text-[var(--red)]"> *</span>}
            </label>
            
            {field.type === 'select' ? (
              <select
                value={formData[field.key]}
                onChange={(e) => handleChange(field.key, e.target.value)}
                className="w-full input-dark text-sm"
              >
                <option value="">Select...</option>
                {field.options?.map((opt) => (
                  <option key={opt.value} value={opt.value}>
                    {opt.label}
                  </option>
                ))}
              </select>
            ) : field.type === 'date' ? (
              <input
                type="text"
                value={formData[field.key]}
                onChange={(e) => handleChange(field.key, e.target.value)}
                placeholder={field.placeholder || 'DD-MM-YYYY'}
                className="w-full input-dark text-sm"
              />
            ) : (
              <input
                type={field.type}
                value={formData[field.key]}
                onChange={(e) => handleChange(
                  field.key,
                  field.type === 'number' ? parseFloat(e.target.value) || 0 : e.target.value
                )}
                placeholder={field.placeholder}
                min={field.min}
                max={field.max}
                step={field.step || 0.01}
                className="w-full input-dark text-sm"
              />
            )}
            
            {errors[field.key] && (
              <span className="text-[10px] text-[var(--red)]">{errors[field.key]}</span>
            )}
          </div>
        ))}
      </div>
      
      <div className="flex justify-end gap-2 mt-4">
        <button
          onClick={onCancel}
          className="btn-ghost flex items-center gap-1.5"
          disabled={loading}
        >
          <X className="w-3.5 h-3.5" />
          Cancel
        </button>
        <button
          onClick={handleSubmit}
          disabled={loading}
          className="btn-gold flex items-center gap-1.5"
        >
          {loading ? (
            <>
              <Loader2 className="w-3.5 h-3.5 animate-spin" />
              Saving...
            </>
          ) : (
            <>
              <Check className="w-3.5 h-3.5" />
              Save
            </>
          )}
        </button>
      </div>
    </div>
  )
}
