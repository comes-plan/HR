import { useRef } from 'react'
import { BASE_DATE } from '../data/mock'
import { addDays, daysBetween, fmtShort } from '../lib/date'
import { useStore } from '../store'
import { Composer } from '../components/Composer'
import { Card, Icon } from '../components/ui'

const EXAMPLES = [
  { icon: 'search', label: '인력 찾기', text: '내년 1월부터 6개월, 금융권 성능 테스트 JMeter 5년 이상' },
  { icon: 'doc', label: '제안용 이력서', text: '김도윤 제안용 이력서 만들어 줘' },
  { icon: 'chart', label: '투입 현황', text: '다음 달 투입 현황 보여 줘' },
  { icon: 'check', label: '투입 등록', text: '카타증권 MTS 프로젝트에 이서연 2027-01-04~2027-06-30 투입 등록해 줘' },
]

export function Home() {
  const { submit, people, assignments, projects, go } = useStore()
  const fileRef = useRef<HTMLInputElement>(null)

  const staff = people.filter((p) => p.type !== '인재풀')
  const current = (pid: string) => assignments.find((a) => a.personId === pid && a.start <= BASE_DATE && a.end >= BASE_DATE)
  const idle = staff.filter((p) => !current(p.id))
  const soon = assignments
    .filter((a) => a.end >= BASE_DATE && a.end <= addDays(BASE_DATE, 30))
    .map((a) => ({ a, p: people.find((x) => x.id === a.personId)! }))
  const stale = people.filter((p) => daysBetween(p.updatedAt, BASE_DATE) > 90)
  const running = projects.filter((p) => p.status === '진행')

  const summary = [
    { title: '유휴 인원', value: idle.length, items: idle.map((p) => p.name), action: () => submit('지금 투입 가능한 인력 찾아 줘') },
    { title: '30일 안에 투입 종료', value: soon.length, items: soon.map(({ a, p }) => `${p.name} (${fmtShort(a.end)})`), action: () => submit('다음 달 투입 현황 보여 줘') },
    { title: '진행 중 프로젝트', value: running.length, items: running.map((p) => p.client), action: () => go({ name: 'library', tab: 'projects' }) },
    { title: '이력 갱신 필요', value: stale.length, items: stale.map((p) => p.name), action: () => go({ name: 'library', tab: 'people' }) },
  ]

  return (
    <div className="mx-auto max-w-3xl px-6 pt-20 pb-16">
      <h1 className="text-center text-2xl font-bold text-brand-900">무엇을 도와드릴까요?</h1>
      <p className="mt-2 text-center text-sm text-slate-500">문장으로 요청하거나 이력서 파일을 끌어다 놓으세요. 결과는 확인 후 저장됩니다.</p>

      <div className="mt-8"><Composer big /></div>

      <div className="mt-4 flex flex-wrap justify-center gap-2">
        <button onClick={() => fileRef.current?.click()} className="inline-flex items-center gap-1.5 rounded-full border border-slate-200 bg-white px-3.5 py-2 text-xs text-slate-700 hover:border-brand-500 hover:text-brand-700">
          <Icon name="clip" className="h-3.5 w-3.5" /> 이력서 등록
        </button>
        <input ref={fileRef} type="file" className="hidden" onChange={(e) => { const f = e.target.files?.[0]; if (f) submit('', f); e.target.value = '' }} />
        {EXAMPLES.map((e) => (
          <button key={e.label} title={e.text} onClick={() => submit(e.text)} className="inline-flex items-center gap-1.5 rounded-full border border-slate-200 bg-white px-3.5 py-2 text-xs text-slate-700 hover:border-brand-500 hover:text-brand-700">
            <Icon name={e.icon} className="h-3.5 w-3.5" /> {e.label}
          </button>
        ))}
      </div>

      <div className="mt-14 mb-3 text-xs font-semibold text-slate-500">오늘의 요약</div>
      <div className="grid grid-cols-2 gap-3">
        {summary.map((s) => (
          <button key={s.title} onClick={s.action} className="text-left">
            <Card className="h-full p-4 transition-colors hover:border-brand-500">
              <div className="flex items-baseline justify-between">
                <span className="text-xs text-slate-500">{s.title}</span>
                <span className="text-xl font-bold text-brand-900">{s.value}</span>
              </div>
              <div className="mt-2 truncate text-xs text-slate-600">{s.items.join(', ') || '-'}</div>
            </Card>
          </button>
        ))}
      </div>
    </div>
  )
}
