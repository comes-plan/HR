import { useState } from 'react'
import { BASE_DATE } from '../data/mock'
import { fillOf, isLive } from '../lib/project'
import { checkCareers, describeEdu, finalEducation, fmtMonths, fmtYM, monthsOf, totalCareerMonths, visibleEducations } from '../lib/career'
import { endingSoon, workState, updateNeed, type WorkState } from '../lib/availability'
import { addDays, fmtDot } from '../lib/date'
import { orgOf, skillName, useStore, type Page } from '../store'
import type { PersonType, Project, Requirement } from '../types'
import { AssignModal, PersonEditModal, ProjectEditModal } from '../components/LibraryModals'
import { ConfirmModal } from '../components/Modal'
import { Button, Card, Icon, SectionTitle, TypeBadge } from '../components/ui'

type LibPage = Extract<Page, { name: 'library' }>

export function Library({ page }: { page: LibPage }) {
  const { go } = useStore()
  const tabs: { key: LibPage['tab']; label: string }[] = [
    { key: 'people', label: '인력' },
    { key: 'projects', label: '프로젝트' },
    { key: 'artifacts', label: '산출물' },
  ]
  return (
    <div className="mx-auto max-w-6xl px-3 py-5 md:px-8 md:py-8">
      <h1 className="text-xl font-bold text-brand-900">자료실</h1>
      <p className="mt-1 text-sm text-slate-500">저장된 인력 / 프로젝트와 지금까지 만든 산출물을 찾아볼 때 씁니다.</p>
      <div className="mt-4 mb-4 flex gap-1 overflow-x-auto overflow-y-hidden border-b border-slate-200 md:mt-5 md:mb-5">
        {tabs.map((t) => (
          <button key={t.key} onClick={() => go({ name: 'library', tab: t.key })}
            className={`-mb-px border-b-2 px-4 py-2 text-sm ${page.tab === t.key ? 'border-brand-900 font-semibold text-brand-900' : 'border-transparent text-slate-500 hover:text-slate-800'}`}>
            {t.label}
          </button>
        ))}
      </div>
      {page.tab === 'people' && (page.personId ? <PersonDetail id={page.personId} /> : <PeopleList key={page.preset ?? 'all'} preset={page.preset} />)}
      {page.tab === 'projects' && (page.projectId ? <ProjectDetail id={page.projectId} /> : <ProjectList />)}
      {page.tab === 'artifacts' && <Artifacts />}
    </div>
  )
}

type StateFilter = '' | WorkState | '30일 안에 종료' | '대기 (예정 없음)'

