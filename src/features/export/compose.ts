import type { DesignSummary, SummaryGroup } from '@/domain/configuration/summary'

export type ExportFormat = 'cuadrado' | 'horizontal' | 'ficha'

export const EXPORT_SIZES: Record<ExportFormat, { readonly width: number; readonly height: number }> = {
  cuadrado: { width: 1080, height: 1080 },
  horizontal: { width: 1920, height: 1080 },
  ficha: { width: 1240, height: 1754 },
}

/** Textos fijos de la imagen, ya traducidos. */
export interface ExportLabels {
  readonly date: string
  readonly accessories: string
  readonly noAccessories: string
  readonly link: string
}

/** Recibe el tamaño del área de la zapatilla y devuelve la captura (o null sin 3D). */
export type ShoeRenderer = (width: number, height: number) => HTMLCanvasElement | null

const C = {
  mesa: '#e4e6e3',
  papel: '#f3f4f2',
  tinta: '#1b1d1f',
  suave: '#454a50',
  tenue: '#5c6268',
  linea: '#c3c7c2',
  cobalto: '#2f45c8',
}
const SANS = "'Schibsted Grotesk Variable', system-ui, sans-serif"
const SERIF = "'Newsreader Variable', Georgia, serif"

/** Asegura que las fuentes de la interfaz están listas antes de dibujar texto. */
export async function loadExportFonts() {
  if (!('fonts' in document)) return
  await Promise.all([
    document.fonts.load(`400 24px ${SANS}`),
    document.fonts.load(`800 24px ${SANS}`),
    document.fonts.load(`400 24px ${SERIF}`),
  ])
}

/** Supermuestreo: captura al doble y reduce, sin pasar de 4096 px por lado. */
function drawShoe(ctx: CanvasRenderingContext2D, render: ShoeRenderer, x: number, y: number, w: number, h: number) {
  const scale = Math.min(2, 4096 / Math.max(w, h))
  const shot = render(Math.round(w * scale), Math.round(h * scale))
  if (!shot) return
  ctx.imageSmoothingQuality = 'high'
  ctx.drawImage(shot, x, y, w, h)
}

/** Monograma: «O» con su línea de corte discontinua en cobalto. */
function drawMonogram(ctx: CanvasRenderingContext2D, cx: number, cy: number, size: number) {
  const k = size / 32
  ctx.save()
  ctx.lineWidth = 3.5 * k
  ctx.strokeStyle = C.tinta
  ctx.beginPath()
  ctx.arc(cx, cy, 12 * k, 0, Math.PI * 2)
  ctx.stroke()
  ctx.lineWidth = 1.4 * k
  ctx.strokeStyle = C.cobalto
  ctx.setLineDash([2.4 * k, 1.8 * k])
  ctx.beginPath()
  ctx.arc(cx, cy, 6.5 * k, 0, Math.PI * 2)
  ctx.stroke()
  ctx.restore()
}

function drawBrand(ctx: CanvasRenderingContext2D, x: number, baseline: number, size: number) {
  drawMonogram(ctx, x + size / 2, baseline - size * 0.36, size)
  ctx.fillStyle = C.tinta
  ctx.font = `800 ${Math.round(size * 0.72)}px ${SANS}`
  ctx.letterSpacing = `${(-0.045 * size * 0.72).toFixed(2)}px`
  ctx.fillText('OBJECT', x + size * 1.3, baseline)
  ctx.letterSpacing = '0px'
}

function fitText(ctx: CanvasRenderingContext2D, text: string, maxWidth: number): string {
  if (ctx.measureText(text).width <= maxWidth) return text
  let out = text
  while (out.length > 1 && ctx.measureText(`${out}…`).width > maxWidth) out = out.slice(0, -1)
  return `${out}…`
}

