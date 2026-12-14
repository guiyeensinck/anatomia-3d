// Fase 1: escena mínima para validar el modelo (peso, triángulos, fps, IDs).
// La UI definitiva del visor se construye en la Fase 2.
import { Suspense, useEffect, useMemo, useRef, useState } from 'react'
import { Canvas, useFrame, useThree, type ThreeEvent } from '@react-three/fiber'
import { OrbitControls, useGLTF } from '@react-three/drei'
import * as THREE from 'three'

const ARCHIVOS = ['huesos', 'articulaciones', 'musculos', 'inserciones'] as const
type Clave = (typeof ARCHIVOS)[number]

// Capas del manifest (campo "capa"), en el orden en que se muestran.
const CAPAS: { capa: string; etiqueta: string; inicial: boolean }[] = [
  { capa: 'musculos-superficiales', etiqueta: 'Músculos superficiales', inicial: true },
  { capa: 'musculos-profundos', etiqueta: 'Músculos profundos', inicial: true },
  { capa: 'tendones', etiqueta: 'Tendones', inicial: true },
  { capa: 'ligamentos', etiqueta: 'Ligamentos', inicial: true },
  { capa: 'articulaciones', etiqueta: 'Articulaciones', inicial: true },
  { capa: 'huesos', etiqueta: 'Huesos', inicial: true },
  { capa: 'cartilagos', etiqueta: 'Cartílagos', inicial: true },
  { capa: 'fascias', etiqueta: 'Fascias', inicial: false },
  { capa: 'bursas', etiqueta: 'Bursas', inicial: false },
  { capa: 'vainas-tendinosas', etiqueta: 'Vainas tendinosas', inicial: false },
  { capa: 'inserciones', etiqueta: 'Orígenes e inserciones', inicial: false },
]

type Estructura = {
  id: string
  archivo: string
  capa: string
  lado: string | null
  nombre_en: string
  nombre_es: string | null
  nombre_la: string | null
  region: string | null
  triangulos: number
}

const RESALTE = new THREE.MeshStandardMaterial({ color: '#f5b301', roughness: 0.5 })

function Capa({
  clave,
  onElegir,
  elegido,
  manifest,
  visibles,
}: {
  clave: Clave
  onElegir: (id: string) => void
  elegido: string | null
  manifest: Map<string, Estructura>
  visibles: Record<string, boolean>
}) {
  const { scene } = useGLTF(`/modelo/${clave}.glb`, '/draco/')
  const originales = useRef(new Map<THREE.Mesh, THREE.Material | THREE.Material[]>())

  useEffect(() => {
    scene.traverse((o) => {
      const m = o as THREE.Mesh
      if (!m.isMesh) return
      if (!originales.current.has(m)) originales.current.set(m, m.material)
      const id = idDe(m)
      m.material = id === elegido ? RESALTE : originales.current.get(m)!
      // El tendón es un material dentro de la malla del músculo: se apaga por separado.
      const esTendon = (originales.current.get(m) as THREE.Material).name === 'm_tendon'
      const capa = manifest.get(id)?.capa ?? ''
      m.visible = esTendon ? !!visibles['tendones'] : !!visibles[capa]
    })
  }, [scene, elegido, manifest, visibles])

  return (
    <primitive
      object={scene}
      onClick={(e: ThreeEvent<MouseEvent>) => {
        e.stopPropagation()
        // El raycaster también devuelve mallas ocultas: se toma la primera visible.
        const toque = e.intersections.find((i) => i.object.visible)
        if (toque) onElegir(idDe(toque.object))
      }}
    />
  )
}

// Una estructura con músculo + tendón llega como grupo con una malla por material.
function idDe(o: THREE.Object3D): string {
  const p = o.parent
  return p && p.type === 'Group' && p.parent && p.parent.type !== 'Scene' ? p.name : o.name
}

function Medidor({ onDatos }: { onDatos: (d: { fps: number; llamadas: number; tris: number }) => void }) {
  const gl = useThree((s) => s.gl)
  const acc = useRef({ t: 0, n: 0 })
  useFrame((_, dt) => {
    acc.current.t += dt
    acc.current.n += 1
    if (acc.current.t >= 0.5) {
      onDatos({
        fps: Math.round(acc.current.n / acc.current.t),
        llamadas: gl.info.render.calls,
        tris: gl.info.render.triangles,
      })
      acc.current = { t: 0, n: 0 }
    }
  })
  return null
}

