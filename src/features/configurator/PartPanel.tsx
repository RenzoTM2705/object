import type { PartDefinition } from '@/domain/product/types'
import { Credits } from '@/components/Credits'
import { useLocalized, useMessages } from '@/i18n/locale'
import { isPartAvailable } from '@/domain/configuration/configuration'
import { configuratorStore, useConfigurator, usePartState } from '@/store/configurator'
import { AccessoryList } from './AccessoryList'

function PartRow({ part }: { part: PartDefinition }) {
  const L = useLocalized()
  const state = usePartState(part.id)
  const selected = useConfigurator((s) => s.selectedPartId === part.id)
  const hovered = useConfigurator((s) => s.hoveredPartId === part.id)
  const { selectPart, hoverPart } = configuratorStore.getState()

  return (
    <button
      type="button"
      aria-pressed={selected}
      onClick={() => selectPart(selected ? null : part.id)}
      onMouseEnter={() => hoverPart(part.id)}
      onMouseLeave={() => hoverPart(null)}
      onFocus={() => hoverPart(part.id)}
      onBlur={() => hoverPart(null)}
      className={[
        '-mx-2.5 flex w-[calc(100%+1.25rem)] items-center justify-between rounded-pieza border-[1.5px] px-2.5 py-1.5 text-left transition-colors',
        selected
          ? 'border-dashed border-cobalto text-cobalto'
          : hovered
            ? 'border-linea'
            : 'border-transparent',
      ].join(' ')}
    >
      {L(part.label)}
      <span
        aria-hidden="true"
        className="size-3.5 rounded-full border border-black/15"
        style={{ backgroundColor: state?.color }}
      />
    </button>
  )
}

/** Navegación principal por piezas (escritorio). En móvil la sustituye el cajón. */
export function PartPanel() {
  const t = useMessages()
  const L = useLocalized()
  const product = useConfigurator((s) => s.product)
  const configuration = useConfigurator((s) => s.configuration)

  return (
    <nav
      aria-label={t.panel.label}
      className="hidden min-h-0 flex-col gap-5 overflow-y-auto border-r border-linea px-6 py-6 lg:flex"
    >
      {product.groups.map((group) => (
        <section key={group.id} aria-labelledby={`grupo-${group.id}`}>
          <h2 id={`grupo-${group.id}`} className="mb-1 text-etiqueta text-tinta-tenue">
            {L(group.label)}
          </h2>
          <ul>
            {product.parts
              .filter((p) => p.groupId === group.id && isPartAvailable(product, configuration, p.id))
              .map((part) => (
                <li key={part.id}>
                  <PartRow part={part} />
                </li>
              ))}
          </ul>
        </section>
      ))}
      {product.accessories.length > 0 && (
        <section aria-labelledby="grupo-accesorios">
          <h2 id="grupo-accesorios" className="mb-1 text-etiqueta text-tinta-tenue">
            {t.panel.accessories}
          </h2>
          <AccessoryList />
        </section>
      )}
      <Credits className="mt-auto pt-2" />
    </nav>
  )
}