function wrapChars(ctx: CanvasRenderingContext2D, text: string, maxWidth: number, maxLines: number): string[] {
  const lines: string[] = []
  let line = ''
  for (const char of text) {
    if (line && ctx.measureText(line + char).width > maxWidth) {
      lines.push(line)
      line = ''
    }
    line += char
  }
  if (line) lines.push(line)
  if (lines.length <= maxLines) return lines
  const kept = lines.slice(0, maxLines)
  kept[maxLines - 1] = fitText(ctx, kept[maxLines - 1] + '…', maxWidth)
  return kept
}

/** Pie común de las imágenes de redes y presentación. */
function drawFooter(ctx: CanvasRenderingContext2D, summary: DesignSummary, width: number, height: number, unit: number) {
  const margin = unit * 2.4
  const baseline = height - margin
  drawBrand(ctx, margin, baseline, unit * 1.5)
  ctx.textAlign = 'right'
  ctx.fillStyle = C.tinta
  ctx.font = `400 ${Math.round(unit * 1.9)}px ${SERIF}`
  ctx.fillText(summary.model, width - margin, baseline)
  if (summary.name) {
    ctx.fillStyle = C.suave
    ctx.font = `400 ${Math.round(unit * 0.95)}px ${SANS}`
    ctx.fillText(fitText(ctx, summary.name, width / 2), width - margin, baseline - unit * 2.3)
  }
  ctx.textAlign = 'left'
}

function composeHero(format: 'cuadrado' | 'horizontal', summary: DesignSummary, render: ShoeRenderer): HTMLCanvasElement {
  const { width, height } = EXPORT_SIZES[format]
  const canvas = document.createElement('canvas')
  canvas.width = width
  canvas.height = height
  const ctx = canvas.getContext('2d')
  if (!ctx) return canvas
  const unit = height / 40
  ctx.fillStyle = C.mesa
  ctx.fillRect(0, 0, width, height)
  // La zapatilla ocupa todo salvo la franja del pie.
  drawShoe(ctx, render, 0, 0, width, height - unit * 6)
  drawFooter(ctx, summary, width, height, unit)
  return canvas
}

