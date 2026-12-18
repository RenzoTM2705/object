import { useEffect } from 'react'
import { useLocaleStore } from '@/i18n/locale'
import { MobileDrawer } from '@/features/configurator/MobileDrawer'
import { PartPanel } from '@/features/configurator/PartPanel'
import { Stage } from '@/features/configurator/Stage'
import { TopBar } from '@/features/configurator/TopBar'
import { NoticeToast } from './NoticeToast'

export function App() {
  const locale = useLocaleStore((s) => s.locale)

  useEffect(() => {
    document.documentElement.lang = locale
  }, [locale])

  return (
    <div className="flex h-dvh flex-col">
      <TopBar />
      <div className="grid min-h-0 flex-1 grid-cols-1 grid-rows-[1fr] lg:grid-cols-[18rem_1fr]">
        <PartPanel />
        <main className="flex min-h-0 min-w-0 flex-col">
          <Stage />
          <MobileDrawer />
        </main>
      </div>
      <NoticeToast />
    </div>
  )
}