export default function App() {
  const [visibles, setVisibles] = useState<Record<string, boolean>>(() =>
    Object.fromEntries(CAPAS.map((c) => [c.capa, c.inicial])),
  )
  const [manifest, setManifest] = useState<Map<string, Estructura> | null>(null)
  const [elegido, setElegido] = useState<string | null>(null)
  const [datos, setDatos] = useState({ fps: 0, llamadas: 0, tris: 0 })

  useEffect(() => {
    fetch('/modelo/manifest.json')
      .then((r) => r.json())
      .then((m: { estructuras: Estructura[] }) => setManifest(new Map(m.estructuras.map((e) => [e.id, e]))))
  }, [])

  // Solo se descarga un GLB cuando alguna de sus capas está encendida.
  const archivosActivos = useMemo(() => {
    const activos = new Set<string>()
    manifest?.forEach((e) => {
      if (visibles[e.capa] || (e.capa.startsWith('musculos') && visibles['tendones'])) activos.add(e.archivo.replace('.glb', ''))
    })
    return activos
  }, [manifest, visibles])

  const ficha = useMemo(() => (elegido && manifest ? manifest.get(elegido) : undefined), [elegido, manifest])

  return (
    <div className="relative h-full w-full select-none">
      <Canvas camera={{ position: [0, 1.0, 2.6], fov: 35, near: 0.01, far: 50 }} dpr={[1, 2]}>
        <color attach="background" args={['#0f1418']} />
        <hemisphereLight args={['#ffffff', '#3a4650', 1.6]} />
        <directionalLight position={[2, 4, 3]} intensity={1.8} />
        <directionalLight position={[-3, 2, -3]} intensity={0.8} />
        <Suspense fallback={null}>
          {manifest &&
            ARCHIVOS.filter((a) => archivosActivos.has(a)).map((a) => (
              <Capa key={a} clave={a} elegido={elegido} onElegir={setElegido} manifest={manifest} visibles={visibles} />
            ))}
        </Suspense>
        <OrbitControls target={[0, 0.9, 0]} enableDamping minDistance={0.15} maxDistance={6} />
        <Medidor onDatos={setDatos} />
      </Canvas>

      <div className="pointer-events-none absolute inset-x-0 top-0 flex flex-col gap-2 p-3 text-sm">
        <div className="pointer-events-auto w-fit rounded-xl bg-black/55 p-3 backdrop-blur">
          <p className="mb-2 text-xs font-semibold uppercase tracking-wide text-white/60">Fase 1 · prueba del modelo</p>
          <div className="grid grid-cols-2 gap-x-4">
            {CAPAS.map((c) => (
              <label key={c.capa} className="flex min-h-9 items-center gap-2">
                <input
                  type="checkbox"
                  className="size-4 shrink-0 accent-amber-400"
                  checked={visibles[c.capa]}
                  onChange={(e) => setVisibles((v) => ({ ...v, [c.capa]: e.target.checked }))}
                />
                {c.etiqueta}
              </label>
            ))}
          </div>
          <p className="mt-2 font-mono text-xs tabular-nums text-white/70">
            {datos.fps} fps · {datos.llamadas} draw calls · {(datos.tris / 1000).toFixed(0)} k triángulos
          </p>
        </div>
      </div>

      {elegido && (
        <div className="absolute inset-x-0 bottom-0 p-3">
          <div className="mx-auto max-w-md rounded-xl bg-black/70 p-4 backdrop-blur">
            <p className="text-base font-semibold">{ficha?.nombre_es ?? ficha?.nombre_en ?? elegido}</p>
            {ficha?.nombre_la && <p className="text-sm italic text-white/70">{ficha.nombre_la}</p>}
            <p className="mt-1 text-xs text-white/60">
              {[ficha?.capa, ficha?.region, ficha?.lado].filter(Boolean).join(' · ')}
            </p>
            <p className="mt-1 break-all font-mono text-xs text-amber-300/90">{elegido}</p>
          </div>
        </div>
      )}
    </div>
  )
}
