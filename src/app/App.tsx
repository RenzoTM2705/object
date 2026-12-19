import { Suspense, lazy, useEffect } from 'react'
import { useLocaleStore, useMessages } from '@/i18n/locale'
import { useConfigurator } from '@/store/configurator'
import { MobileDrawer } from '@/features/configurator/MobileDrawer'
import { PartPanel } from '@/features/configurator/PartPanel'
import { Stage } from '@/features/configurator/Stage'
import { TopBar } from '@/features/configurator/TopBar'
import { useImport } from '@/features/import/importStore'
import { useEditModel } from '@/features/import/editModelStore'
import { useAccountDialog } from '@/features/auth/accountDialogStore'
import { useAuth } from './accounts'
import { NoticeToast } from './NoticeToast'

// Solo se descarga al importar un modelo propio.
const PrepareModelDialog = lazy(() => import('@/features/import/PrepareModelDialog').then((m) => ({ default: m.PrepareModelDialog })))
// Cuentas: solo se descargan al abrir «Cuenta» o al volver del enlace de recuperación.
const AccountDialog = lazy(() => import('@/features/auth/AccountDialog').then((m) => ({ default: m.AccountDialog })))
const RecoveryDialog = lazy(() => import('@/features/auth/RecoveryDialog').then((m) => ({ default: m.RecoveryDialog })))
// Solo se descarga al editar un modelo propio.
const EditModelDialog = lazy(() => import('@/features/import/EditModelDialog').then((m) => ({ default: m.EditModelDialog })))

export function App() {
  const locale = useLocaleStore((s) => s.locale)
  const t = useMessages()
  const modelName = useConfigurator((s) => s.product.name)
  const own = useConfigurator((s) => s.product.origin === 'importado')
  const importing = useImport((s) => s.pending !== null)
  const editing = useEditModel((s) => s.open) && own
  const accountOpen = useAccountDialog((s) => s.open)
  const recovering = useAuth((s) => s.status === 'recuperando')

  useEffect(() => {
    document.documentElement.lang = locale
    document.title = t.documentTitle(modelName, own)
  }, [locale, t, modelName, own])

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
      {importing && (
        <Suspense fallback={null}>
          <PrepareModelDialog />
        </Suspense>
      )}
      {editing && (
        <Suspense fallback={null}>
          <EditModelDialog />
        </Suspense>
      )}
      {accountOpen && (
        <Suspense fallback={null}>
          <AccountDialog />
        </Suspense>
      )}
      {recovering && (
        <Suspense fallback={null}>
          <RecoveryDialog />
        </Suspense>
      )}
      <NoticeToast />
    </div>
  )
}
