import { BASE_DATE } from '../data/mock'

const pad = (n: number) => String(n).padStart(2, '0')

export const toISO = (d: Date) => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`

export const fromISO = (s: string) => {
  const [y, m, d] = s.split('-').map(Number)
  return new Date(y, m - 1, d)
}

export const addDays = (s: string, n: number) => {
  const d = fromISO(s)
  d.setDate(d.getDate() + n)
  return toISO(d)
}

export const addMonths = (s: string, n: number) => {
  const d = fromISO(s)
  d.setMonth(d.getMonth() + n)
  return toISO(d)
}

export const monthStart = (y: number, m: number) => `${y}-${pad(m)}-01`

export const monthEnd = (y: number, m: number) => toISO(new Date(y, m, 0))

/** 기준일 기준으로 'M월'의 연도를 추정한다. 이미 지난 달이면 다음 해로 본다. */
export const inferYear = (m: number) => {
  const base = fromISO(BASE_DATE)
  return m < base.getMonth() + 1 ? base.getFullYear() + 1 : base.getFullYear()
}

export const nextMonth = () => {
  const b = fromISO(BASE_DATE)
  const d = new Date(b.getFullYear(), b.getMonth() + 1, 1)
  return { y: d.getFullYear(), m: d.getMonth() + 1 }
}

export const fmtDot = (s: string) => s.replaceAll('-', '.')

export const fmtShort = (s: string) => {
  const [, m, d] = s.split('-')
  return `${Number(m)}/${Number(d)}`
}

export const overlaps = (aStart: string, aEnd: string, bStart: string, bEnd: string) =>
  aStart <= bEnd && aEnd >= bStart

export const daysBetween = (a: string, b: string) =>
  Math.round((fromISO(b).getTime() - fromISO(a).getTime()) / 86400000)