function PeopleList({ preset }: { preset?: 'stale' | 'ending' }) {
  const { people, assignments, projects, go } = useStore()
  const [q, setQ] = useState('')
  const [type, setType] = useState<PersonType | ''>('')
  const [state, setState] = useState<StateFilter>(preset === 'ending' ? '30일 안에 종료' : '')
  const [stale, setStale] = useState(preset === 'stale')
  const rows = people
    .filter((p) => (!type || p.type === type) && (!q || p.name.includes(q) || p.skills.some((s) => skillName(s.code).toLowerCase().includes(q.toLowerCase()))))
    .map((p) => ({ p, w: workState(p, assignments, projects), need: updateNeed(p, assignments, projects) }))
    .filter(({ p, w }) => !state || (state === '대기 (예정 없음)' ? w.state === '대기' && w.idle : state === '30일 안에 종료' ? !!endingSoon(p, assignments, projects) : w.state === state))
    .filter(({ need }) => !stale || need)
  const [adding, setAdding] = useState(false)
  return (
    <Card>
      <div className="flex flex-wrap items-center gap-2 border-b border-slate-100 p-3">
        <div className="flex min-w-[180px] flex-1 items-center gap-2 rounded-lg border border-slate-200 px-3">
          <Icon name="search" className="h-4 w-4 text-slate-400" />
          <input value={q} onChange={(e) => setQ(e.target.value)} placeholder="이름 또는 기술" className="flex-1 py-2 text-sm outline-none" />
        </div>
        <Button variant="primary" onClick={() => setAdding(true)}>+ 인력 등록</Button>
        <select value={type} onChange={(e) => setType(e.target.value as PersonType | '')} className="rounded-lg border border-slate-200 px-3 py-2 text-sm">
          <option value="">전체 구분</option><option>정규직</option><option>프리랜서</option><option>인재풀</option>
        </select>
        <select value={state} onChange={(e) => setState(e.target.value as StateFilter)} className="rounded-lg border border-slate-200 px-3 py-2 text-sm">
          <option value="">전체 상태</option><option>투입 중</option><option>30일 안에 종료</option><option>대기</option><option>대기 (예정 없음)</option>
        </select>
        <label className="flex items-center gap-1.5 px-1 text-sm text-slate-600"><input type="checkbox" checked={stale} onChange={(e) => setStale(e.target.checked)} /> 갱신 / 확인 필요만</label>
        <span className="ml-auto text-xs text-slate-500">{rows.length}명</span>
      </div>
      <table className="m-cards w-full text-sm">
        <thead className="bg-slate-50 text-left text-xs text-slate-500">
          <tr><th className="px-4 py-2">이름</th><th className="px-4 py-2">구분 / 소속</th><th className="px-4 py-2">주요 기술</th><th className="px-4 py-2">경력</th><th className="px-4 py-2">현재 상태 (기준일)</th><th className="px-4 py-2">이력 갱신 / 확인</th></tr>
        </thead>
        <tbody>
          {rows.map(({ p, w, need }) => {
            return (
              <tr key={p.id} onClick={() => go({ name: 'library', tab: 'people', personId: p.id })} className="cursor-pointer border-t border-slate-100 hover:bg-slate-50">
                <td className="m-grow order-1 whitespace-nowrap px-4 py-2.5 font-semibold">{p.name} <span className="font-normal text-slate-400">{p.title}</span></td>
                <td className="order-2 px-4 py-2.5"><TypeBadge t={p.type} /> <span className="text-xs text-slate-500">{orgOf(p)}</span></td>
                <td className="m-full order-5 px-4 py-2.5 text-xs text-slate-600">{p.skills.slice(0, 4).map((s) => skillName(s.code)).join(', ')}</td>
                <td data-l="· 경력" className="order-4 whitespace-nowrap px-4 py-2.5 text-xs">{p.careerYears}년</td>
                <td className="order-3 px-4 py-2.5"><span className={`whitespace-nowrap rounded px-1.5 py-0.5 text-[11px] font-semibold ${STATE_STYLE[w.state]}`}>{w.state}</span> <span className="text-xs text-slate-500">{w.note}</span></td>
                <td data-l={p.type === '인재풀' ? '마지막 확인' : '이력 갱신'} title={need ?? undefined} className={`m-full order-6 px-4 py-2.5 text-xs ${need ? 'font-semibold text-amber-600' : 'm-hide text-slate-500'}`}>{fmtDot(p.updatedAt)}{need && (p.type === '인재풀' ? ' (확인 필요)' : ' (갱신 필요)')}</td>
              </tr>
            )
          })}
          {!rows.length && <tr><td colSpan={6} className="px-4 py-6 text-center text-xs text-slate-500">조건에 맞는 인력이 없습니다.</td></tr>}
        </tbody>
      </table>
      {adding && <PersonEditModal onClose={() => setAdding(false)} onSaved={(id) => go({ name: 'library', tab: 'people', personId: id })} />}
    </Card>
  )
}

