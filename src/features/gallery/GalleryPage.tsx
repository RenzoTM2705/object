import { useEffect, useState, type ReactNode } from 'react'
import { authStore, accountsEnabled, useAuth } from '@/app/accounts'
import { DEMO_PARAM, DEMO_VALUE, DESIGN_PARAM } from '@/app/gallery'
import { LocaleSwitch } from '@/app/LocaleSwitch'
import { Monograma } from '@/components/Monograma'
import type { Configuration } from '@/domain/configuration/schema'
import { useLocaleStore } from '@/i18n/locale'
import { designsStore, useDesigns, type StoredDesign } from '@/store/designs'
import { useGalleryMessages } from './messages'

/** Muestrario de los colores del diseño: una franja por color, como tiras de tela. */
function Swatches({ configuration }: { configuration: Configuration }) {
  const colors = [...new Set(Object.values(configuration.parts).map((p) => p.color))].slice(0, 8)
  return (
    <span aria-hidden="true" className="flex h-full w-full">
      {colors.map((c) => (
        <span key={c} className="flex-1" style={{ backgroundColor: c }} />
      ))}
    </span>
  )
}

const action = 'rounded-pieza px-3 py-1 text-etiqueta'

function Card(props: { title: string; meta: string; tag?: string; preview: ReactNode; onOpen: () => void; onRemove?: () => void }) {
  const t = useGalleryMessages()
  return (
    <li className="flex flex-col overflow-hidden rounded-pieza border border-linea bg-papel">
      <div className="aspect-[4/3] border-b border-linea bg-mesa">{props.preview}</div>
      <div className="flex flex-1 flex-col gap-3 p-4">
        <div className="min-w-0">
          <h2 className="truncate font-serif text-xl">{props.title}</h2>
          <p className="text-etiqueta text-tinta-tenue">
            {props.tag && <span className="mr-2 text-cobalto">{props.tag}</span>}
            {props.meta}
          </p>
        </div>
        <div className="mt-auto flex items-center gap-2">
          <button type="button" onClick={props.onOpen} className={`${action} border-[1.5px] border-tinta hover:bg-tinta hover:text-papel`}>
            {t.open}
          </button>
          {props.onRemove && (
            <button type="button" onClick={props.onRemove} className={`${action} text-tinta-suave hover:text-tinta`}>
              {t.remove}
            </button>
          )}
        </div>
      </div>
    </li>
  )
}

/** Lleva al configurador con lo elegido (en esta misma pestaña). */
function openInConfigurator(param: string, value: string) {
  window.location.assign(`/?${param}=${encodeURIComponent(value)}`)
}

function DesignCard({ design }: { design: StoredDesign }) {
  const t = useGalleryMessages()
  const locale = useLocaleStore((s) => s.locale)
  const date = new Intl.DateTimeFormat(locale, { dateStyle: 'medium' }).format(design.savedAt)
  return (
    <Card
      title={design.name}
      tag={design.model ? t.own : undefined}
      meta={design.model ? `${design.model.product.name} · ${t.savedAt(date).toLowerCase()}` : `${t.demo} · ${t.savedAt(date).toLowerCase()}`}
      preview={<Swatches configuration={design.configuration} />}
      onOpen={() => openInConfigurator(DESIGN_PARAM, design.id)}
      onRemove={() => void designsStore.getState().remove(design.id)}
    />
  )
}

/** Galería del perfil: Zancada y todos los diseños guardados (de la cuenta o de este navegador). */
export function GalleryPage() {
  const t = useGalleryMessages()
  const locale = useLocaleStore((s) => s.locale)
  const designs = useDesigns((s) => s.designs)
  const status = useDesigns((s) => s.status)
  const signedIn = useAuth((s) => s.status === 'conectado')
  const email = useAuth((s) => s.email)
  const [signedOut, setSignedOut] = useState(false)

  useEffect(() => {
    document.documentElement.lang = locale
    document.title = t.documentTitle
  }, [locale, t])

  useEffect(() => {
    // Sin sesión se leen los de este navegador; con sesión, la cuenta los carga al entrar.
    if (designsStore.getState().status === 'idle') void designsStore.getState().refresh()
  }, [])

  return (
    <div className="min-h-dvh bg-mesa text-tinta">
      <header className="flex h-14 items-center gap-3 border-b border-linea px-4 lg:h-16 lg:px-7">
        <a href="/" className="flex items-center gap-2" aria-label={t.back}>
          <Monograma className="size-6" />
          <span aria-hidden="true" className="text-lg font-extrabold tracking-[-0.045em]">
            OBJECT
          </span>
        </a>
        <div className="ml-auto">
          <LocaleSwitch />
        </div>
      </header>

      <main className="mx-auto flex max-w-6xl flex-col gap-6 px-4 py-8 lg:px-7">
        <div className="flex flex-wrap items-end justify-between gap-4">
          <div className="min-w-0">
            <h1 className="font-serif text-4xl">{t.title}</h1>
            {signedIn && email ? (
              <p className="mt-1 text-tinta-suave">
                {t.account}: <span className="text-tinta">{email}</span>
              </p>
            ) : (
              <p className="mt-1 max-w-prose text-tinta-suave">
                {signedOut ? t.signedOut : t.local} {accountsEnabled && t.signInHint}
              </p>
            )}
          </div>
          {signedIn && (
            <button
              type="button"
              onClick={async () => {
                await authStore.getState().signOut()
                setSignedOut(true)
              }}
              className="rounded-pieza border-[1.5px] border-tinta px-3 py-1 text-etiqueta hover:bg-tinta hover:text-papel"
            >
              {t.signOut}
            </button>
          )}
        </div>

        <ul className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          <Card
            title={t.demo}
            meta={t.demoMeta}
            preview={<img src="/provisional/zapatilla.webp" alt="" className="h-full w-full object-contain p-4" />}
            onOpen={() => openInConfigurator(DEMO_PARAM, DEMO_VALUE)}
          />
          {designs.map((design) => (
            <DesignCard key={design.id} design={design} />
          ))}
        </ul>

        {status === 'error' ? (
          <p className="text-etiqueta text-tinta-suave">{t.error}</p>
        ) : designs.length === 0 ? (
          <p className="text-etiqueta text-tinta-suave">{status === 'ready' ? t.empty : t.loading}</p>
        ) : null}
      </main>
    </div>
  )
}
