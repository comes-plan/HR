import { useRef } from 'react'
import { BASE_DATE } from '../data/mock'
import { findCandidates, updateNeed } from '../lib/availability'
import { addDays, fmtShort } from '../lib/date'
import { parseFilters } from '../lib/intent'
import { fillOf, isLive } from '../lib/project'
import { useStore } from '../store'
import { Composer } from '../components/Composer'
import { Card, Icon } from '../components/ui'

const EXAMPLES = [
  { icon: 'folder', label: '프로젝트 등록', text: '바다생명 보험금 청구 시스템 검증 프로젝트 등록, 2027-03~2027-08, PM 1명 기능 3명 성능 2명' },
  { icon: 'user', label: '인력 구성안', text: '자차텔레콤 요금 시스템 인력 구성안 만들어 줘' },
  { icon: 'search', label: '인력 찾기', text: '내년 1월부터 6개월, 금융권 성능 테스트 JMeter 5년 이상' },
  { icon: 'doc', label: '제안용 이력서', text: '김도윤 제안용 이력서 만들어 줘' },
  { icon: 'chart', label: '투입 현황', text: '다음 달 투입 현황 보여 줘' },
  { icon: 'check', label: '투입 등록', text: '카타증권 MTS 프로젝트에 이서연 2027-01-04~2027-06-30 투입 등록해 줘' },
  { icon: 'chart', label: '기간 변경', text: '마바카드 성능 테스트 종료일 5월 말로 연장' },
  { icon: 'check', label: '종료 처리', text: '다라몰 앱 리뉴얼 QA 종료 처리' },
]
const QUICK = '지금 투입 가능한 인력 찾아 줘'

export function Home() {
  const { submit, people, assignments, projects, go } = useStore()
  const fileRef = useRef<HTMLInputElement>(null)
  const rfpRef = useRef<HTMLInputElement>(null)

  // 홈 숫자는 카드를 눌렀을 때 실행되는 요청과 같은 기준으로 센다
  const ready = findCandidates(parseFilters(QUICK), people, assignments, projects).filter((c) => c.availability === '즉시 가능')
  const soon = assignments
    .filter((a) => isLive(a, projects) && a.end <= addDays(BASE_DATE, 30))
    .map((a) => ({ a, p: people.find((x) => x.id === a.personId)! }))
  const stale = people.filter((p) => updateNeed(p, assignments, projects))
  const short = projects
    .filter((p) => p.status !== '종료')
    .map((p) => ({ p, f: fillOf(p, assignments) }))
    .filter((x) => x.f.gap > 0)
    .sort((a, b) => a.p.start.localeCompare(b.p.start))

  const summary = [
    { title: '즉시 투입 가능 (향후 3개월)', value: ready.length, items: ready.map((c) => c.person.name), action: () => submit(QUICK) },
    { title: '30일 안에 투입 종료', value: soon.length, items: soon.map(({ a, p }) => `${p.name} (${fmtShort(a.end)})`), action: () => submit('다음 달 투입 현황 보여 줘') },
    { title: '충원이 덜 된 프로젝트', value: short.length, items: short.map(({ p, f }) => `${p.client} ${f.have}/${f.need}`), action: () => go({ name: 'library', tab: 'projects' }) },
    { title: '이력 갱신 / 확인 필요', value: stale.length, items: stale.map((p) => p.name), action: () => go({ name: 'library', tab: 'people', staleOnly: true }) },
  ]

  return (
    <div className="mx-auto max-w-3xl px-4 pt-8 pb-10 md:px-6 md:pt-16 md:pb-16">
      <h1 className="text-center text-xl font-bold text-brand-900 md:text-2xl">무엇을 도와드릴까요?</h1>
      <p className="mt-2 text-center text-sm text-slate-500">문장으로 요청하거나 이력서 파일을 끌어다 놓으세요. 결과는 확인 후 저장됩니다.</p>

      <div className="mt-8"><Composer big /></div>

      <div className="mt-4 flex flex-wrap justify-center gap-2">
        <button onClick={() => fileRef.current?.click()} className="inline-flex items-center gap-1.5 rounded-full border border-slate-200 bg-white px-3.5 py-2 text-xs text-slate-700 hover:border-brand-500 hover:text-brand-700">
          <Icon name="clip" className="h-3.5 w-3.5" /> 이력서 등록
        </button>
        <input ref={fileRef} type="file" className="hidden" onChange={(e) => { const f = e.target.files?.[0]; if (f) submit('', f); e.target.value = '' }} />
        <button onClick={() => rfpRef.current?.click()} className="inline-flex items-center gap-1.5 rounded-full border border-slate-200 bg-white px-3.5 py-2 text-xs text-slate-700 hover:border-brand-500 hover:text-brand-700">
          <Icon name="clip" className="h-3.5 w-3.5" /> RFP로 프로젝트 등록
        </button>
        <input ref={rfpRef} type="file" className="hidden" onChange={(e) => { const f = e.target.files?.[0]; if (f) submit('RFP로 프로젝트 등록해 줘', f); e.target.value = '' }} />
        {EXAMPLES.map((e) => (
          <button key={e.label} title={e.text} onClick={() => submit(e.text)} className="inline-flex items-center gap-1.5 rounded-full border border-slate-200 bg-white px-3.5 py-2 text-xs text-slate-700 hover:border-brand-500 hover:text-brand-700">
            <Icon name={e.icon} className="h-3.5 w-3.5" /> {e.label}
          </button>
        ))}
      </div>

      <div className="mt-10 mb-3 text-xs font-semibold text-slate-500 md:mt-14">오늘의 요약</div>
      <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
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
