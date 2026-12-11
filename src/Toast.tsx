import { useEffect } from 'react'

export interface ToastData { msg: string; sticky?: boolean; action?: { label: string; run: () => void } }

export function Toast({ data, onDone }: { data: ToastData | null; onDone: () => void }) {
  useEffect(() => {
    if (!data || data.sticky) return
    const id = setTimeout(onDone, 6000)
    return () => clearTimeout(id)
  }, [data, onDone])
  if (!data) return null
  return (
    <div className="toast" role="status" aria-live="polite">
      <span>{data.msg}</span>
      {data.action && <button onClick={() => { data.action!.run(); onDone() }}>{data.action.label}</button>}
    </div>
  )
}
