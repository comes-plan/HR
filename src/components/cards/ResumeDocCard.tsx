import { isLive } from '../../lib/project'
import { useRef, useState } from 'react'
import { BASE_DATE } from '../../data/mock'
import { describeEdu, finalEducation, fmtMonths, fmtYM, monthsOf, totalCareerMonths, visibleEducations } from '../../lib/career'
import { fmtDot } from '../../lib/date'
import { orgOf, skillName, useStore } from '../../store'
import type { WorkItem } from '../../types'
import { Button, Icon, downloadText, printElement } from '../ui'

export function ResumeDocCard({ work }: { work: WorkItem }) {
  const { people, updateWork, assignments, projects } = useStore()
  const [pick, setPick] = useState('')
  const [withTraining, setWithTraining] = useState(true)
  const docRef = useRef<HTMLDivElement>(null)
  const p = people.find((x) => x.id === work.resumePersonId)

  if (!p) {
    return (
      <div className="flex items-center gap-2 text-sm">
        <span className="text-slate-600">누구의 이력서를 만들까요?</span>
        <select value={pick} onChange={(e) => setPick(e.target.value)} className="rounded-md border border-slate-200 px-2 py-1.5 text-sm">
          <option value="">인력 선택</option>
          {people.map((x) => <option key={x.id} value={x.id}>{x.name} ({x.type})</option>)}
        </select>
        <Button variant="primary" size="sm" disabled={!pick} onClick={() => updateWork(work.id, { resumePersonId: pick })}>만들기</Button>
      </div>
    )
  }

  const toWord = () => {
    const html = `<html><head><meta charset="utf-8"></head><body>${docRef.current?.innerHTML ?? ''}</body></html>`
    downloadText(`제안용이력서_${p.name}.doc`, html, 'application/msword')
  }

  const ongoing = assignments
    .filter((a) => a.personId === p.id && isLive(a, projects))
    .sort((a, b) => b.start.localeCompare(a.start))
    .map((a) => ({ a, pr: projects.find((x) => x.id === a.projectId) }))
  const th = 'border border-slate-300 bg-slate-100 px-2 py-1.5 text-left font-semibold'
  const td = 'border border-slate-300 px-2 py-1.5 align-top'
  const h2 = 'mb-2 font-semibold text-brand-900'
  const tbl = 'mb-6 w-full border-collapse text-[12px]'

  return (
    <div className="space-y-3">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <span className="text-xs text-slate-500">연락처는 제안용 양식 기준으로 표시하지 않습니다. 학력은 대학 이상만 (최종학력이 고졸이면 고등학교).</span>
        <div className="flex items-center gap-1.5">
          <label className="mr-2 flex items-center gap-1 text-xs text-slate-600"><input type="checkbox" checked={withTraining} onChange={(e) => setWithTraining(e.target.checked)} /> 교육 이수 포함</label>
          <Button size="sm" onClick={() => printElement(docRef.current)}><Icon name="print" className="h-3.5 w-3.5" /> 인쇄 / PDF</Button>
          <Button size="sm" onClick={toWord}><Icon name="download" className="h-3.5 w-3.5" /> Word</Button>
        </div>
      </div>
      <div className="max-h-[640px] overflow-auto rounded-lg bg-slate-100 p-2 md:p-6">
        <div ref={docRef} className="mx-auto max-w-[760px] bg-white p-4 text-[13px] md:p-10 leading-relaxed text-slate-800 shadow">
          <div className="mb-6 flex items-end justify-between border-b-2 border-brand-900 pb-3">
            <div>
              <div className="text-[11px] tracking-widest text-slate-500">PERSONNEL PROFILE</div>
              <h1 className="text-xl font-bold text-brand-900">인력 프로필</h1>
            </div>
            <div className="text-right text-[11px] text-slate-500">COMES<br />작성일 {fmtDot(BASE_DATE)}</div>
          </div>

          <h2 className={h2}>1. 인적 사항</h2>
          <table className={tbl}>
            <tbody>
              <tr><th className={th}>성명</th><td className={td}>{p.name}</td><th className={th}>등급</th><td className={td}>{p.title}</td></tr>
              <tr><th className={th}>총 경력</th><td className={td}>{fmtMonths(totalCareerMonths(p.careers))}</td><th className={th}>최종학력</th><td className={td}>{describeEdu(finalEducation(p.educations))}</td></tr>
            </tbody>
          </table>

          <h2 className={h2}>2. 학력</h2>
          <table className={tbl}>
            <thead><tr><th className={th}>기간</th><th className={th}>학교명</th><th className={th}>전공</th><th className={th}>구분</th></tr></thead>
            <tbody>
              {visibleEducations(p.educations).map((e) => (
                <tr key={e.school + e.level}><td className={`${td} whitespace-nowrap`}>{fmtYM(e.start)} ~ {fmtYM(e.end)}</td><td className={td}>{e.school}</td><td className={td}>{e.major || '-'}</td><td className={td}>{e.level} {e.status}</td></tr>
              ))}
            </tbody>
          </table>

          <h2 className={h2}>3. 경력</h2>
          <table className={tbl}>
            <thead><tr><th className={th}>기간</th><th className={th}>회사명</th><th className={th}>부서 / 직위</th><th className={th}>담당 직무</th></tr></thead>
            <tbody>
              {[...p.careers].sort((a, b) => b.start.localeCompare(a.start)).map((c) => (
                <tr key={c.company + c.start}>
                  <td className={`${td} whitespace-nowrap`}>{fmtYM(c.start)} ~ {c.end ? fmtYM(c.end) : '재직 중'}<br /><span className="text-slate-500">({fmtMonths(monthsOf(c.start, c.end || BASE_DATE.slice(0, 7)))})</span></td>
                  <td className={td}>{c.company}{c.employment !== '정규직' && <span className="text-slate-500"> ({c.employment})</span>}</td>
                  <td className={td}>{[c.dept, c.position].filter(Boolean).join(' / ') || '-'}</td>
                  <td className={td}>{c.duty}</td>
                </tr>
              ))}
            </tbody>
          </table>

          {p.certificates.length > 0 && (
            <>
              <h2 className={h2}>4. 자격증</h2>
              <table className={tbl}>
                <thead><tr><th className={th}>자격증명</th><th className={th}>발급기관</th><th className={th}>취득일</th></tr></thead>
                <tbody>
                  {p.certificates.map((c) => <tr key={c.name}><td className={td}>{c.name}</td><td className={td}>{c.issuer}</td><td className={td}>{fmtYM(c.acquired) || '-'}</td></tr>)}
                </tbody>
              </table>
            </>
          )}

          <h2 className={h2}>{p.certificates.length ? 5 : 4}. 보유 기술</h2>
          <table className={tbl}>
            <thead><tr><th className={th}>기술</th><th className={th}>경험</th><th className={th}>수준</th></tr></thead>
            <tbody>
              {p.skills.map((s) => <tr key={s.code}><td className={td}>{skillName(s.code)}</td><td className={td}>{s.years}년</td><td className={td}>{s.level}</td></tr>)}
            </tbody>
          </table>

          <h2 className={h2}>{p.certificates.length ? 6 : 5}. 주요 프로젝트</h2>
          <table className={tbl}>
            <thead><tr><th className={th}>기간</th><th className={th}>프로젝트 / 고객사</th><th className={th}>소속</th><th className={th}>역할</th><th className={th}>수행 내용</th></tr></thead>
            <tbody>
              {ongoing.map(({ a, pr }) => (
                <tr key={a.id}>
                  <td className={`${td} whitespace-nowrap`}>{fmtYM(a.start.slice(0, 7))} ~ {a.start > BASE_DATE ? '(예정)' : '현재'}</td>
                  <td className={td}><b>{pr?.name}</b><br /><span className="text-slate-500">{pr?.client} / {pr?.domain}</span></td>
                  <td className={td}>{orgOf(p)}</td>
                  <td className={td}>{a.role}</td>
                  <td className={td}>{a.start > BASE_DATE ? '투입 예정' : '수행 중'}</td>
                </tr>
              ))}
              {p.history.map((h) => (
                <tr key={h.name}>
                  <td className={`${td} whitespace-nowrap`}>{fmtYM(h.start)} ~ {fmtYM(h.end)}</td>
                  <td className={td}><b>{h.name}</b><br /><span className="text-slate-500">{h.client} / {h.domain}</span></td>
                  <td className={td}>{h.company}</td>
                  <td className={td}>{h.role}</td>
                  <td className={td}>{h.description}<br /><span className="text-slate-500">{h.skills.map(skillName).join(', ')}</span></td>
                </tr>
              ))}
            </tbody>
          </table>

          {withTraining && p.trainings.length > 0 && (
            <>
              <h2 className={h2}>{p.certificates.length ? 7 : 6}. 교육 이수</h2>
              <table className={tbl}>
                <thead><tr><th className={th}>기간</th><th className={th}>과정명</th><th className={th}>교육기관</th><th className={th}>이수</th></tr></thead>
                <tbody>
                  {p.trainings.map((t) => <tr key={t.name}><td className={`${td} whitespace-nowrap`}>{fmtYM(t.start)} ~ {fmtYM(t.end)}</td><td className={td}>{t.name}</td><td className={td}>{t.institute}</td><td className={td}>{t.completed ? '이수' : '미이수'}</td></tr>)}
                </tbody>
              </table>
            </>
          )}
        </div>
      </div>
    </div>
  )
}
