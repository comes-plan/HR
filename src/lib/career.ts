import { BASE_DATE } from '../data/base'
import type { CareerItem, EduLevel, EducationItem } from '../types'

const ym = (s: string) => {
  const [y, m] = s.split('-').map(Number)
  return y * 12 + (m - 1)
}
const BASE_YM = BASE_DATE.slice(0, 7)
const endOf = (c: CareerItem) => c.end || BASE_YM

/** 'YYYY-MM' ~ 'YYYY-MM' 의 개월 수 (양 끝 포함) */
export const monthsOf = (start: string, end: string) => Math.max(0, ym(end) - ym(start) + 1)

export const fmtMonths = (n: number) => {
  const y = Math.floor(n / 12)
  const m = n % 12
  return [y ? `${y}년` : '', m ? `${m}개월` : ''].filter(Boolean).join(' ') || '0개월'
}

export const fmtYM = (s: string) => (s ? s.replace('-', '.') : '')

/** 총 경력: 겹치는 재직 기간은 한 번만 센다 */
export function totalCareerMonths(careers: CareerItem[]) {
  const iv = careers
    .filter((c) => c.start)
    .map((c) => [ym(c.start), ym(endOf(c))] as const)
    .sort((a, b) => a[0] - b[0])
  let total = 0
  let cur: [number, number] | null = null
  for (const [s, e] of iv) {
    if (!cur || s > cur[1] + 1) {
      if (cur) total += cur[1] - cur[0] + 1
      cur = [s, e]
    } else cur[1] = Math.max(cur[1], e)
  }
  if (cur) total += cur[1] - cur[0] + 1
  return total
}

export const careerYearsOf = (careers: CareerItem[]) => Math.floor(totalCareerMonths(careers) / 12)

export interface CareerCheck {
  type: '공백' | '중복'
  text: string
}

/** 경력 사이 공백(3개월 이상)과 기간 중복을 찾는다 */
export function checkCareers(careers: CareerItem[]): CareerCheck[] {
  const list = careers.filter((c) => c.start).sort((a, b) => a.start.localeCompare(b.start))
  const out: CareerCheck[] = []
  for (let i = 1; i < list.length; i++) {
    const prev = list[i - 1]
    const cur = list[i]
    const gap = ym(cur.start) - ym(endOf(prev)) - 1
    if (gap >= 3) out.push({ type: '공백', text: `${prev.company} 퇴사 후 ${cur.company} 입사까지 ${fmtMonths(gap)} 공백` })
    if (gap < -1) out.push({ type: '중복', text: `${prev.company}와 ${cur.company} 재직 기간이 ${fmtMonths(-gap - 1)} 겹침 (총 경력에는 한 번만 반영)` })
  }
  return out
}

export const EDU_RANK: Record<EduLevel, number> = { 고등학교: 1, 전문대학: 2, 대학교: 3, '대학원(석사)': 4, '대학원(박사)': 5 }

/** 최종학력: 중퇴를 제외한 가장 높은 과정 */
export function finalEducation(list: EducationItem[]) {
  return [...list].filter((e) => e.status !== '중퇴').sort((a, b) => EDU_RANK[b.level] - EDU_RANK[a.level])[0]
}

export const describeEdu = (e?: EducationItem) => (e ? `${e.school}${e.major ? ` ${e.major}` : ''} ${e.status}` : '확인 불가')

/** 표시 규칙: 대학 이상 과정이 있으면 고등학교는 숨기고, 최종학력이 고졸이면 고등학교만 */
export function visibleEducations(list: EducationItem[]) {
  const hasCollege = list.some((e) => EDU_RANK[e.level] >= 2)
  return [...list]
    .filter((e) => (hasCollege ? EDU_RANK[e.level] >= 2 : true))
    .sort((a, b) => EDU_RANK[b.level] - EDU_RANK[a.level] || b.start.localeCompare(a.start))
}
