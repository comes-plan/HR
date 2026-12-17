import { BASE_DATE } from '../data/mock'
import { fmtDot } from '../lib/date'
import { useStore, type Page } from '../store'
import { Icon } from './ui'

const NAV: { key: Page['name']; label: string; icon: string; page: Page }[] = [
  { key: 'home', label: '홈', icon: 'home', page: { name: 'home' } },
  { key: 'work', label: '작업', icon: 'spark', page: { name: 'work' } },
  { key: 'library', label: '자료실', icon: 'folder', page: { name: 'library', tab: 'people' } },
  { key: 'admin', label: '관리', icon: 'gear', page: { name: 'admin' } },
]

export function Sidebar() {
  const { page, go, works } = useStore()
  return (
    <>
    {/* 데스크톱: 왼쪽 메뉴 */}
    <aside className="fixed inset-y-0 left-0 hidden w-56 flex-col bg-brand-900 text-slate-300 md:flex">
      <div className="px-5 py-6">
        <div className="text-lg font-bold tracking-tight text-white">
          COMES <span className="text-gold-400">HR</span>
        </div>
        <div className="mt-0.5 text-[11px] text-slate-400">인력 / 투입 관리 목업</div>
      </div>
      <nav className="flex-1 space-y-1 px-3">
        {NAV.map((n) => {
          const active = page.name === n.key
          return (
            <button
              key={n.key}
              onClick={() => go(n.page)}
              className={`flex w-full items-center gap-3 rounded-lg px-3 py-2.5 text-sm transition-colors ${active ? 'bg-white/10 font-semibold text-white' : 'hover:bg-white/5 hover:text-white'}`}
            >
              <Icon name={n.icon} />
              {n.label}
              {n.key === 'work' && works.length > 0 && (
                <span className="ml-auto rounded-full bg-gold-400/20 px-2 text-[11px] text-gold-400">{works.length}</span>
              )}
            </button>
          )
        })}
      </nav>
      <div className="space-y-1 border-t border-white/10 px-5 py-4 text-[11px] text-slate-400">
        <div>기준일 {fmtDot(BASE_DATE)}</div>
        <div className="flex items-center gap-1.5">
          <Icon name="user" className="h-3.5 w-3.5" /> 인사 관리자
        </div>
      </div>
    </aside>

    {/* 모바일: 위쪽 바 + 아래쪽 탭 */}
    <header className="sticky top-0 z-30 flex items-center justify-between bg-brand-900 px-4 py-3 md:hidden">
      <button onClick={() => go({ name: 'home' })} className="text-base font-bold tracking-tight text-white">
        COMES <span className="text-gold-400">HR</span>
      </button>
      <span className="text-[11px] text-slate-400">기준일 {fmtDot(BASE_DATE)}</span>
    </header>
    <nav className="fixed inset-x-0 bottom-0 z-40 grid h-14 grid-cols-4 border-t border-slate-200 bg-white md:hidden">
      {NAV.map((n) => {
        const active = page.name === n.key
        return (
          <button key={n.key} onClick={() => go(n.page)} className={`relative flex flex-col items-center justify-center gap-0.5 text-[11px] ${active ? 'font-semibold text-brand-900' : 'text-slate-500'}`}>
            <Icon name={n.icon} className="h-5 w-5" />
            {n.label}
            {n.key === 'work' && works.length > 0 && <span className="absolute top-1.5 right-[30%] rounded-full bg-gold-400 px-1.5 text-[10px] leading-4 text-white">{works.length}</span>}
          </button>
        )
      })}
    </nav>
    </>
  )
}