function PersonDetail({ id }: { id: string }) {
  const { people, assignments, projects, go, submit, deletePerson } = useStore()
  const p = people.find((x) => x.id === id)
  const [tab, setTab] = useState<'info' | 'career' | 'edu' | 'cert' | 'history' | 'skills' | 'assign'>('info')
  const [modal, setModal] = useState<'' | 'edit' | 'delete'>('')
  if (!p) return <div className="text-sm text-slate-500">인력을 찾을 수 없습니다.</div>
  const mine = assignments.filter((a) => a.personId === id).sort((a, b) => b.start.localeCompare(a.start))
  const tabs = [
    { k: 'info', l: '기본정보' },
    { k: 'career', l: `경력 ${p.careers.length}` },
    { k: 'edu', l: `학력 ${visibleEducations(p.educations).length}` },
    { k: 'cert', l: `자격 / 교육 ${p.certificates.length + p.trainings.length}` },
    { k: 'history', l: `프로젝트 ${p.history.length + mine.filter((a) => isLive(a, projects)).length}` },
    { k: 'skills', l: `기술 ${p.skills.length}` },
    { k: 'assign', l: `투입 현황 ${mine.length}` },
  ] as const
  const checks = checkCareers(p.careers)
  const tth = 'py-1.5 pr-3 text-left text-xs font-medium text-slate-500'
  const ttd = 'border-t border-slate-100 py-2 pr-3 align-top'
  return (
    <div className="space-y-4">
      <button onClick={() => go({ name: 'library', tab: 'people' })} className="text-xs text-slate-500 hover:text-slate-800">← 인력 목록</button>
      <Card className="flex flex-col items-start gap-3 p-4 sm:flex-row sm:items-center sm:justify-between md:p-5">
        <div className="flex items-center gap-4">
          <div className="flex h-12 w-12 items-center justify-center rounded-full bg-brand-50 text-lg font-bold text-brand-700">{p.name[0]}</div>
          <div>
            <div className="flex items-center gap-2 text-lg font-bold">{p.name} <TypeBadge t={p.type} /></div>
            <div className="text-sm text-slate-500">{orgOf(p)} · {p.title} · 경력 {p.careerYears}년</div>
          </div>
        </div>
        <div className="flex flex-wrap gap-1.5">
          <Button onClick={() => setModal('edit')}>수정</Button>
          <Button variant="danger" onClick={() => setModal('delete')}>삭제</Button>
          <Button variant="primary" onClick={() => submit(`${p.name} 제안용 이력서 만들어 줘`)}><Icon name="doc" /> 제안용 이력서 만들기</Button>
        </div>
      </Card>
      <Card>
        <div className="flex gap-1 overflow-x-auto overflow-y-hidden border-b border-slate-100 px-3">
          {tabs.map((t) => (
            <button key={t.k} onClick={() => setTab(t.k)} className={`-mb-px shrink-0 whitespace-nowrap border-b-2 px-3 py-2.5 text-sm ${tab === t.k ? 'border-brand-900 font-semibold' : 'border-transparent text-slate-500'}`}>{t.l}</button>
          ))}
        </div>
        <div className="p-5 text-sm">
          {tab === 'info' && (
            <dl className="grid grid-cols-1 gap-x-8 gap-y-3 sm:grid-cols-3">
              {[
                ['연락처', p.phone], ['이메일', p.email], ['소속', orgOf(p)],
                ['총 경력', `${fmtMonths(totalCareerMonths(p.careers))} (자동 계산)`], ['최종학력', describeEdu(finalEducation(p.educations))], [p.type === '인재풀' ? '마지막 확인일' : '이력 갱신일', `${fmtDot(p.updatedAt)}${updateNeed(p, assignments, projects) ? ` - ${p.type === '인재풀' ? '확인' : '갱신'} 필요: ${updateNeed(p, assignments, projects)}` : ''}`],
              ].map(([k, v]) => (
                <div key={k}><dt className="text-xs text-slate-500">{k}</dt><dd className="mt-0.5">{v}</dd></div>
              ))}
            </dl>
          )}
          {tab === 'career' && (
            <>
              {checks.map((c) => <div key={c.text} className="mb-2 rounded bg-sky-50 px-3 py-1.5 text-xs text-sky-700">{c.text}</div>)}
              <table className="m-cards m-flush w-full">
                <thead><tr><th className={tth}>기간</th><th className={tth}>회사명</th><th className={tth}>부서</th><th className={tth}>직위 / 직책</th><th className={tth}>담당 직무</th><th className={tth}>고용 형태</th></tr></thead>
                <tbody>
                  {[...p.careers].sort((a, b) => b.start.localeCompare(a.start)).map((c) => (
                    <tr key={c.company + c.start}>
                      <td className={`${ttd} m-full order-3 whitespace-nowrap text-xs text-slate-500 md:text-sm md:text-inherit`}>{fmtYM(c.start)} ~ {c.end ? fmtYM(c.end) : '재직 중'} <span className="text-xs text-slate-400">({fmtMonths(monthsOf(c.start, c.end || BASE_DATE.slice(0, 7)))})</span></td>
                      <td className={`${ttd} m-grow order-1 font-medium`}>{c.company}</td><td className={`${ttd} order-4 ${c.dept ? '' : 'm-hide'}`}>{c.dept || '-'}</td><td className={`${ttd} order-5 ${c.position ? '' : 'm-hide'}`}>{c.position || '-'}</td><td className={`${ttd} m-full order-6`}>{c.duty}</td><td className={`${ttd} order-2 text-xs md:text-sm`}>{c.employment}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </>
          )}
          {tab === 'edu' && (
            <table className="m-cards m-flush w-full">
              <thead><tr><th className={tth}>기간</th><th className={tth}>학교명</th><th className={tth}>구분</th><th className={tth}>전공</th><th className={tth}>상태</th></tr></thead>
              <tbody>
                {visibleEducations(p.educations).map((e) => (
                  <tr key={e.school + e.level}>
                    <td className={`${ttd} order-3 whitespace-nowrap`}>{fmtYM(e.start)} ~ {fmtYM(e.end) || '-'}</td>
                    <td className={`${ttd} m-grow order-1 font-medium`}>{e.school}{e === finalEducation(p.educations) && <span className="ml-1.5 rounded bg-brand-50 px-1.5 py-0.5 text-[10px] text-brand-700">최종</span>}</td>
                    <td className={`${ttd} order-4`}>{e.level}</td><td className={`${ttd} order-5 ${e.major ? '' : 'm-hide'}`}>{e.major || '-'}</td><td className={`${ttd} order-2 text-xs md:text-sm`}>{e.status}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}
          {tab === 'cert' && (
            <div className="space-y-6">
              <div>
                <h4 className="mb-1 text-sm font-semibold">자격증</h4>
                {p.certificates.length ? (
                  <table className="m-cards m-flush w-full">
                    <thead><tr><th className={tth}>자격증명</th><th className={tth}>구분</th><th className={tth}>발급기관</th><th className={tth}>취득일</th></tr></thead>
                    <tbody>{p.certificates.map((c) => <tr key={c.name}><td className={`${ttd} m-grow order-1 font-medium`}>{c.name}</td><td className={`${ttd} order-3`}>{c.kind}</td><td className={`${ttd} order-4`}>{c.issuer}</td><td className={`${ttd} order-2 text-xs md:text-sm`}>{fmtYM(c.acquired) || '-'}</td></tr>)}</tbody>
                  </table>
                ) : <div className="text-xs text-slate-500">등록된 자격증이 없습니다.</div>}
              </div>
              <div>
                <h4 className="mb-1 text-sm font-semibold">교육</h4>
                {p.trainings.length ? (
                  <table className="m-cards m-flush w-full">
                    <thead><tr><th className={tth}>기간</th><th className={tth}>과정명</th><th className={tth}>교육기관</th><th className={tth}>관련 기술</th><th className={tth}>이수</th></tr></thead>
                    <tbody>{p.trainings.map((t) => <tr key={t.name}><td className={`${ttd} order-3 whitespace-nowrap`}>{fmtYM(t.start)} ~ {fmtYM(t.end)}</td><td className={`${ttd} m-grow order-1 font-medium`}>{t.name}</td><td className={`${ttd} order-4`}>{t.institute}</td><td className={`${ttd} m-full order-5 text-xs text-slate-500 md:text-sm md:text-inherit`}>{t.skills}</td><td className={`${ttd} order-2 text-xs md:text-sm`}>{t.completed ? '이수' : '미이수'}</td></tr>)}</tbody>
                  </table>
                ) : <div className="text-xs text-slate-500">등록된 교육이 없습니다.</div>}
              </div>
            </div>
          )}
          {tab === 'skills' && (
            <div className="flex flex-wrap gap-2">
              {p.skills.map((s) => (
                <span key={s.code} className="rounded-lg border border-slate-200 px-3 py-1.5"><b>{skillName(s.code)}</b> <span className="text-xs text-slate-500">{s.years}년 · {s.level}</span></span>
              ))}
            </div>
          )}
          {tab === 'history' && (
            <ul className="space-y-2">
              {mine.filter((a) => isLive(a, projects)).map((a) => {
                const pr = projects.find((x) => x.id === a.projectId)
                return (
                  <li key={a.id} className="rounded-lg border border-dashed border-brand-500/40 bg-brand-50/40 p-3">
                    <div className="font-semibold">{pr?.name} <span className="ml-1 rounded bg-brand-50 px-1.5 py-0.5 text-[10px] text-brand-700">{a.start > BASE_DATE ? '투입 예정' : '진행 중'}</span> <span className="text-xs font-normal text-slate-500">{pr?.client} / {pr?.domain} / {a.role}</span></div>
                    <div className="mt-0.5 text-xs text-slate-500">{fmtDot(a.start)} ~ {fmtDot(a.end)} · 투입 데이터 (종료 처리 시 이력으로 옮겨짐)</div>
                  </li>
                )
              })}
              {p.history.map((h) => (
                <li key={h.name} className="rounded-lg border border-slate-200 p-3">
                  <div className="font-semibold">{h.name} <span className="text-xs font-normal text-slate-500">{h.client} / {h.domain} / {h.role}</span></div>
                  <div className="mt-0.5 text-xs text-slate-500">{fmtYM(h.start)} ~ {fmtYM(h.end)} · 소속 {h.company}</div>
                  <div className="mt-1 text-slate-700">{h.description}</div>
                  <div className="mt-1 text-xs text-slate-500">{h.skills.map(skillName).join(', ')}</div>
                </li>
              ))}
            </ul>
          )}
          {tab === 'assign' && (mine.length ? (
            <table className="m-cards m-flush w-full">
              <thead className="text-left text-xs text-slate-500"><tr><th className="py-1.5">프로젝트</th><th>기간</th><th>역할</th><th>상태</th></tr></thead>
              <tbody>
                {mine.map((a) => {
                  const pr = projects.find((x) => x.id === a.projectId)
                  const st = !isLive(a, projects) ? '종료' : a.start > BASE_DATE ? '예정' : a.end <= addDays(BASE_DATE, 30) ? '종료 임박' : '진행'
                  return (
                    <tr key={a.id} className="border-t border-slate-100">
                      <td className="m-grow order-1 py-2"><button onClick={() => go({ name: 'library', tab: 'projects', projectId: a.projectId })} className="text-left hover:underline">{pr?.name}</button></td>
                      <td className="order-3 text-xs">{fmtDot(a.start)} ~ {fmtDot(a.end)}</td><td className="order-4 text-xs">{a.role}</td><td className="order-2 text-xs">{st}</td>
                    </tr>
                  )
                })}
              </tbody>
            </table>
          ) : <div className="text-slate-500">투입 기록이 없습니다.</div>)}
        </div>
      </Card>
      {modal === 'edit' && <PersonEditModal person={p} onClose={() => setModal('')} />}
      {modal === 'delete' && (
        <ConfirmModal title={`인력 삭제: ${p.name}`} confirmLabel="삭제" onClose={() => setModal('')} onConfirm={() => { deletePerson(p.id); go({ name: 'library', tab: 'people' }) }}>
          <p><b>{p.name}</b> 님의 정보와 투입 {mine.length}건이 함께 삭제됩니다.{projects.some((x) => x.pm === p.id) && ' PM으로 지정된 프로젝트는 PM이 비게 됩니다.'}</p>
          <p className="text-xs text-slate-500">목업에서는 새로고침하면 원래 데이터로 돌아옵니다. 실제 서비스에서는 퇴사 / 계약 종료 같은 상태 변경을 기본으로 하고, 삭제는 잘못 등록한 경우에만 쓰는 것을 권장합니다.</p>
        </ConfirmModal>
      )}
    </div>
  )
}

function ProjectList() {
  const { projects, assignments, people, go } = useStore()
  const [status, setStatus] = useState<'' | Project['status']>('')
  const list = projects
    .filter((p) => !status || p.status === status)
    .sort((a, b) => ORDER.indexOf(a.status) - ORDER.indexOf(b.status) || a.start.localeCompare(b.start))
  const [adding, setAdding] = useState(false)
  return (
    <Card>
      <div className="flex flex-wrap items-center gap-2 border-b border-slate-100 p-3 text-xs">
        <Button variant="primary" onClick={() => setAdding(true)}>+ 프로젝트 등록</Button>
        {(['', '진행', '예정', '종료'] as const).map((s) => (
          <button key={s} onClick={() => setStatus(s)} className={`rounded-full px-3 py-1 ${status === s ? 'bg-brand-900 text-white' : 'bg-slate-100 text-slate-600'}`}>
            {s || '전체'} {s ? projects.filter((p) => p.status === s).length : projects.length}
          </button>
        ))}
      </div>
      <table className="m-cards w-full text-sm">
        <thead className="bg-slate-50 text-left text-xs text-slate-500">
          <tr><th className="px-4 py-2">프로젝트</th><th className="px-4 py-2">고객사 / 도메인</th><th className="px-4 py-2">기간</th><th className="px-4 py-2">PM</th><th className="px-4 py-2">충원</th><th className="px-4 py-2">상태</th></tr>
        </thead>
        <tbody>
          {list.map((p) => {
            const f = fillOf(p, assignments)
            const pct = f.need ? Math.round((f.have / f.need) * 100) : 0
            return (
              <tr key={p.id} onClick={() => go({ name: 'library', tab: 'projects', projectId: p.id })} className="cursor-pointer border-t border-slate-100 hover:bg-slate-50">
                <td className="m-grow order-1 px-4 py-2.5 font-semibold">{p.name}</td>
                <td className="order-3 px-4 py-2.5 text-xs text-slate-600">{p.client} / {p.domain}</td>
                <td className="order-4 px-4 py-2.5 text-xs whitespace-nowrap">{fmtDot(p.start)} ~ {fmtDot(p.end)}</td>
                <td data-l="· PM" className="order-5 px-4 py-2.5 text-xs">{people.find((x) => x.id === p.pm)?.name ?? <span className="text-slate-400">미지정</span>}</td>
                <td data-l="충원" className="m-full order-6 w-36 px-4 py-2.5 text-xs [&>div]:inline-flex [&>div]:w-[calc(100%-2.5rem)] md:[&>div]:flex md:[&>div]:w-auto">
                  <div className="flex items-center gap-2">
                    <div className="h-1.5 flex-1 rounded-full bg-slate-200"><div className={`h-full rounded-full ${pct >= 100 ? 'bg-emerald-500' : pct >= 60 ? 'bg-brand-500' : 'bg-amber-500'}`} style={{ width: `${Math.min(100, pct)}%` }} /></div>
                    <span className={f.gap && p.status !== '종료' ? 'font-semibold text-amber-700' : ''}>{f.have}/{f.need}</span>
                  </div>
                </td>
                <td className="order-2 px-4 py-2.5 text-xs"><StatusBadge s={p.status} /></td>
              </tr>
            )
          })}
        </tbody>
      </table>
      {adding && <ProjectEditModal onClose={() => setAdding(false)} onSaved={(id) => go({ name: 'library', tab: 'projects', projectId: id })} />}
    </Card>
  )
}

const fmtStamp = (iso: string) => {
  const d = new Date(iso)
  const p2 = (n: number) => String(n).padStart(2, '0')
  return `${d.getFullYear()}.${p2(d.getMonth() + 1)}.${p2(d.getDate())} ${p2(d.getHours())}:${p2(d.getMinutes())}`
}

const STATE_STYLE: Record<WorkState, string> = {
  '투입 중': 'bg-sky-50 text-sky-700',
  대기: 'bg-emerald-50 text-emerald-700',
  외부: 'bg-slate-100 text-slate-500',
}

const ORDER: Project['status'][] = ['진행', '예정', '종료']
const StatusBadge = ({ s }: { s: Project['status'] }) => (
  <span className={`rounded px-1.5 py-0.5 ${s === '진행' ? 'bg-emerald-50 text-emerald-700' : s === '예정' ? 'bg-sky-50 text-sky-700' : 'bg-slate-100 text-slate-500'}`}>{s}</span>
)

function ProjectDetail({ id }: { id: string }) {
  const { projects, assignments, people, go, submit, deleteProject, deleteAssignment } = useStore()
  const p = projects.find((x) => x.id === id)
  const [modal, setModal] = useState<{ kind: '' | 'edit' | 'delete' | 'assign' | 'unassign'; req?: Requirement; id?: string }>({ kind: '' })
  const close = () => setModal({ kind: '' })
  if (!p) return null
  const f = fillOf(p, assignments)
  const name = (pid: string) => people.find((x) => x.id === pid)
  return (
    <div className="space-y-4">
      <button onClick={() => go({ name: 'library', tab: 'projects' })} className="text-xs text-slate-500 hover:text-slate-800">← 프로젝트 목록</button>
      <Card className="flex flex-col items-start gap-3 p-4 sm:flex-row sm:justify-between md:p-5">
        <div>
          <div className="flex items-center gap-2 text-lg font-bold">{p.name} <span className="text-xs font-normal"><StatusBadge s={p.status} /></span></div>
          <div className="mt-1 text-sm text-slate-500">{p.client} · {p.domain} · {fmtDot(p.start)} ~ {fmtDot(p.end)} · PM {name(p.pm ?? '')?.name ?? '미지정'}</div>
        </div>
        <div className="flex flex-wrap gap-1.5">
          <Button size="sm" onClick={() => setModal({ kind: 'edit' })}>수정</Button>
          <Button size="sm" variant="danger" onClick={() => setModal({ kind: 'delete' })}>삭제</Button>
          {p.status !== '종료' && <Button size="sm" onClick={() => submit(`${p.name} 종료 처리`)}>종료 처리</Button>}
          {p.status !== '종료' && <Button size="sm" variant="primary" onClick={() => submit(`${p.name} 인력 구성안 만들어 줘`)}>인력 구성 (AI)</Button>}
        </div>
      </Card>
      <Card className="p-5">
        <SectionTitle right={<span className="text-xs text-slate-500">충원 {f.have}/{f.need}</span>}>필요 인력</SectionTitle>
        <table className="m-cards m-flush w-full text-sm">
          <thead className="text-left text-xs text-slate-500"><tr><th className="py-1.5">역할</th><th>필요 기술</th><th>기간</th><th>배정 / 필요</th><th>배정 인원</th></tr></thead>
          <tbody>
            {f.rows.map(({ req, assigned, gap }) => (
              <tr key={req.id} className="border-t border-slate-100 align-top">
                <td className="m-grow order-1 py-2 font-medium">{req.role}</td>
                <td className="m-full order-4 py-2 text-xs text-slate-500 md:text-inherit">{req.skills.map(skillName).join(', ')}</td>
                <td className="order-3 py-2 text-xs whitespace-nowrap">{fmtDot(req.start)} ~ {fmtDot(req.end)}</td>
                <td data-l="배정" className={`order-2 py-2 text-xs ${gap && p.status !== '종료' ? 'font-semibold text-amber-700' : ''}`}>{req.count - gap}/{req.count}</td>
                <td className="m-full order-5 py-2 text-xs">
                  <div className="flex flex-wrap items-center gap-1">
                    {assigned.map((a) => (
                      <span key={a.id} className="inline-flex items-center gap-1 rounded bg-slate-100 px-1.5 py-0.5">
                        <button onClick={() => go({ name: 'library', tab: 'people', personId: a.personId })} className="hover:underline">
                          {name(a.personId)?.name}{a.start !== req.start || a.end !== req.end ? ` (${fmtDot(a.start)}~${fmtDot(a.end)})` : ''}
                        </button>
                        {p.status !== '종료' && <button onClick={() => setModal({ kind: 'unassign', id: a.id })} className="text-slate-400 hover:text-rose-600" aria-label="투입 해제">×</button>}
                      </span>
                    ))}
                    {p.status !== '종료' && <button onClick={() => setModal({ kind: 'assign', req })} className="rounded border border-dashed border-slate-300 px-1.5 py-0.5 text-brand-500 hover:border-brand-500">+ 배정</button>}
                    {p.status === '종료' && !assigned.length && <span className="text-slate-400">-</span>}
                  </div>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
        {f.unassigned.length > 0 && <div className="mt-2 text-xs text-slate-500">역할 미지정 투입: {f.unassigned.map((a) => name(a.personId)?.name).join(', ')}</div>}
        {p.status !== '종료' && <div className="mt-3 text-xs text-slate-400">기간은 수정 버튼 또는 입력창에서 바꿀 수 있음. 예) "{p.name} 종료일 {Number(p.end.slice(5, 7)) % 12 + 1}월 말로 연장"</div>}
      </Card>
      {modal.kind === 'edit' && <ProjectEditModal project={p} onClose={close} />}
      {modal.kind === 'assign' && modal.req && <AssignModal project={p} req={modal.req} onClose={close} />}
      {modal.kind === 'unassign' && (() => {
        const a = assignments.find((x) => x.id === modal.id)
        return a ? (
          <ConfirmModal title="투입 해제" confirmLabel="해제" onClose={close} onConfirm={() => deleteAssignment(a.id)}>
            <p><b>{name(a.personId)?.name}</b> 님의 <b>{p.name}</b> 투입({fmtDot(a.start)} ~ {fmtDot(a.end)})을 해제합니다.</p>
          </ConfirmModal>
        ) : null
      })()}
      {modal.kind === 'delete' && (
        <ConfirmModal title={`프로젝트 삭제: ${p.name}`} confirmLabel="삭제" onClose={close} onConfirm={() => { deleteProject(p.id); go({ name: 'library', tab: 'projects' }) }}>
          <p><b>{p.name}</b>와 투입 {assignments.filter((a) => a.projectId === p.id).length}건이 함께 삭제됩니다.</p>
          {p.status === '종료' && <p className="text-xs text-slate-500">이미 인력별 프로젝트 이력으로 옮겨진 기록은 남습니다.</p>}
          <p className="text-xs text-slate-500">목업에서는 새로고침하면 원래 데이터로 돌아옵니다.</p>
        </ConfirmModal>
      )}
    </div>
  )
}

function Artifacts() {
  const { artifacts, go } = useStore()
  if (!artifacts.length) return <Card className="p-10 text-center text-sm text-slate-500">아직 만든 산출물이 없습니다. 홈에서 요청하면 결과가 여기에 쌓입니다.</Card>
  return (
    <Card>
      <table className="m-cards w-full text-sm">
        <thead className="bg-slate-50 text-left text-xs text-slate-500">
          <tr><th className="px-4 py-2">산출물</th><th className="px-4 py-2">종류</th><th className="px-4 py-2">요청</th><th className="px-4 py-2">시각</th><th /></tr>
        </thead>
        <tbody>
          {artifacts.map((a) => (
            <tr key={a.id} className="border-t border-slate-100">
              <td className="m-grow order-1 px-4 py-2.5 font-medium">{a.title}</td>
              <td className="order-3 px-4 py-2.5 text-xs">{a.type}</td>
              <td className="m-full order-5 max-w-xs truncate px-4 py-2.5 text-xs text-slate-500">{a.request}</td>
              <td className="order-4 px-4 py-2.5 text-xs text-slate-500">{fmtStamp(a.createdAt)}</td>
              <td className="order-2 px-4 py-2.5 text-right">{a.workId && <Button size="sm" onClick={() => go({ name: 'work', focusId: a.workId, highlight: true })}>보기</Button>}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </Card>
  )
}
