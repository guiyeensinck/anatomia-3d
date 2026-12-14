// Fichas anatómicas: un JSON por estructura en src/contenido/fichas/, vinculado a las
// mallas del modelo por el campo "mallas". Esquema documentado en CLAUDE.md.
import type { Estructura } from './tipos'

export type Relacion = { nombre: string; ficha?: string }

export type Ficha = {
  id: string
  tipo: 'musculo'
  /** IDs de malla sin el sufijo de lado; la ficha vale para `_l` y `_r`. */
  mallas: string[]
  nombre: { es: string; la: string }
  tambien_conocido: string[]
  explicacion: string
  origen: string[]
  insercion: string[]
  accion: string[]
  inervacion: { nervio: string; raices: string }
  articulaciones: string[]
  agonistas: Relacion[]
  antagonistas: Relacion[]
  a_los_50: { cambios: string; lesiones: string[] }
  revision: 'sin-revisar' | 'revisada'
}

const modulos = import.meta.glob<Ficha>('../contenido/fichas/*.json', { eager: true, import: 'default' })

export const FICHAS = new Map<string, Ficha>(Object.values(modulos).map((f) => [f.id, f]))

const porMalla = new Map<string, Ficha>()
FICHAS.forEach((f) => f.mallas.forEach((m) => porMalla.set(m, f)))

const base = (id: string) => id.replace(/_[lr]$/, '')
const sufijo = (id: string) => id.match(/_[lr]$/)?.[0] ?? ''

export function fichaDeMalla(id: string): Ficha | undefined {
  return porMalla.get(base(id))
}

/** Mallas de la ficha del mismo lado que `idMalla` (o del lado pedido). */
export function mallasDeFicha(f: Ficha, manifest: Map<string, Estructura>, lado: string): string[] {
  return f.mallas.map((m) => m + lado).filter((id) => manifest.has(id))
}

/** Todas las mallas que forman la misma estructura que la malla tocada, de su mismo lado. */
export function grupoDe(id: string, manifest: Map<string, Estructura>): string[] {
  const f = fichaDeMalla(id)
  if (!f) return [id]
  const ids = mallasDeFicha(f, manifest, sufijo(id))
  return ids.includes(id) ? ids : [id]
}
