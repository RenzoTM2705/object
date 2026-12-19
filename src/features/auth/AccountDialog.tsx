import { useEffect, useId, useRef, useState, type FormEvent, type KeyboardEvent } from 'react'
import { authStore, useAuth } from '@/app/accounts'
import { uploadLocalDesigns } from '@/app/cloudActions'
import { IconClose } from '@/features/configurator/icons'
import { useAccountMessages } from './messages'
import type { AuthErrorKey } from '@/services/authErrors'
import { noticeStore } from '@/store/notice'
import { accountDialogStore, useAccountDialog } from './accountDialogStore'
import { Field } from './fields'

type View = 'entrar' | 'registro' | 'recuperar'

const primary = 'rounded-pieza bg-cobalto px-4 py-2 text-etiqueta text-papel hover:bg-cobalto/90 disabled:opacity-60'
const secondary = 'rounded-pieza border-[1.5px] border-tinta px-4 py-2 text-etiqueta hover:bg-tinta hover:text-papel disabled:opacity-60'
const link = 'self-start text-etiqueta text-tinta-suave underline underline-offset-4 hover:text-tinta'

/** «Cuenta»: entrar, crear cuenta, recuperar la contraseña o, con sesión, gestionarla. */
export function AccountDialog() {
  const t = { account: useAccountMessages() }
  const open = useAccountDialog((s) => s.open)
  const status = useAuth((s) => s.status)
  const ref = useRef<HTMLDialogElement>(null)
  const titleId = useId()

  useEffect(() => {
    const dialog = ref.current
    if (!dialog) return
    if (open && !dialog.open) dialog.showModal()
    else if (!open && dialog.open) dialog.close()
  }, [open])

  // Saber si hay sesión exige cargar el cliente: se hace al abrir el diálogo.
  useEffect(() => {
    if (open) void authStore.getState().start()
  }, [open])

  const close = () => accountDialogStore.getState().close()

  return (
    <dialog
      ref={ref}
      aria-labelledby={titleId}
      onClose={close}
      className="m-auto max-h-[min(40rem,92dvh)] w-[min(26rem,calc(100%-2rem))] rounded-pieza border border-linea bg-papel p-0 text-tinta backdrop:bg-tinta/35"
    >
      <div className="flex flex-col gap-4 p-5">
        <div className="flex items-start justify-between gap-3">
          <h2 id={titleId} className="font-serif text-titulo">
            {t.account.title}
          </h2>
          <button type="button" onClick={close} aria-label={t.account.close} className="-mt-1 -mr-2 rounded-pieza p-1.5 text-tinta-suave hover:text-tinta">
            <IconClose />
          </button>
        </div>
        {status === 'conectado' || status === 'recuperando' ? <SignedIn onDone={close} /> : <SignedOut onDone={close} />}
      </div>
    </dialog>
  )
}

function SignedIn({ onDone }: { onDone: () => void }) {
  const t = { account: useAccountMessages() }
  const email = useAuth((s) => s.email) ?? ''
  const [busy, setBusy] = useState(false)

  return (
    <>
      <div className="flex flex-col gap-1">
        <p>{t.account.signedInAs(email)}</p>
        <p className="text-etiqueta text-tinta-suave">{t.account.benefits}</p>
      </div>
      <div className="flex flex-wrap gap-3">
        <button
          type="button"
          disabled={busy}
          className={secondary}
          onClick={async () => {
            setBusy(true)
            const count = await uploadLocalDesigns()
            setBusy(false)
            if (count === null) noticeStore.getState().show('errorGuardar')
            else if (count === 0) noticeStore.getState().show('nadaQueSubir')
            else noticeStore.getState().show('disenosSubidos', String(count))
            onDone()
          }}
        >
          {t.account.upload}
        </button>
        <button
          type="button"
          disabled={busy}
          className={secondary}
          onClick={async () => {
            setBusy(true)
            await authStore.getState().signOut()
            setBusy(false)
            noticeStore.getState().show('sesionCerrada')
            onDone()
          }}
        >
          {t.account.signOut}
        </button>
      </div>
    </>
  )
}

