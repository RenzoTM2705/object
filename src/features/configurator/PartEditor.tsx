import { useId } from 'react'
import type { PartDefinition } from '@/domain/product/types'
import { useLocalized, useMessages } from '@/i18n/locale'
import { configuratorStore, useConfigurator, usePartState } from '@/store/configurator'
import { findSwatch, swatchClass } from './catalog'

/**
 * Controles de una pieza: material como muestrario de texturas y color
 * como paleta. Se reutiliza en el editor flotante y en el cajón móvil.
 */
export function PartEditorBody({ part }: { part: PartDefinition }) {
  const t = useMessages()
  const L = useLocalized()
  const id = useId()
  const product = useConfigurator((s) => s.product)
  const state = usePartState(part.id)
  const { setPartMaterial, setPartColor } = configuratorStore.getState()
  if (!state) return null

  const swatch = findSwatch(product, state.color)
  const colorName = swatch ? L(swatch.label) : state.color
  const material = product.materials[state.materialId]

  return (
    <div className="flex flex-col gap-5">
      <fieldset>
        <legend className="mb-2 text-etiqueta text-tinta-tenue">{t.editor.material}</legend>
        <div className="grid max-w-md grid-cols-4 gap-2.5">
          {part.materialIds.map((materialId) => {
            const preset = product.materials[materialId]
            if (!preset) return null
            const checked = state.materialId === materialId
            return (
              <label key={materialId} className="group flex cursor-pointer flex-col gap-1.5 text-etiqueta">
                <input
                  type="radio"
                  name={`${id}-material`}
                  className="peer sr-only"
                  checked={checked}
                  onChange={() => setPartMaterial(part.id, materialId)}
                />
                <span
                  aria-hidden="true"
                  className={[
                    'aspect-square rounded-pieza border border-black/15 transition-[outline-color] peer-focus-visible:outline-2 peer-focus-visible:outline-offset-3 peer-focus-visible:outline-cobalto',
                    checked ? 'outline-2 outline-offset-3 outline-cobalto' : 'group-hover:border-control',
                    swatchClass(product, materialId),
                  ].join(' ')}
                  style={{ backgroundColor: state.color }}
                />
                <span className={checked ? 'text-tinta' : 'text-tinta-suave'}>{L(preset.label)}</span>
              </label>
            )
          })}
        </div>
      </fieldset>

      <fieldset>
        <legend className="mb-2 text-etiqueta text-tinta-tenue">{t.editor.color}</legend>
        <div className="flex flex-wrap gap-2">
          {product.palette.map((c) => {
            const checked = state.color === c.hex
            return (
              <label key={c.id} title={L(c.label)} className="cursor-pointer">
                <input
                  type="radio"
                  name={`${id}-color`}
                  className="peer sr-only"
                  checked={checked}
                  onChange={() => setPartColor(part.id, c.hex)}
                />
                <span className="sr-only">{L(c.label)}</span>
                <span
                  aria-hidden="true"
                  className={[
                    'block size-7 rounded-full border border-black/15 peer-focus-visible:outline-2 peer-focus-visible:outline-offset-2 peer-focus-visible:outline-cobalto',
                    checked ? 'outline-2 outline-offset-2 outline-cobalto' : '',
                  ].join(' ')}
                  style={{ backgroundColor: c.hex }}
                />
              </label>
            )
          })}
          {part.allowCustomColor && (
            <label
              title={t.editor.customColor}
              className="relative block size-7 cursor-pointer overflow-hidden rounded-full border border-dashed border-control has-focus-visible:outline-2 has-focus-visible:outline-offset-2 has-focus-visible:outline-cobalto"
              style={swatch ? undefined : { backgroundColor: state.color, borderStyle: 'solid', outline: '2px solid var(--color-cobalto)', outlineOffset: 2 }}
            >
              <span className="sr-only">{t.editor.customColor}</span>
              {swatch && (
                <span aria-hidden="true" className="absolute inset-0 grid place-items-center text-base leading-none text-tinta-suave">
                  +
                </span>
              )}
              <input
                type="color"
                value={state.color}
                onChange={(e) => setPartColor(part.id, e.target.value)}
                className="absolute inset-0 size-full cursor-pointer opacity-0"
              />
            </label>
          )}
        </div>
      </fieldset>

      <p className="text-etiqueta text-tinta-suave" aria-live="polite">
        {t.editor.current(material ? L(material.label) : '', colorName)}
      </p>
    </div>
  )
}
