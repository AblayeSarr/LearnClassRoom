import { useContext, useMemo } from 'react'
import { ToastContext } from '../components/ui/toast-context'

export function useToast() {
  const context = useContext(ToastContext)
  const push = context?.push

  return useMemo(() => {
    if (!push) {
      throw new Error('useToast doit être utilisé dans ToastProvider.')
    }

    return {
      success: (message: string) => push(message, 'success'),
      error: (message: string) => push(message, 'error'),
      info: (message: string) => push(message, 'info'),
      warning: (message: string) => push(message, 'warning'),
    }
  }, [push])
}
