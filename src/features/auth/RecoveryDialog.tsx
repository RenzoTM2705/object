import { useEffect, useId, useRef, useState, type FormEvent } from 'react'
import { authStore, useAuth } from '@/app/accounts'
import { IconClose } from '@/features/configurator/icons'
import { useAccountMessages } from './messages'
import type { AuthErrorKey } from '@/services/authErrors'
import { noticeStore } from '@/store/notice'
import { Field } from './fields'

/** Tras el enlace de recuperación del correo: elegir la contraseña nueva. */
export function RecoveryDialog() {
  const t = { account: useAccountMessages() }
  const recovering = useAuth((s) => s.status === 'recuperando')
  const [dismissed, setDismissed] = useState(false)
  const visible = recovering && !dismissed
  const ref = useRef<HTMLDialogElement>(null)
  const titleId = useId()
  const [password, setPassword] = useState('')
  const [error, setError] = useState<AuthErrorKey | null>(null)
  const [busy, setBusy] = useState(false)

  useEffect(() => {
    const dialog = ref.current
    if (!dialog) return
    if (visible && !dialog.open) dialog.showModal()
    else if (!visible && dialog.open) dialog.close()
  }, [visible])

  const submit = async (e: FormEvent) => {
    e.preventDefault()
    setBusy(true)
    const result = await authStore.getState().updatePassword(password)
    setBusy(false)
    if (!result.ok) return setError(result.error)
    setPassword('')
    setError(null)
    noticeStore.getState().show('contrasenaActualizada')
  }

  return (
    <dialog
      ref={ref}
      aria-labelledby={titleId}
      onClose={() => setDismissed(true)}
      className="m-auto w-[min(26rem,calc(100%-2rem))] rounded-pieza border border-linea bg-papel p-0 text-tinta backdrop:bg-tinta/35"
    >
      <form onSubmit={submit} noValidate className="flex flex-col gap-4 p-5">
        <div className="flex items-start justify-between gap-3">
          <div>
            <h2 id={titleId} className="font-serif text-titulo">
              {t.account.recoveryTitle}
            </h2>
            <p className="mt-0.5 text-etiqueta text-tinta-tenue">{t.account.recoveryHint}</p>
          </div>
          <button type="button" onClick={() => setDismissed(true)} aria-label={t.account.close} className="-mt-1 -mr-2 rounded-pieza p-1.5 text-tinta-suave hover:text-tinta">
            <IconClose />
          </button>
        </div>
        <Field
          label={t.account.newPassword}
          type="password"
          value={password}
          onChange={(e) => setPassword(e.target.value)}
          autoComplete="new-password"
          maxLength={72}
          required
          hint={t.account.passwordHint}
          aria-invalid={error !== null || undefined}
        />
        {error && (
          <p role="alert" className="text-etiqueta text-error">
            {t.account.errors[error]}
          </p>
        )}
        <button type="submit" disabled={busy} className="rounded-pieza bg-cobalto px-4 py-2 text-etiqueta text-papel hover:bg-cobalto/90 disabled:opacity-60">
          {busy ? t.account.working : t.account.savePassword}
        </button>
      </form>
    </dialog>
  )
}
