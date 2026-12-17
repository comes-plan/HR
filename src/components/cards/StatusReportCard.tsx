import { BASE_DATE } from '../../data/mock'
import { daysBetween, fmtShort, fromISO, overlaps } from '../../lib/date'
import { describeMonth, monthRange } from '../../lib/intent'
import { fillOf, isLive } from '../../lib/project'
import { useStore } from '../../store'
import type { WorkItem } from '../../types'
import { Button, Icon, TypeBadge, downloadText } from '../ui'

const COLORS = ['bg-brand-500', 'bg-teal-500', 'bg-amber-500', 'bg-violet-500', 'bg-rose-500', 'bg-sky-500', 'bg-emerald-500']

export function StatusReportCard({ work }: { work: WorkItem }) {
  const { people, assignments, projects, go } = useStore()
  const month = work.statusMonth!
  const months = monthRange(month, 6)
  const rangeStart = months[0].start
  const rangeEnd = months[months.length - 1].end
  const total = daysBetween(rangeStart, rangeEnd) + 1
  const monthEnd = months[0].end

  const staff = people.filter((p) => p.type !== '인재풀')
  const inMonth = (pid: string) => assignments.filter((a) => a.personId === pid && overlaps(a.start, a.end, month, monthEnd))
  const busy = staff.filter((p) => inMonth(p.id).length > 0)
  const idle = staff.filter((p) => inMonth(p.id).length === 0)
  const ending = assignments.filter((a) => a.end >= month && a.end <= monthEnd)
  // 투입이 빨리 끝나는 사람부터, 투입이 없는 인원은 맨 아래
  const firstEnd = (pid: string) => assignments.filter((a) => a.personId === pid && isLive(a, projects)).map((a) => a.end).sort()[0] ?? '9999'
  const colorOf = (pid: string) => COLORS[projects.findIndex((p) => p.id === pid) % COLORS.length]
  const pct = (d: string) => Math.max(0, Math.min(100, (daysBetween(rangeStart, d) / total) * 100))
  const todayPct = pct(BASE_DATE)

  const exportCsv = () => {
    const rows = [['이름', '구분', '프로젝트', '시작', '종료', '역할']]
    assignments.filter((a) => overlaps(a.start, a.end, rangeStart, rangeEnd)).forEach((a) => {
      const p = people.find((x) => x.id === a.personId)
      rows.push([p?.name ?? '', p?.type ?? '', projects.find((x) => x.id === a.projectId)?.name ?? '', a.start, a.end, a.role])
    })
    downloadText(`투입현황_${month.slice(0, 7)}.csv`, rows.map((r) => r.map((v) => `"${v}"`).join(',')).join('\n'))
  }

  const kpis = [
    { label: '전체 인원', value: staff.length, sub: '정규직 + 프리랜서' },
    { label: `${describeMonth(month)} 투입`, value: busy.length, sub: `투입률 ${Math.round((busy.length / staff.length) * 100)}%` },
    { label: '유휴', value: idle.length, sub: idle.map((p) => p.name).join(', ') || '-' },
    { label: '해당 월 투입 종료', value: ending.length, sub: '후속 투입 검토 대상' },
  ]

  return (
    <div className="space-y-5">
      <div className="grid grid-cols-2 gap-3 md:grid-cols-4">
        {kpis.map((k) => (
          <div key={k.label} className="rounded-lg border border-slate-200 px-4 py-3">
            <div className="text-[11px] text-slate-500">{k.label}</div>
            <div className="mt-1 text-2xl font-bold text-brand-900">{k.value}<span className="ml-0.5 text-sm font-normal text-slate-500">명</span></div>
            <div className="mt-0.5 truncate text-[11px] text-slate-500" title={k.sub}>{k.sub}</div>
          </div>
        ))}
      </div>

      <div>
        <div className="mb-2 flex flex-wrap items-center justify-between gap-2">
          <h4 className="text-sm font-semibold">인력별 투입 일정 ({describeMonth(month)}부터 6개월)</h4>
          <Button size="sm" onClick={exportCsv}><Icon name="download" className="h-3.5 w-3.5" /> 엑셀(CSV)</Button>
        </div>
        <div className="max-h-[460px] overflow-auto rounded-lg border border-slate-200">
          <div className="sticky top-0 z-10 flex min-w-[640px] border-b border-slate-200 bg-slate-50 text-[11px] text-slate-500">
            <div className="w-40 shrink-0 px-3 py-1.5">이름</div>
            <div className="relative flex flex-1">
              {months.map((m) => <div key={m.start} className="flex-1 border-l border-slate-200 px-2 py-1.5">{m.label}</div>)}
            </div>
          </div>
          {[...staff].sort((a, b) => firstEnd(a.id).localeCompare(firstEnd(b.id))).map((p) => {
            const mine = assignments.filter((a) => a.personId === p.id && overlaps(a.start, a.end, rangeStart, rangeEnd))
            return (
              <div key={p.id} className="flex min-w-[640px] border-b border-slate-100 last:border-0 hover:bg-slate-50">
                <button onClick={() => go({ name: 'library', tab: 'people', personId: p.id })} className="flex w-40 shrink-0 items-center gap-1.5 px-3 py-1 text-left text-xs hover:text-brand-500">
                  <span className="font-medium">{p.name}</span> <TypeBadge t={p.type} />
                </button>
                <div className="relative flex-1">
                  {months.map((m, i) => <div key={m.start} className="absolute inset-y-0 border-l border-slate-100" style={{ left: `${(i / months.length) * 100}%` }} />)}
                  {todayPct > 0 && <div className="absolute inset-y-0 w-px bg-rose-400" style={{ left: `${todayPct}%` }} />}
                  {mine.map((a) => {
                    const l = pct(a.start < rangeStart ? rangeStart : a.start)
                    const r = pct(a.end > rangeEnd ? rangeEnd : a.end)
                    const pr = projects.find((x) => x.id === a.projectId)
                    return (
                      <div key={a.id} title={`${pr?.name} ${a.start} ~ ${a.end}`}
                        className={`absolute top-1 bottom-1 flex items-center overflow-hidden rounded px-1.5 text-[10px] text-white ${colorOf(a.projectId)}`}
                        style={{ left: `${l}%`, width: `${Math.max(r - l, 1.5)}%` }}>
                        <span className="truncate">{pr?.client} ~{fmtShort(a.end)}</span>
                      </div>
                    )
                  })}
                </div>
              </div>
            )
          })}
        </div>
        <div className="mt-1.5 text-[11px] text-slate-400">빨간 선: 기준일 ({fromISO(BASE_DATE).toLocaleDateString('ko-KR')})</div>
      </div>

      <div>
        <h4 className="mb-2 text-sm font-semibold">프로젝트별 충원 현황 (진행 / 예정)</h4>
        <div className="overflow-hidden rounded-lg border border-slate-200">
          <table className="m-cards w-full text-sm">
            <thead className="bg-slate-50 text-left text-[11px] text-slate-500"><tr><th className="px-3 py-1.5">프로젝트</th><th className="px-3">기간</th><th className="px-3">충원</th><th className="px-3">부족한 역할</th></tr></thead>
            <tbody>
              {projects.filter((p) => p.status !== '종료').sort((a, b) => a.start.localeCompare(b.start)).map((p) => {
                const f = fillOf(p, assignments)
                return (
                  <tr key={p.id} className="border-t border-slate-100">
                    <td className="m-grow order-1 px-3 py-1.5"><button onClick={() => go({ name: 'library', tab: 'projects', projectId: p.id })} className="hover:underline">{p.name}</button> <span className="text-[11px] text-slate-400">{p.status}</span></td>
                    <td className="order-3 px-3 text-xs whitespace-nowrap">{fmtShort(p.start)} ~ {fmtShort(p.end)}</td>
                    <td data-l="충원" className={`order-2 px-3 text-xs ${f.gap ? 'font-semibold text-amber-700' : 'text-emerald-700'}`}>{f.have}/{f.need}</td>
                    <td data-l="· 부족" className="order-4 px-3 text-xs text-slate-600">{f.rows.filter((r) => r.gap).map((r) => `${r.req.role} ${r.gap}`).join(', ') || '-'}</td>
                  </tr>
                )
              })}
            </tbody>
          </table>
        </div>
      </div>

      {ending.length > 0 && (
        <div>
          <h4 className="mb-2 text-sm font-semibold">{describeMonth(month)} 투입 종료 예정</h4>
          <ul className="space-y-1 text-sm">
            {ending.map((a) => {
              const p = people.find((x) => x.id === a.personId)
              return (
                <li key={a.id} className="flex items-center justify-between rounded-md bg-slate-50 px-3 py-2">
                  <span><b>{p?.name}</b> <span className="text-slate-500">· {projects.find((x) => x.id === a.projectId)?.name}</span></span>
                  <span className="text-xs text-slate-500">{fmtShort(a.end)} 종료</span>
                </li>
              )
            })}
          </ul>
        </div>
      )}
    </div>
  )
}
