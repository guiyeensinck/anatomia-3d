// Carga los GLB y agrupa todas las mallas en un BatchedMesh por capa: una sola
// llamada de dibujo por capa, con visibilidad y color por estructura.
import { useEffect, useMemo } from 'react'
import { invalidate, type ThreeEvent } from '@react-three/fiber'
import { useGLTF } from '@react-three/drei'
import * as THREE from 'three'
import { CAPAS, COLOR_CLASE, COLOR_SELECCION, type Capa, type ClaseMaterial, type Estructura } from '../datos/tipos'
import { regionDe, useVisor } from '../estado/store'
import { grupoDe } from '../datos/fichas'

const RUTA_DRACO = '/draco/'
const BASE = ['huesos', 'articulaciones', 'musculos'] as const
const INSERCIONES = ['inserciones'] as const

type Instancia = { lote: THREE.BatchedMesh; indice: number; id: string; capa: Capa; color: THREE.Color }
type Lote = { capa: Capa; malla: THREE.BatchedMesh; material: THREE.MeshStandardMaterial; ids: string[] }

const IDENTIDAD = new THREE.Matrix4()
const SELECCION = new THREE.Color(COLOR_SELECCION)
// Resto de las mallas de la misma estructura (por ejemplo, la otra cabeza del bíceps).
const SELECCION_GRUPO = new THREE.Color('#e0a93a')

// Una estructura con músculo + tendón llega como grupo con una malla por material.
function idDe(m: THREE.Mesh, raiz: THREE.Object3D): string {
  return m.parent && m.parent !== raiz ? m.parent.name : m.name
}

// Variación leve de luminosidad por estructura, para distinguir músculos vecinos.
function matiz(nombre: string): number {
  let h = 0
  for (let i = 0; i < nombre.length; i++) h = (h * 31 + nombre.charCodeAt(i)) | 0
  return ((Math.abs(h) % 100) / 100 - 0.5) * 0.09
}

function construir(escenas: THREE.Object3D[], manifest: Map<string, Estructura>) {
  const porCapa = new Map<Capa, { geo: THREE.BufferGeometry; id: string; clase: ClaseMaterial }[]>()
  for (const raiz of escenas) {
    raiz.traverse((o) => {
      const m = o as THREE.Mesh
      if (!m.isMesh) return
      const id = idDe(m, raiz)
      const e = manifest.get(id)
      if (!e) return
      const clase = ((m.material as THREE.Material).name.replace(/^m_/, '') || e.materiales[0]) as ClaseMaterial
      const capa: Capa = clase === 'tendon' ? 'tendones' : e.capa
      const geo = m.geometry
      for (const nombre of Object.keys(geo.attributes)) if (nombre !== 'position' && nombre !== 'normal') geo.deleteAttribute(nombre)
      if (!geo.attributes.normal) geo.computeVertexNormals()
      if (!geo.index) geo.setIndex([...Array(geo.attributes.position.count).keys()])
      if (!porCapa.has(capa)) porCapa.set(capa, [])
      porCapa.get(capa)!.push({ geo, id, clase })
    })
  }

  const lotes: Lote[] = []
  const instancias = new Map<string, Instancia[]>()
  porCapa.forEach((piezas, capa) => {
    const vertices = piezas.reduce((n, p) => n + p.geo.attributes.position.count, 0)
    const indices = piezas.reduce((n, p) => n + p.geo.index!.count, 0)
    const material = new THREE.MeshStandardMaterial({ color: '#ffffff', roughness: 0.62, metalness: 0 })
    const malla = new THREE.BatchedMesh(piezas.length, vertices, indices, material)
    malla.name = capa
    malla.sortObjects = false
    const ids: string[] = []
    for (const p of piezas) {
      const indice = malla.addInstance(malla.addGeometry(p.geo))
      malla.setMatrixAt(indice, IDENTIDAD)
      const color = new THREE.Color(COLOR_CLASE[p.clase])
      if (p.clase === 'musculo') color.offsetHSL(0, 0, matiz(manifest.get(p.id)!.nombre_en))
      malla.setColorAt(indice, color)
      ids[indice] = p.id
      if (!instancias.has(p.id)) instancias.set(p.id, [])
      instancias.get(p.id)!.push({ lote: malla, indice, id: p.id, capa, color })
      p.geo.dispose()
    }
    lotes.push({ capa, malla, material, ids })
  })
  return { lotes, instancias }
}

