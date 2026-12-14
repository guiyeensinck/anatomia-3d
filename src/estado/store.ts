import { create } from 'zustand'
import { persist } from 'zustand/middleware'
import { CAPAS, type Capa, type Estructura, type Region } from '../datos/tipos'
import { FICHAS, grupoDe, mallasDeFicha } from '../datos/fichas'

export type EstadoCapa = { visible: boolean; opacidad: number }
type Caja = { centro: [number, number, number]; tamano: [number, number, number] }

type Estado = {
  manifest: Map<string, Estructura> | null
  capas: Record<Capa, EstadoCapa>
  seleccion: string | null
  ocultas: Set<string>
  aislado: Set<string> | null
  region: Region | null
  enfoque: (Caja & { n: number }) | null

  cargarManifest: () => Promise<void>
  alternarCapa: (capa: Capa) => void
  opacidadCapa: (capa: Capa, opacidad: number) => void
  seleccionar: (id: string | null) => void
  irA: (id: string) => void
  irAFicha: (fichaId: string, lado?: '_l' | '_r') => void
  centrar: (id: string) => void
  aislar: (id: string) => void
  mostrarVecinos: (id: string) => void
  ocultar: (id: string) => void
  mostrarTodo: () => void
  filtrarRegion: (region: Region | null) => void
}

const CUERPO: Caja = { centro: [0, 0.86, 0], tamano: [0.8, 1.72, 0.3] }

// La región de un área de inserción es la del hueso donde está.
export function regionDe(e: Estructura, manifest: Map<string, Estructura>): Region | null {
  if (e.region) return e.region
  const hueso = e.insercion?.hueso
  return hueso ? (manifest.get(hueso)?.region ?? null) : null
}

function cajaDe(estructuras: Estructura[]): Caja {
  const min = [Infinity, Infinity, Infinity]
  const max = [-Infinity, -Infinity, -Infinity]
  for (const e of estructuras)
    for (let i = 0; i < 3; i++) {
      min[i] = Math.min(min[i], e.centro[i] - e.tamano[i] / 2)
      max[i] = Math.max(max[i], e.centro[i] + e.tamano[i] / 2)
    }
  return {
    centro: [0, 1, 2].map((i) => (min[i] + max[i]) / 2) as Caja['centro'],
    tamano: [0, 1, 2].map((i) => max[i] - min[i]) as Caja['tamano'],
  }
}

// Vecinos: estructuras cuya caja toca la de la elegida (con 5 mm de margen).
function vecinosDe(e: Estructura, manifest: Map<string, Estructura>): string[] {
  const margen = 0.005
  const ids: string[] = []
  manifest.forEach((o) => {
    if (o.id === e.id) return
    for (let i = 0; i < 3; i++) {
      if (Math.abs(o.centro[i] - e.centro[i]) > (o.tamano[i] + e.tamano[i]) / 2 + margen) return
    }
    ids.push(o.id)
  })
  return ids
}

let n = 0

export const useVisor = create<Estado>()(
  persist(
    (set, get) => ({
      manifest: null,
      capas: Object.fromEntries(CAPAS.map((c) => [c.capa, { visible: c.inicial, opacidad: 1 }])) as Record<Capa, EstadoCapa>,
      seleccion: null,
      ocultas: new Set(),
      aislado: null,
      region: null,
      enfoque: null,

      cargarManifest: async () => {
        const r = await fetch('/modelo/manifest.json')
        const m: { estructuras: Estructura[] } = await r.json()
        set({ manifest: new Map(m.estructuras.map((e) => [e.id, e])) })
      },

      alternarCapa: (capa) =>
        set((s) => ({ capas: { ...s.capas, [capa]: { ...s.capas[capa], visible: !s.capas[capa].visible } } })),

      opacidadCapa: (capa, opacidad) => set((s) => ({ capas: { ...s.capas, [capa]: { ...s.capas[capa], opacidad } } })),

      seleccionar: (id) => set({ seleccion: id }),

      // Desde el buscador: asegura que la estructura se vea y lleva la cámara hasta ella.
      irA: (id) => {
        const { manifest, capas, ocultas, aislado, region } = get()
        const e = manifest?.get(id)
        if (!e || !manifest) return
        const sinOculta = new Set(ocultas)
        sinOculta.delete(id)
        set({
          seleccion: id,
          capas: { ...capas, [e.capa]: { visible: true, opacidad: Math.max(capas[e.capa].opacidad, 0.6) } },
          ocultas: sinOculta,
          aislado: aislado && !aislado.has(id) ? null : aislado,
          region: region && regionDe(e, manifest) !== region ? null : region,
          enfoque: { ...cajaDe(grupoDe(id, manifest).map((i) => manifest.get(i)!)), n: ++n },
        })
      },

      irAFicha: (fichaId, lado = '_r') => {
        const { manifest, irA } = get()
        const f = FICHAS.get(fichaId)
        if (!f || !manifest) return
        const ids = mallasDeFicha(f, manifest, lado)
        const sinLado = mallasDeFicha(f, manifest, '')
        const primera = ids[0] ?? sinLado[0]
        if (primera) irA(primera)
      },

      // Aislar, ocultar y centrar actúan sobre la estructura completa (todas sus mallas del mismo lado).
      centrar: (id) => {
        const { manifest } = get()
        if (manifest?.has(id)) set({ enfoque: { ...cajaDe(grupoDe(id, manifest).map((i) => manifest.get(i)!)), n: ++n } })
      },

      aislar: (id) => {
        const { manifest } = get()
        if (!manifest?.has(id)) return
        const ids = grupoDe(id, manifest)
        set({ aislado: new Set(ids), enfoque: { ...cajaDe(ids.map((i) => manifest.get(i)!)), n: ++n } })
      },

      mostrarVecinos: (id) => {
        const { manifest } = get()
        const e = manifest?.get(id)
        if (!e || !manifest) return
        const grupo = grupoDe(id, manifest)
        const ids = [...new Set([...grupo, ...grupo.flatMap((g) => vecinosDe(manifest.get(g)!, manifest))])]
        const caja = cajaDe(ids.map((i) => manifest.get(i)!).filter((o) => o.capa !== 'fascias'))
        set({ aislado: new Set(ids), enfoque: { ...caja, n: ++n } })
      },

      ocultar: (id) =>
        set((s) => {
          const ids = s.manifest ? grupoDe(id, s.manifest) : [id]
          return { ocultas: new Set([...s.ocultas, ...ids]), seleccion: ids.includes(s.seleccion ?? '') ? null : s.seleccion }
        }),

      mostrarTodo: () => set({ ocultas: new Set(), aislado: null }),

      filtrarRegion: (region) => {
        const { manifest } = get()
        let caja = CUERPO
        if (region && manifest) {
          const deRegion = [...manifest.values()].filter((e) => e.region === region && e.capa !== 'fascias')
          if (deRegion.length) caja = cajaDe(deRegion)
        }
        set({ region, enfoque: { ...caja, n: ++n } })
      },
    }),
    {
      name: 'anatomia-3d:visor',
      version: 1,
      // Solo se recuerda la configuración de capas; la selección y los filtros son de la sesión.
      partialize: (s) => ({ capas: s.capas }),
      // Si en una versión nueva aparece una capa, conserva su valor por defecto.
      merge: (guardado, actual) => ({
        ...actual,
        capas: { ...actual.capas, ...((guardado as Partial<Estado> | undefined)?.capas ?? {}) },
      }),
    },
  ),
)

export const CAJA_CUERPO = CUERPO
