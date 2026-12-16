import { useState } from 'react'
import { skillCodes } from '../../data/mock'
import { careerYearsOf, checkCareers, describeEdu, finalEducation, fmtMonths, totalCareerMonths } from '../../lib/career'
import { skillName, useStore } from '../../store'
import type { CareerItem, Certificate, EducationItem, Person, PersonSkill, ProjectHistory, Training, WorkItem } from '../../types'
import { ItemsEditor } from '../ItemsEditor'
import { Button, Icon, TypeBadge } from '../ui'

const warnIdx = (low: string[], section: string) =>
  low.filter((k) => k.startsWith(section + ':')).map((k) => Number(k.split(':')[1]))

export function ResumeExtractCard({ work }: { work: WorkItem }) {
  const { savePerson, people, go } = useStore()
  const ex = work.extracted!
  const [p, setP] = useState<Person>(ex.person)
  const [mode, setMode] = useState<'new' | 'update'>(ex.duplicateOf ? 'update' : 'new')
  const dup = people.find((x) => x.id === ex.duplicateOf)
  const low = ex.lowConfidence
  const set = <K extends keyof Person>(k: K, v: Person[K]) => setP((x) => ({ ...x, [k]: v }))
  const setSkill = (i: number, s: Partial<PersonSkill>) => set('skills', p.skills.map((x, j) => (j === i ? { ...x, ...s } : x)))

  const months = totalCareerMonths(p.careers)
  const checks = checkCareers(p.careers)
  const final = finalEducation(p.educations)
  const companies = [...new Set(p.careers.map((c) => c.company).filter(Boolean))]

  if (work.saved) {
    const id = mode === 'update' && dup ? dup.id : p.id
    return (
      <div className="flex items-center justify-between rounded-lg bg-emerald-50 px-4 py-3 text-sm text-emerald-800">
        <span className="flex items-center gap-2"><Icon name="check" /> {p.name} 님 정보를 {mode === 'update' ? '갱신' : '등록'}했습니다.</span>
        <Button size="sm" onClick={() => go({ name: 'library', tab: 'people', personId: id })}>인력 상세 보기</Button>
      </div>
    )
  }

  const basic = 'w-full rounded border border-slate-200 px-2 py-1 text-xs outline-none focus:border-brand-500'

  return (
    <div className="space-y-4">
      {dup && (
        <div className="flex items-start gap-2 rounded-lg border border-amber-200 bg-amber-50 px-3 py-2.5 text-sm text-amber-800">
          <Icon name="alert" className="mt-0.5 h-4 w-4 shrink-0" />
          <div className="flex-1">
            이미 등록된 <b>{dup.name}</b> ({dup.id}, {dup.type}) 님과 같은 사람일 수 있습니다. (이름 / 이메일 일치)
            <div className="mt-2 flex gap-3 text-xs">
              <label className="flex items-center gap-1"><input type="radio" checked={mode === 'update'} onChange={() => setMode('update')} /> 기존 정보 갱신</label>
              <label className="flex items-center gap-1"><input type="radio" checked={mode === 'new'} onChange={() => setMode('new')} /> 새 인력으로 등록</label>
            </div>
          </div>
        </div>
      )}

      <div className="grid gap-5 lg:grid-cols-[2fr_3fr]">
        <div>
          <div className="mb-2 flex items-center justify-between">
            <h4 className="text-sm font-semibold">원문</h4>
            <span className="text-[11px] text-slate-400">{ex.fileName}</span>
          </div>
          <pre className="sticky top-4 max-h-[720px] overflow-auto whitespace-pre-wrap rounded-lg bg-slate-50 p-3 font-sans text-xs leading-relaxed text-slate-600">{ex.rawText}</pre>
        </div>

        <div className="space-y-5">
          <section>
            <div className="mb-2 flex items-center justify-between">
              <h4 className="text-sm font-semibold">인적 사항</h4>
              <TypeBadge t={p.type} />
            </div>
            <div className="grid grid-cols-4 gap-2">
              {([['이름', 'name'], ['연락처', 'phone'], ['이메일', 'email']] as const).map(([l, k]) => (
                <label key={k} className={k === 'email' ? 'col-span-2' : ''}>
                  <span className="mb-0.5 block text-[10px] text-slate-500">{l}</span>
                  <input value={p[k]} onChange={(e) => set(k, e.target.value)} className={basic} />
                </label>
              ))}
              <label>
                <span className="mb-0.5 block text-[10px] text-slate-500">구분</span>
                <select value={p.type} onChange={(e) => set('type', e.target.value as Person['type'])} className={basic}>
                  <option>인재풀</option><option>프리랜서</option><option>정규직</option>
                </select>
              </label>
            </div>
            <div className="mt-2 flex gap-4 rounded-md bg-slate-50 px-3 py-2 text-xs text-slate-600">
              <span>총 경력 <b className="text-slate-900">{fmtMonths(months)}</b> <span className="text-slate-400">(경력 기간에서 자동 계산)</span></span>
              <span>최종학력 <b className="text-slate-900">{describeEdu(final)}</b></span>
            </div>
          </section>

          <ItemsEditor<CareerItem>
            title="경력"
            items={p.careers}
            onChange={(v) => set('careers', v)}
            warnRows={warnIdx(low, 'careers')}
            blank={() => ({ company: '', dept: '', position: '', duty: '', start: '', end: '', employment: '정규직' })}
            notes={checks.length > 0 && (
              <div className="mb-1.5 space-y-1">
                {checks.map((c) => (
                  <div key={c.text} className={`flex items-center gap-1.5 rounded px-2 py-1 text-[11px] ${c.type === '공백' ? 'bg-sky-50 text-sky-700' : 'bg-amber-50 text-amber-700'}`}>
                    <Icon name="alert" className="h-3 w-3" /> {c.text}
                  </div>
                ))}
              </div>
            )}
            fields={[
              { key: 'company', label: '회사명', span: 2 },
              { key: 'dept', label: '부서' },
              { key: 'employment', label: '고용 형태', type: 'select', options: ['정규직', '계약직', '프리랜서'] },
              { key: 'position', label: '직위 / 직책' },
              { key: 'duty', label: '담당 직무' },
              { key: 'start', label: '입사', type: 'month' },
              { key: 'end', label: '퇴사', type: 'monthOrNow', placeholder: '재직 중' },
            ]}
          />

          <ItemsEditor<EducationItem>
            title="학력"
            items={p.educations}
            onChange={(v) => set('educations', v)}
            warnRows={warnIdx(low, 'educations')}
            blank={() => ({ school: '', level: '대학교', major: '', start: '', end: '', status: '졸업' })}
            fields={[
              { key: 'school', label: '학교명', span: 2 },
              { key: 'level', label: '구분', type: 'select', options: ['고등학교', '전문대학', '대학교', '대학원(석사)', '대학원(박사)'] },
              { key: 'status', label: '상태', type: 'select', options: ['졸업', '졸업예정', '재학', '수료', '중퇴'] },
              { key: 'major', label: '전공', span: 2 },
              { key: 'start', label: '입학', type: 'month' },
              { key: 'end', label: '졸업', type: 'month' },
            ]}
          />

          <ItemsEditor<Certificate>
            title="자격증"
            items={p.certificates}
            onChange={(v) => set('certificates', v)}
            warnRows={warnIdx(low, 'certificates')}
            blank={() => ({ name: '', issuer: '', acquired: '', kind: '국가기술' })}
            fields={[
              { key: 'name', label: '자격증명' },
              { key: 'issuer', label: '발급기관' },
              { key: 'kind', label: '구분', type: 'select', options: ['국가기술', '국가전문', '국가공인', '민간', '국제'] },
              { key: 'acquired', label: '취득일', type: 'month' },
            ]}
          />

          <ItemsEditor<Training>
            title="교육"
            items={p.trainings}
            onChange={(v) => set('trainings', v)}
            warnRows={warnIdx(low, 'trainings')}
            blank={() => ({ name: '', institute: '', start: '', end: '', completed: true, skills: '' })}
            fields={[
              { key: 'name', label: '과정명', span: 2 },
              { key: 'institute', label: '교육기관', span: 2 },
              { key: 'start', label: '시작', type: 'month' },
              { key: 'end', label: '종료', type: 'month' },
              { key: 'skills', label: '관련 기술' },
              { key: 'completed', label: '이수', type: 'check' },
            ]}
          />

          <ItemsEditor<ProjectHistory>
            title="프로젝트 이력"
            items={p.history}
            onChange={(v) => set('history', v)}
            warnRows={warnIdx(low, 'history')}
            blank={() => ({ name: '', company: companies[0] ?? '', client: '', domain: '금융', start: '', end: '', role: '', description: '', skills: [] })}
            fields={[
              { key: 'name', label: '프로젝트명', span: 2 },
              { key: 'company', label: '소속 회사', type: 'select', options: companies.length ? companies : [''] },
              { key: 'client', label: '고객사' },
              { key: 'start', label: '시작', type: 'month' },
              { key: 'end', label: '종료', type: 'month' },
              { key: 'role', label: '역할' },
              { key: 'domain', label: '도메인', type: 'select', options: ['금융', '커머스', '공공', '통신', '제조', '의료'] },
              { key: 'description', label: '수행 내용', span: 4 },
            ]}
          />

          <section>
            <div className="mb-2 flex items-center justify-between">
              <h4 className="text-sm font-semibold">기술 <span className="font-normal text-slate-400">{p.skills.length}건 (기술 코드로 정규화됨)</span></h4>
              <button onClick={() => set('skills', [...p.skills, { code: skillCodes[0].code, years: 1, level: '초급' }])} className="text-xs text-brand-500 hover:underline">+ 추가</button>
            </div>
            <div className="grid grid-cols-2 gap-1.5">
              {p.skills.map((s, i) => {
                const warn = low.includes('skill:' + s.code)
                return (
                  <div key={i} className={`flex items-center gap-1.5 rounded-md border px-2 py-1 text-xs ${warn ? 'border-amber-300 bg-amber-50' : 'border-slate-200'}`}>
                    <select value={s.code} onChange={(e) => setSkill(i, { code: e.target.value })} className="min-w-0 flex-1 bg-transparent py-0.5" title={skillName(s.code)}>
                      {skillCodes.map((c) => <option key={c.code} value={c.code}>{c.name}</option>)}
                    </select>
                    <input type="number" value={s.years} onChange={(e) => setSkill(i, { years: Number(e.target.value) })} className="w-10 rounded border border-slate-200 px-1 text-right" />년
                    <select value={s.level} onChange={(e) => setSkill(i, { level: e.target.value as PersonSkill['level'] })} className="bg-transparent">
                      <option>초급</option><option>중급</option><option>고급</option><option>특급</option>
                    </select>
                    {warn && <span className="text-[10px] text-amber-700">근거 약함</span>}
                    <button onClick={() => set('skills', p.skills.filter((_, j) => j !== i))} className="text-slate-400 hover:text-rose-600">×</button>
                  </div>
                )
              })}
            </div>
          </section>
        </div>
      </div>

      <div className="flex items-center justify-between border-t border-slate-100 pt-3">
        <span className="text-xs text-slate-500">노란색 항목은 AI 확신도가 낮습니다. 원문과 대조한 뒤 저장하세요.</span>
        <Button variant="primary" onClick={() => savePerson(work.id, { ...p, careerYears: careerYearsOf(p.careers) }, mode === 'update' ? dup?.id : undefined)}>
          <Icon name="check" /> 확인 후 {mode === 'update' && dup ? '갱신' : '저장'}
        </Button>
      </div>
    </div>
  )
}
