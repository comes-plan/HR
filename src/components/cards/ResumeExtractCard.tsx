import { useState } from 'react'
import { careerYearsOf } from '../../lib/career'
import { useStore } from '../../store'
import type { Person, WorkItem } from '../../types'
import { PersonForm } from '../PersonForm'
import { Button, Icon } from '../ui'

export function ResumeExtractCard({ work }: { work: WorkItem }) {
  const { savePerson, people, go } = useStore()
  const ex = work.extracted!
  const [p, setP] = useState<Person>(ex.person)
  const [mode, setMode] = useState<'new' | 'update'>(ex.duplicateOf ? 'update' : 'new')
  const dup = people.find((x) => x.id === ex.duplicateOf)
  const low = ex.lowConfidence

  if (work.saved) {
    const id = mode === 'update' && dup ? dup.id : p.id
    return (
      <div className="flex flex-col gap-2 rounded-lg bg-emerald-50 px-4 py-3 text-sm text-emerald-800 sm:flex-row sm:items-center sm:justify-between">
        <span className="flex items-center gap-2"><Icon name="check" /> {p.name} 님 정보를 {mode === 'update' ? '갱신' : '등록'}했습니다.</span>
        <Button size="sm" onClick={() => go({ name: 'library', tab: 'people', personId: id })}>인력 상세 보기</Button>
      </div>
    )
  }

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
          <div className="mb-2 rounded-md bg-slate-100 px-2.5 py-1.5 text-[11px] text-slate-500">목업: 첨부한 파일을 읽지 않고, 준비된 샘플로 초안을 만듭니다.</div>
          <pre className="sticky top-4 max-h-[720px] overflow-auto whitespace-pre-wrap rounded-lg bg-slate-50 p-3 font-sans text-xs leading-relaxed text-slate-600">{ex.rawText}</pre>
        </div>

        <PersonForm value={p} onChange={setP} low={low} />
      </div>

      <div className="flex flex-col gap-2 border-t border-slate-100 pt-3 sm:flex-row sm:items-center sm:justify-between">
        <span className="text-xs text-slate-500">노란색 항목은 AI 확신도가 낮습니다. 원문과 대조한 뒤 저장하세요.</span>
        <Button variant="primary" onClick={() => savePerson(work.id, { ...p, careerYears: careerYearsOf(p.careers) }, mode === 'update' ? dup?.id : undefined)}>
          <Icon name="check" /> 확인 후 {mode === 'update' && dup ? '갱신' : '저장'}
        </Button>
      </div>
    </div>
  )
}
