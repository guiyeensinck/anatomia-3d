// Tipos y catálogos compartidos. El esquema del manifest está documentado en CLAUDE.md.

export type Capa =
  | 'musculos-superficiales'
  | 'musculos-profundos'
  | 'tendones'
  | 'ligamentos'
  | 'articulaciones'
  | 'huesos'
  | 'cartilagos'
  | 'fascias'
  | 'bursas'
  | 'vainas-tendinosas'
  | 'inserciones'

export type Region = 'cabeza' | 'cuello' | 'tronco' | 'espalda' | 'miembro-superior' | 'miembro-inferior'

export type ClaseMaterial =
  | 'hueso'
  | 'cartilago'
  | 'ligamento'
  | 'capsula'
  | 'musculo'
  | 'tendon'
  | 'bursa'
  | 'fascia'
  | 'origen'
  | 'insercion'

export type Estructura = {
  id: string
  archivo: string
  capa: Capa
  lado: 'izquierdo' | 'derecho' | null
  nombre_en: string
  nombre_es: string | null
  nombre_la: string | null
  region: Region | null
  materiales: ClaseMaterial[]
  insercion?: { tipo: 'origen' | 'insercion'; indice: number | null; musculo: string | null; hueso: string | null }
  triangulos: number
  centro: [number, number, number]
  tamano: [number, number, number]
}

export const CAPAS: { capa: Capa; etiqueta: string; inicial: boolean; ayuda?: string }[] = [
  { capa: 'musculos-superficiales', etiqueta: 'Músculos superficiales', inicial: true },
  { capa: 'musculos-profundos', etiqueta: 'Músculos profundos', inicial: true },
  { capa: 'tendones', etiqueta: 'Tendones', inicial: true },
  { capa: 'ligamentos', etiqueta: 'Ligamentos', inicial: true },
  { capa: 'articulaciones', etiqueta: 'Articulaciones', inicial: true, ayuda: 'Cápsulas, discos y meniscos' },
  { capa: 'huesos', etiqueta: 'Huesos', inicial: true },
  { capa: 'cartilagos', etiqueta: 'Cartílagos', inicial: true },
  { capa: 'fascias', etiqueta: 'Fascias', inicial: false, ayuda: 'Envolturas que cubren los músculos' },
  { capa: 'bursas', etiqueta: 'Bursas', inicial: false, ayuda: 'Bolsas que reducen el roce' },
  { capa: 'vainas-tendinosas', etiqueta: 'Vainas tendinosas', inicial: false },
  { capa: 'inserciones', etiqueta: 'Orígenes e inserciones', inicial: false, ayuda: 'Dónde se agarra cada músculo al hueso' },
]

export const ETIQUETA_CAPA = Object.fromEntries(CAPAS.map((c) => [c.capa, c.etiqueta])) as Record<Capa, string>

export const REGIONES: { region: Region; etiqueta: string }[] = [
  { region: 'cabeza', etiqueta: 'Cabeza' },
  { region: 'cuello', etiqueta: 'Cuello' },
  { region: 'tronco', etiqueta: 'Tronco' },
  { region: 'espalda', etiqueta: 'Espalda' },
  { region: 'miembro-superior', etiqueta: 'Brazos' },
  { region: 'miembro-inferior', etiqueta: 'Piernas' },
]

export const ETIQUETA_REGION = Object.fromEntries(REGIONES.map((r) => [r.region, r.etiqueta])) as Record<Region, string>

// Colores base por clase de material (los estados del mapa corporal los pisan en la Fase 4).
export const COLOR_CLASE: Record<ClaseMaterial, string> = {
  hueso: '#e6dcc3',
  cartilago: '#b5d3da',
  ligamento: '#d3d0b6',
  capsula: '#bcc6d2',
  musculo: '#b4584f',
  tendon: '#ebe5d2',
  bursa: '#86b0db',
  fascia: '#dbd3c8',
  origen: '#e0503f',
  insercion: '#3f78e0',
}

export const COLOR_SELECCION = '#f5b301'

export function nombreDe(e: Estructura): string {
  return e.nombre_es ?? e.nombre_en
}

export function sinAcentos(s: string): string {
  return s.normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase()
}
