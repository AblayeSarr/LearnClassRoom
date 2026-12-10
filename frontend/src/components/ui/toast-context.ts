import { createContext } from 'react'

export type ToastTone = 'success' | 'error' | 'warning' | 'info'

export interface ToastItem {
  id: number
  message: string
  tone: ToastTone
}

export interface ToastContextValue {
  push: (message: string, tone?: ToastTone) => void
}

export const ToastContext = createContext<ToastContextValue | null>(null)
