import { useLocalized } from '@/i18n/locale'
import { configuratorStore, useConfigurator } from '@/store/configurator'
import { SwitchTrack } from './SwitchTrack'

/**
 * Interruptores de accesorios. Al activar uno con piezas propias se selecciona
 * la primera, para que se pueda editar enseguida.
 */
export function AccessoryList() {
  const L = useLocalized()
  const product = useConfigurator((s) => s.product)
  const enabled = useConfigurator((s) => s.configuration.accessories)

  const toggle = (accessoryId: string, partIds: readonly string[]) => {
    const { toggleAccessory, selectPart } = configuratorStore.getState()
    const turningOn = !enabled[accessoryId]
    toggleAccessory(accessoryId)
    if (turningOn && partIds[0]) selectPart(partIds[0])
  }

  return (
    <ul className="flex flex-col gap-1">
      {product.accessories.map((accessory) => {
        const on = enabled[accessory.id] === true
        return (
          <li key={accessory.id}>
            <label className="-mx-2.5 flex cursor-pointer items-start justify-between gap-4 rounded-pieza px-2.5 py-1.5 has-focus-visible:outline-2 has-focus-visible:outline-cobalto">
              <span className="flex flex-col">
                <span>{L(accessory.label)}</span>
                <span className="text-etiqueta text-tinta-tenue">{L(accessory.description)}</span>
              </span>
              <input
                type="checkbox"
                role="switch"
                aria-checked={on}
                aria-label={L(accessory.label)}
                className="peer sr-only"
                checked={on}
                onChange={() => toggle(accessory.id, accessory.partIds)}
              />
              <SwitchTrack on={on} className="mt-1" />
            </label>
          </li>
        )
      })}
    </ul>
  )
}
