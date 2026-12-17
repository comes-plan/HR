import type { ButtonHTMLAttributes, ReactNode } from 'react'
import type { Availability, PersonType } from '../types'

export function Button({
  variant = 'default',
  size = 'md',
  className = '',
  ...rest
}: ButtonHTMLAttributes<HTMLButtonElement> & { variant?: 'primary' | 'default' | 'ghost' | 'danger'; size?: 'sm' | 'md' }) {
  const v = {
    primary: 'bg-brand-900 text-white hover:bg-brand-700 disabled:bg-slate-300',
    default: 'bg-white border border-slate-300 text-slate-700 hover:bg-slate-50 disabled:text-slate-400',
    ghost: 'text-slate-600 hover:bg-slate-100',
    danger: 'bg-white border border-rose-300 text-rose-600 hover:bg-rose-50',
  }[variant]
  const s = size === 'sm' ? 'px-2.5 py-1 text-xs' : 'px-3.5 py-2 text-sm'
  return <button className={`inline-flex items-center gap-1.5 rounded-lg font-medium transition-colors disabled:cursor-not-allowed ${v} ${s} ${className}`} {...rest} />
}

export function Card({ children, className = '' }: { children: ReactNode; className?: string }) {
  return <div className={`rounded-xl border border-slate-200 bg-white shadow-sm ${className}`}>{children}</div>
}

export function Chip({ children, onRemove, tone = 'brand' }: { children: ReactNode; onRemove?: () => void; tone?: 'brand' | 'slate' | 'rose' }) {
  const t = { brand: 'bg-brand-50 text-brand-700 border-brand-100', slate: 'bg-slate-100 text-slate-700 border-slate-200', rose: 'bg-rose-50 text-rose-700 border-rose-200' }[tone]
  return (
    <span className={`inline-flex items-center gap-1 rounded-full border px-2.5 py-1 text-xs font-medium ${t}`}>
      {children}
      {onRemove && (
        <button onClick={onRemove} className="ml-0.5 rounded-full px-1 leading-none opacity-60 hover:bg-black/10 hover:opacity-100" aria-label="조건 삭제">
          ×
        </button>
      )}
    </span>
  )
}

const AV_STYLE: Record<Availability, string> = {
  '즉시 가능': 'bg-emerald-50 text-emerald-700 border-emerald-200',
  '곧 가능': 'bg-sky-50 text-sky-700 border-sky-200',
  '조정 필요': 'bg-amber-50 text-amber-700 border-amber-200',
  외부: 'bg-violet-50 text-violet-700 border-violet-200',
}

export function AvailabilityBadge({ a }: { a: Availability }) {
  return <span className={`inline-block whitespace-nowrap rounded-md border px-2 py-0.5 text-xs font-semibold ${AV_STYLE[a]}`}>{a}</span>
}

export function TypeBadge({ t }: { t: PersonType }) {
  const s = { 정규직: 'text-brand-700 bg-brand-50', 프리랜서: 'text-teal-700 bg-teal-50', 인재풀: 'text-violet-700 bg-violet-50' }[t]
  return <span className={`rounded px-1.5 py-0.5 text-[11px] font-semibold ${s}`}>{t}</span>
}

export function SectionTitle({ children, right }: { children: ReactNode; right?: ReactNode }) {
  return (
    <div className="mb-3 flex items-center justify-between">
      <h3 className="text-sm font-semibold text-slate-900">{children}</h3>
      {right}
    </div>
  )
}

export function Icon({ name, className = 'h-4 w-4' }: { name: string; className?: string }) {
  const paths: Record<string, ReactNode> = {
    home: <path d="M3 10.5 12 3l9 7.5V20a1 1 0 0 1-1 1h-5v-6h-6v6H4a1 1 0 0 1-1-1z" />,
    spark: <path d="M12 3v4M12 17v4M3 12h4M17 12h4M6 6l2.5 2.5M15.5 15.5 18 18M6 18l2.5-2.5M15.5 8.5 18 6" />,
    folder: <path d="M3 6a1 1 0 0 1 1-1h5l2 2h9a1 1 0 0 1 1 1v10a1 1 0 0 1-1 1H4a1 1 0 0 1-1-1z" />,
    gear: <path d="M4 6h10M18 6h2M4 12h4M12 12h8M4 18h12M20 18h0M14 4v4M8 10v4M16 16v4" />,
    clip: <path d="m21 11-8.5 8.5a5 5 0 0 1-7-7L14 4a3.5 3.5 0 0 1 5 5l-8.5 8.5a2 2 0 0 1-3-3L15 7" />,
    send: <path d="M4 12 20 4l-6 16-3-7z" />,
    check: <path d="m5 12 5 5L20 7" />,
    user: <><circle cx="12" cy="8" r="4" /><path d="M4 21a8 8 0 0 1 16 0" /></>,
    doc: <><path d="M6 2h9l5 5v15H6z" /><path d="M14 2v6h6M9 13h7M9 17h7" /></>,
    chart: <path d="M4 20V10M10 20V4M16 20v-7M22 20H2" />,
    search: <><circle cx="11" cy="11" r="7" /><path d="m20 20-3.5-3.5" /></>,
    download: <path d="M12 3v12m0 0-4-4m4 4 4-4M4 21h16" />,
    print: <><path d="M6 9V3h12v6M6 18H4v-7h16v7h-2" /><path d="M6 14h12v7H6z" /></>,
    alert: <><path d="M12 3 2 21h20z" /><path d="M12 10v4M12 17.5v.5" /></>,
  }
  return (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={1.8} strokeLinecap="round" strokeLinejoin="round" className={className}>
      {paths[name]}
    </svg>
  )
}

export function downloadText(name: string, text: string, type = 'text/csv;charset=utf-8') {
  const blob = new Blob(['﻿' + text], { type })
  const a = document.createElement('a')
  a.href = URL.createObjectURL(blob)
  a.download = name
  a.click()
  URL.revokeObjectURL(a.href)
}

export function printElement(el: HTMLElement | null) {
  if (!el) return
  el.classList.add('print-target')
  document.body.classList.add('printing')
  const done = () => {
    el.classList.remove('print-target')
    document.body.classList.remove('printing')
    window.removeEventListener('afterprint', done)
  }
  window.addEventListener('afterprint', done)
  window.print()
}

/** 저장을 막는 검증 오류 한 줄 */
export function ErrorNote({ msg }: { msg: string | null | undefined }) {
  if (!msg) return null
  return (
    <div className="flex items-center gap-2 rounded-md bg-rose-50 px-3 py-2 text-xs text-rose-700">
      <Icon name="alert" className="h-3.5 w-3.5 shrink-0" /> {msg}
    </div>
  )
}
