import { Sidebar } from './components/Sidebar'
import { Admin } from './pages/Admin'
import { Home } from './pages/Home'
import { Library } from './pages/Library'
import { Work } from './pages/Work'
import { useStore } from './store'

export default function App() {
  const { page } = useStore()
  return (
    <div className="min-h-screen">
      <Sidebar />
      <main className="pb-14 md:ml-56 md:pb-0">
        {page.name === 'home' && <Home />}
        {page.name === 'work' && <Work focusId={page.focusId} highlight={page.highlight} />}
        {page.name === 'library' && <Library page={page} />}
        {page.name === 'admin' && <Admin />}
      </main>
    </div>
  )
}