const construidos = new Map<string, ReturnType<typeof construir>>()

function Grupo({ archivos }: { archivos: readonly string[] }) {
  const manifest = useVisor((s) => s.manifest)!
  const gltfs = useGLTF(archivos.map((a) => `/modelo/${a}.glb`), RUTA_DRACO)
  // Los lotes se construyen una sola vez por grupo de archivos y viven mientras dure la app:
  // liberarlos al desmontar rompe con StrictMode y con el encendido y apagado de capas.
  const { lotes, instancias } = useMemo(() => {
    const clave = archivos.join('+')
    if (!construidos.has(clave)) construidos.set(clave, construir(gltfs.map((g) => g.scene), manifest))
    return construidos.get(clave)!
  }, [archivos, gltfs, manifest])

  const capas = useVisor((s) => s.capas)
  const seleccion = useVisor((s) => s.seleccion)
  const ocultas = useVisor((s) => s.ocultas)
  const aislado = useVisor((s) => s.aislado)
  const region = useVisor((s) => s.region)

  // Opacidad y visibilidad por capa.
  useEffect(() => {
    for (const l of lotes) {
      const { visible, opacidad } = capas[l.capa]
      const transparente = opacidad < 1
      l.malla.visible = visible
      if (l.material.transparent !== transparente) l.material.needsUpdate = true
      l.material.transparent = transparente
      l.material.opacity = opacidad
      l.material.depthWrite = !transparente
      l.malla.sortObjects = transparente
      l.malla.renderOrder = transparente ? 1 : 0
    }
    invalidate()
  }, [lotes, capas])

  // Visibilidad y color por estructura.
  useEffect(() => {
    const grupo = new Set(seleccion ? grupoDe(seleccion, manifest) : [])
    instancias.forEach((lista, id) => {
      const e = manifest.get(id)!
      const visible =
        grupo.has(id) ||
        (!ocultas.has(id) && (!aislado || aislado.has(id)) && (!region || regionDe(e, manifest) === region))
      for (const i of lista) {
        i.lote.setVisibleAt(i.indice, visible)
        i.lote.setColorAt(i.indice, id === seleccion ? SELECCION : grupo.has(id) ? SELECCION_GRUPO : i.color)
      }
    })
    invalidate()
  }, [instancias, manifest, seleccion, ocultas, aislado, region])

  const alTocar = (ev: ThreeEvent<MouseEvent>) => {
    ev.stopPropagation()
    const { capas, seleccionar } = useVisor.getState()
    // Una capa casi transparente se ve a través y también se toca a través.
    for (const hit of ev.intersections) {
      const lote = lotes.find((l) => l.malla === hit.object)
      if (!lote || hit.batchId === undefined) continue
      if (!capas[lote.capa].visible || capas[lote.capa].opacidad < 0.5) continue
      seleccionar(lote.ids[hit.batchId])
      return
    }
    seleccionar(null)
  }

  return (
    <group onClick={alTocar}>
      {lotes.map((l) => (
        <primitive key={l.capa} object={l.malla} />
      ))}
    </group>
  )
}

export function Modelo() {
  const manifest = useVisor((s) => s.manifest)
  const verInserciones = useVisor((s) => s.capas.inserciones.visible)
  if (!manifest) return null
  return (
    <>
      <Grupo archivos={BASE} />
      {/* Las áreas de inserción se descargan recién cuando se enciende su capa. */}
      {verInserciones && <Grupo archivos={INSERCIONES} />}
    </>
  )
}

export const CAPAS_ORDEN = CAPAS.map((c) => c.capa)