function SignedOut({ onDone }: { onDone: () => void }) {
  const t = { account: useAccountMessages() }
  const [view, setView] = useState<View>('entrar')
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [error, setError] = useState<AuthErrorKey | null>(null)
  const [info, setInfo] = useState<string | null>(null)
  const [busy, setBusy] = useState(false)
  const tabsId = useId()
  const signInTab = useRef<HTMLButtonElement>(null)
  const signUpTab = useRef<HTMLButtonElement>(null)

  const go = (next: View) => {
    setView(next)
    setError(null)
    setInfo(null)
  }

  const onTabKey = (e: KeyboardEvent) => {
    if (e.key !== 'ArrowLeft' && e.key !== 'ArrowRight') return
    const next = view === 'entrar' ? 'registro' : 'entrar'
    go(next)
    ;(next === 'entrar' ? signInTab : signUpTab).current?.focus()
  }

  const submit = async (e: FormEvent) => {
    e.preventDefault()
    setBusy(true)
    setError(null)
    setInfo(null)
    const auth = authStore.getState()
    if (view === 'entrar') {
      const result = await auth.signIn(email, password)
      setBusy(false)
      if (!result.ok) {
        setError(result.error)
        if (result.error === 'credenciales') setPassword('')
        return
      }
      noticeStore.getState().show('sesionIniciada', email.trim())
      onDone()
    } else if (view === 'registro') {
      const result = await auth.signUp(email, password)
      setBusy(false)
      if (!result.ok) return setError(result.error)
      if (result.confirm) {
        setPassword('')
        setInfo(t.account.checkEmail(email.trim()))
      } else {
        noticeStore.getState().show('sesionIniciada', email.trim())
        onDone()
      }
    } else {
      const result = await auth.requestReset(email)
      setBusy(false)
      if (!result.ok) return setError(result.error)
      setInfo(t.account.resetSent)
    }
  }

  const tabClass = (active: boolean) =>
    `flex-1 border-b-2 px-2 py-2 text-etiqueta ${active ? 'border-cobalto text-tinta' : 'border-transparent text-tinta-suave hover:text-tinta'}`

  const form = (
    <form onSubmit={submit} noValidate className="flex flex-col gap-3">
      <Field
        label={t.account.email}
        type="email"
        value={email}
        onChange={(e) => setEmail(e.target.value)}
        autoComplete="email"
        inputMode="email"
        maxLength={254}
        required
        aria-invalid={error === 'correo-invalido' || undefined}
      />
      {view !== 'recuperar' && (
        <Field
          label={t.account.password}
          type="password"
          value={password}
          onChange={(e) => setPassword(e.target.value)}
          autoComplete={view === 'entrar' ? 'current-password' : 'new-password'}
          maxLength={72}
          required
          hint={view === 'registro' ? t.account.passwordHint : undefined}
          aria-invalid={error === 'credenciales' || error === 'contrasena-debil' || error === 'contrasena-vacia' || undefined}
        />
      )}
      {error && (
        <p role="alert" className="text-etiqueta text-error">
          {t.account.errors[error]}
        </p>
      )}
      <output className="text-etiqueta text-tinta-suave empty:hidden">{info}</output>
      <button type="submit" disabled={busy} className={primary}>
        {busy ? t.account.working : view === 'entrar' ? t.account.signIn : view === 'registro' ? t.account.signUp : t.account.sendReset}
      </button>
      {view === 'entrar' && (
        <button type="button" className={link} onClick={() => go('recuperar')}>
          {t.account.forgot}
        </button>
      )}
      {view === 'recuperar' && (
        <button type="button" className={link} onClick={() => go('entrar')}>
          {t.account.back}
        </button>
      )}
      {view === 'registro' && <p className="text-etiqueta text-tinta-tenue">{t.account.privacy}</p>}
    </form>
  )

  if (view === 'recuperar') return form

  return (
    <>
      <div role="tablist" aria-label={t.account.tabs} className="flex">
        <button
          ref={signInTab}
          type="button"
          role="tab"
          id={`${tabsId}-entrar`}
          aria-selected={view === 'entrar'}
          aria-controls={`${tabsId}-panel`}
          tabIndex={view === 'entrar' ? 0 : -1}
          onKeyDown={onTabKey}
          onClick={() => go('entrar')}
          className={tabClass(view === 'entrar')}
        >
          {t.account.signInTab}
        </button>
        <button
          ref={signUpTab}
          type="button"
          role="tab"
          id={`${tabsId}-registro`}
          aria-selected={view === 'registro'}
          aria-controls={`${tabsId}-panel`}
          tabIndex={view === 'registro' ? 0 : -1}
          onKeyDown={onTabKey}
          onClick={() => go('registro')}
          className={tabClass(view === 'registro')}
        >
          {t.account.signUpTab}
        </button>
      </div>
      <div role="tabpanel" id={`${tabsId}-panel`} aria-labelledby={`${tabsId}-${view}`}>
        {form}
      </div>
    </>
  )
}
