import { Suspense, useEffect, useRef } from 'react'
import { Canvas, useFrame, useThree } from '@react-three/fiber'
import { OrbitControls } from '@react-three/drei'
import type { OrbitControls as OrbitControlsImpl } from 'three-stdlib'
import * as THREE from 'three'
import { Modelo } from './Modelo'
import { CAJA_CUERPO, useVisor } from '../estado/store'

// Mueve la cámara hasta encuadrar la caja pedida, conservando el ángulo de vista.
function Camara({ margen }: { margen: { arriba: number; abajo: number; izquierda: number } }) {
  const controles = useRef<OrbitControlsImpl>(null)
  const enfoque = useVisor((s) => s.enfoque)
  const { camera, size, invalidate } = useThree()
  const anim = useRef<{ target: THREE.Vector3; pos: THREE.Vector3; t: number } | null>(null)
  const primera = useRef(true)

  useEffect(() => {
    const c = controles.current
    if (!c) return
    const caja = enfoque ?? CAJA_CUERPO
    const cam = camera as THREE.PerspectiveCamera
    // Área libre de la pantalla (descontando barras y paneles) en la que debe entrar la caja.
    const altoLibre = Math.max(size.height - margen.arriba - margen.abajo, 200)
    const anchoLibre = Math.max(size.width - margen.izquierda, 200)
    const mitadV = THREE.MathUtils.degToRad(cam.fov) / 2
    const tanV = Math.tan(mitadV) * (altoLibre / size.height)
    const tanH = Math.tan(mitadV) * (anchoLibre / size.height)
    const ancho = Math.max(caja.tamano[0], caja.tamano[2])
    const alto = caja.tamano[1]
    const distancia = Math.max(alto / 2 / tanV, ancho / 2 / tanH, 0.12) * 1.15 + caja.tamano[2] / 2

    const target = new THREE.Vector3(...caja.centro)
    // Corre el punto de mira para que el modelo quede centrado en el área libre.
    const porPixel = (2 * distancia * Math.tan(mitadV)) / size.height
    const dir = primera.current ? new THREE.Vector3(0, 0, 1) : camera.position.clone().sub(c.target).normalize()
    const derecha = new THREE.Vector3().crossVectors(new THREE.Vector3(0, 1, 0), dir).normalize()
    const arriba = new THREE.Vector3().crossVectors(dir, derecha).normalize()
    target.addScaledVector(arriba, ((margen.abajo - margen.arriba) / 2) * -porPixel)
    target.addScaledVector(derecha, (margen.izquierda / 2) * -porPixel)
    const pos = target.clone().addScaledVector(dir, distancia)

    if (primera.current) {
      primera.current = false
      c.target.copy(target)
      camera.position.copy(pos)
      c.update()
    } else {
      anim.current = { target, pos, t: 0 }
    }
    invalidate()
    // El encuadre se recalcula solo cuando cambia el enfoque pedido.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [enfoque])

  // Cuando se abre o se cierra un panel inferior, el modelo se corre para no quedar tapado,
  // sin tocar el zoom ni el ángulo.
  const abajoPrevio = useRef(margen.abajo)
  useEffect(() => {
    const c = controles.current
    const delta = margen.abajo - abajoPrevio.current
    abajoPrevio.current = margen.abajo
    if (!c || !delta) return
    const cam = camera as THREE.PerspectiveCamera
    const desde = anim.current ?? { target: c.target, pos: camera.position }
    const distancia = desde.pos.distanceTo(desde.target)
    const porPixel = (2 * distancia * Math.tan(THREE.MathUtils.degToRad(cam.fov) / 2)) / size.height
    const corrimiento = new THREE.Vector3().setFromMatrixColumn(camera.matrixWorld, 1).multiplyScalar((-delta / 2) * porPixel)
    anim.current = { target: desde.target.clone().add(corrimiento), pos: desde.pos.clone().add(corrimiento), t: 0 }
    invalidate()
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [margen.abajo])

  useFrame((_, dt) => {
    const a = anim.current
    const c = controles.current
    if (!a || !c) return
    a.t = Math.min(a.t + dt / 0.45, 1)
    const k = 1 - Math.pow(1 - a.t, 3)
    c.target.lerp(a.target, k)
    camera.position.lerp(a.pos, k)
    c.update()
    if (a.t >= 1) anim.current = null
    invalidate()
  })

  return (
    <OrbitControls
      ref={controles}
      makeDefault
      enableDamping
      dampingFactor={0.12}
      minDistance={0.1}
      maxDistance={7}
      zoomToCursor
      onStart={() => (anim.current = null)}
    />
  )
}

export function Escena({ margen }: { margen: { arriba: number; abajo: number; izquierda: number } }) {
  const seleccionar = useVisor((s) => s.seleccionar)
  return (
    <Canvas
      frameloop="demand"
      camera={{ position: [0, 0.9, 3.2], fov: 35, near: 0.02, far: 40 }}
      dpr={[1, 2]}
      gl={{ antialias: true, powerPreference: 'high-performance' }}
      onPointerMissed={() => seleccionar(null)}
      // Solo en desarrollo: expone el renderer para medir llamadas de dibujo en scripts/captura.mjs.
      onCreated={({ gl }) => {
        if (import.meta.env.DEV) (window as unknown as { __gl: unknown }).__gl = gl
      }}
    >
      <color attach="background" args={['#10151a']} />
      <hemisphereLight args={['#ffffff', '#39444e', 1.7]} />
      <directionalLight position={[2, 4, 3]} intensity={1.7} />
      <directionalLight position={[-3, 2, -3]} intensity={0.9} />
      <Suspense fallback={null}>
        <Modelo />
      </Suspense>
      <Camara margen={margen} />
    </Canvas>
  )
}