function composeSheet(summary: DesignSummary, render: ShoeRenderer, labels: ExportLabels): HTMLCanvasElement {
  const { width, height } = EXPORT_SIZES.ficha
  const canvas = document.createElement('canvas')
  canvas.width = width
  canvas.height = height
  const ctx = canvas.getContext('2d')
  if (!ctx) return canvas
  const m = 80

  ctx.fillStyle = C.mesa
  ctx.fillRect(0, 0, width, height)

  // Cabecera
  drawBrand(ctx, m, 104, 40)
  ctx.textAlign = 'right'
  ctx.fillStyle = C.tenue
  ctx.font = `400 22px ${SANS}`
  ctx.fillText(labels.date, width - m, 104)
  ctx.textAlign = 'left'

  ctx.fillStyle = C.tinta
  ctx.font = `400 84px ${SERIF}`
  ctx.fillText(summary.model, m, 222)
  ctx.fillStyle = C.suave
  ctx.font = `400 26px ${SANS}`
  ctx.fillText(fitText(ctx, summary.name ? `${summary.product}. ${summary.name}` : summary.product, width - 2 * m), m, 266)

  // Imagen sobre papel, con línea de patrón discontinua.
  const top = 300
  const imageH = 660
  ctx.fillStyle = C.papel
  ctx.fillRect(m, top, width - 2 * m, imageH)
  drawShoe(ctx, render, m, top, width - 2 * m, imageH)
  ctx.save()
  ctx.strokeStyle = C.cobalto
  ctx.lineWidth = 1.5
  ctx.setLineDash([6, 5])
  ctx.strokeRect(m + 0.75, top + 0.75, width - 2 * m - 1.5, imageH - 1.5)
  ctx.restore()

  // Tabla en dos columnas, repartiendo los grupos por número de filas.
  const colW = (width - 2 * m - 60) / 2
  const cols: SummaryGroup[][] = [[], []]
  const total = summary.groups.reduce((n, g) => n + g.rows.length + 1, 0)
  let acc = 0
  for (const group of summary.groups) {
    ;(acc < total / 2 ? cols[0]! : cols[1]!).push(group)
    acc += group.rows.length + 1
  }
  const tableTop = top + imageH + 70
  const bottoms = [tableTop, tableTop]
  cols.forEach((groups, i) => {
    const x = m + i * (colW + 60)
    let y = tableTop
    for (const group of groups) {
      ctx.fillStyle = C.tenue
      ctx.font = `400 21px ${SANS}`
      ctx.fillText(group.label, x, y)
      ctx.fillStyle = C.linea
      ctx.fillRect(x, y + 12, colW, 1)
      y += 50
      for (const row of group.rows) {
        ctx.fillStyle = row.hex
        ctx.fillRect(x, y - 24, 30, 30)
        ctx.strokeStyle = 'rgb(0 0 0 / 0.15)'
        ctx.lineWidth = 1
        ctx.strokeRect(x + 0.5, y - 23.5, 29, 29)
        ctx.fillStyle = C.tinta
        ctx.font = `400 24px ${SANS}`
        ctx.fillText(fitText(ctx, row.part, colW - 50), x + 48, y - 4)
        ctx.fillStyle = C.suave
        ctx.font = `400 20px ${SANS}`
        ctx.fillText(fitText(ctx, `${row.material}, ${row.colorName.toLowerCase()}`, colW - 50), x + 48, y + 22)
        y += 62
      }
      y += 16
    }
    bottoms[i] = y
  })

  // Accesorios, al pie de la columna más corta.
  const shortest = bottoms[0]! <= bottoms[1]! ? 0 : 1
  const ax = m + shortest * (colW + 60)
  const ay = bottoms[shortest]!
  ctx.fillStyle = C.tenue
  ctx.font = `400 21px ${SANS}`
  ctx.fillText(labels.accessories, ax, ay)
  ctx.fillStyle = C.linea
  ctx.fillRect(ax, ay + 12, colW, 1)
  ctx.fillStyle = C.tinta
  ctx.font = `400 24px ${SANS}`
  ctx.fillText(fitText(ctx, summary.accessories.length ? summary.accessories.join(', ') : labels.noAccessories, colW), ax, ay + 50)

  // Pie con el enlace al diseño.
  ctx.fillStyle = C.linea
  ctx.fillRect(m, height - 118, width - 2 * m, 1)
  ctx.fillStyle = C.tenue
  ctx.font = `400 19px ${SANS}`
  // El enlace no se corta: se parte en líneas por caracteres (no tiene espacios).
  wrapChars(ctx, labels.link, width - 2 * m, 3).forEach((line, i) => ctx.fillText(line, m, height - 82 + i * 25))
  return canvas
}

export function composeExport(
  format: ExportFormat,
  summary: DesignSummary,
  render: ShoeRenderer,
  labels: ExportLabels,
): HTMLCanvasElement {
  return format === 'ficha' ? composeSheet(summary, render, labels) : composeHero(format, summary, render)
}

/** Nombre de archivo seguro: modelo, nombre del diseño y formato. */
export function exportFileName(summary: DesignSummary, format: string, extension = 'png'): string {
  const slug = (text: string) =>
    text
      .normalize('NFD')
      .replace(/[\u0300-\u036f]/g, '')
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, '-')
      .replace(/^-+|-+$/g, '')
      .slice(0, 40)
  return [slug(summary.model), summary.name ? slug(summary.name) : '', format].filter(Boolean).join('-') + '.' + extension
}

export async function downloadCanvas(canvas: HTMLCanvasElement, fileName: string) {
  const blob = await new Promise<Blob | null>((resolve) => canvas.toBlob(resolve, 'image/png'))
  if (!blob) throw new Error('No se pudo generar la imagen')
  downloadBlob(blob, fileName)
}

/** Descarga un archivo generado en el navegador. */
export function downloadBlob(blob: Blob, fileName: string) {
  const url = URL.createObjectURL(blob)
  const link = document.createElement('a')
  link.href = url
  link.download = fileName
  document.body.append(link)
  link.click()
  link.remove()
  setTimeout(() => URL.revokeObjectURL(url), 1000)
}
