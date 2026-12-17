import { useState } from 'react'
import { skillCodes, users, vendors } from '../data/mock'
import { useStore } from '../store'
import { Card } from '../components/ui'

export function Admin() {
  const { people } = useStore()
  const [tab, setTab] = useState<'skills' | 'vendors' | 'users'>('skills')
  const th = 'px-4 py-2 text-left text-xs font-medium text-slate-500'
  const td = 'px-4 py-2.5 text-sm border-t border-slate-100'
  return (
    <div className="mx-auto max-w-5xl px-3 py-5 md:px-8 md:py-8">
      <h1 className="text-xl font-bold text-brand-900">관리</h1>
      <p className="mt-1 text-sm text-slate-500">관리자만 보는 설정입니다. 목업에서는 조회만 됩니다.</p>
      <div className="mt-4 mb-4 flex gap-1 overflow-x-auto overflow-y-hidden border-b border-slate-200 md:mt-5 md:mb-5">
        {([['skills', '기술 코드'], ['vendors', '공급업체'], ['users', '사용자 / 권한']] as const).map(([k, l]) => (
          <button key={k} onClick={() => setTab(k)} className={`-mb-px border-b-2 px-4 py-2 text-sm ${tab === k ? 'border-brand-900 font-semibold text-brand-900' : 'border-transparent text-slate-500'}`}>{l}</button>
        ))}
      </div>
      <Card>
        {tab === 'skills' && (
          <table className="m-cards w-full">
            <thead className="bg-slate-50"><tr><th className={th}>코드</th><th className={th}>기술명</th><th className={th}>분류</th><th className={th}>동의어 (AI 정규화에 사용)</th><th className={th}>보유 인원</th></tr></thead>
            <tbody>
              {skillCodes.map((s) => (
                <tr key={s.code}>
                  <td className={`${td} order-3 font-mono text-xs`}>{s.code}</td><td className={`${td} m-grow order-1 font-medium md:font-normal`}>{s.name}</td><td className={`${td} order-4 text-xs`}>{s.category}</td>
                  <td data-l="동의어" className={`${td} m-full order-5 text-xs text-slate-500`}>{s.synonyms.join(', ')}</td>
                  <td className={`${td} order-2 text-xs`}>{people.filter((p) => p.skills.some((x) => x.code === s.code)).length}명</td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
        {tab === 'vendors' && (
          <table className="m-cards w-full">
            <thead className="bg-slate-50"><tr><th className={th}>공급업체</th><th className={th}>연락처</th><th className={th}>소속 인원</th></tr></thead>
            <tbody>
              {vendors.map((v) => (
                <tr key={v.id}><td className={`${td} m-grow order-1 font-medium md:font-normal`}>{v.name}</td><td className={`${td} order-2 text-xs md:text-sm`}>{v.contact}</td><td data-l="소속 인원" className={`${td} m-full order-3 text-xs md:text-sm`}>{people.filter((p) => p.vendor === v.name).map((p) => p.name).join(', ')}</td></tr>
              ))}
            </tbody>
          </table>
        )}
        {tab === 'users' && (
          <table className="m-cards w-full">
            <thead className="bg-slate-50"><tr><th className={th}>계정</th><th className={th}>이름</th><th className={th}>역할</th><th className={th}>권한</th></tr></thead>
            <tbody>
              {users.map((u) => (
                <tr key={u.id}>
                  <td className={`${td} order-3 font-mono text-xs`}>{u.id}</td><td className={`${td} m-grow order-1 font-medium md:font-normal`}>{u.name}</td><td className={`${td} order-2 text-xs md:text-sm`}>{u.role}</td>
                  <td className={`${td} m-full order-4 text-xs text-slate-500`}>{u.role === '관리자' ? '등록 / 수정 / 계약 정보 조회' : '조회만 (계약 정보 제외)'}</td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </Card>
    </div>
  )
}
