import { useEffect, useState } from 'react'
import { useProgress } from '@react-three/drei'
import { Escena } from './visor/Escena'
import { useVisor } from './estado/store'
import { Buscador } from './ui/Buscador'
import { Regiones } from './ui/Regiones'
import { Capas } from './ui/Capas'
import { Ficha } from './ui/Ficha'
import { Creditos } from './ui/Creditos'
import { IconoCapas, IconoCerrar, IconoInfo } from './ui/iconos'
import { useEsEscritorio } from './ui/useEsEscritorio'

const panel = 'rounded-2xl border border-white/10 bg-[#161d24]/95 backdrop-blur'
const botonRedondo =
  'grid size-12 shrink-0 place-items-center rounded-2xl border border-white/10 bg-[#161d24]/95 text-white/80 backdrop-blur hover:bg-white/10'

function Cargando() {
  const manifest = useVisor((s) => s.manifest)
  const { progress, active } = useProgress()
  const [listo, setListo] = useState(false)
  useEffect(() => {
    if (manifest && !active && progress >= 100) setListo(true)
  }, [manifest, active, progress])
  if (listo) return null
  return (
    <div className="pointer-events-none absolute inset-0 grid place-items-center" role="status">
      <div className="flex flex-col items-center gap-3">
        <div className="h-1 w-44 overflow-hidden rounded-full bg-white/12">
          <div className="h-full rounded-full bg-amber-400 transition-[width]" style={{ width: `${Math.max(progress, 6)}%` }} />
        </div>
        <p className="text-sm text-white/70">Cargando el modelo…</p>
      </div>
    </div>
  )
}

// Aviso cuando hay estructuras ocultas o una vista aislada, con la salida a un toque.
function AvisoVista() {
  const ocultas = useVisor((s) => s.ocultas.size)
  const aislado = useVisor((s) => s.aislado?.size ?? 0)
  const mostrarTodo = useVisor((s) => s.mostrarTodo)
  if (!ocultas && !aislado) return null
  const texto = aislado
    ? aislado === 1
      ? 'Vista aislada'
      : `Mostrando ${aislado} estructuras`
    : ocultas === 1
      ? '1 estructura oculta'
      : `${ocultas} estructuras ocultas`
  return (
    <div className={`${panel} pointer-events-auto flex w-fit items-center gap-3 self-center py-1.5 pr-1.5 pl-4 shadow-xl`}>
      <span className="text-sm text-white/80">{texto}</span>
      <button
        type="button"
        onClick={mostrarTodo}
        className="h-10 rounded-xl bg-amber-400 px-4 text-sm font-semibold text-black hover:bg-amber-300"
      >
        Mostrar todo
      </button>
    </div>
  )
}

function Ayuda() {
  const [visible, setVisible] = useState(() => !localStorage.getItem('anatomia-3d:ayuda-vista'))
  const tactil = typeof window !== 'undefined' && window.matchMedia('(pointer: coarse)').matches
  if (!visible) return null
  return (
    <button
      type="button"
      onClick={() => {
        localStorage.setItem('anatomia-3d:ayuda-vista', '1')
        setVisible(false)
      }}
      className={`${panel} pointer-events-auto flex items-center gap-2 self-center px-4 py-2.5 text-left text-sm text-white/80 shadow-xl`}
    >
      <span>
        {tactil
          ? 'Un dedo para rotar, dos para acercar y mover. Tocá una estructura para ver qué es.'
          : 'Arrastrá para rotar, rueda para acercar, clic derecho para mover. Hacé clic en una estructura para ver qué es.'}
      </span>
      <IconoCerrar width={16} height={16} className="shrink-0 text-white/50" />
    </button>
  )
}

export default function App() {
  const escritorio = useEsEscritorio()
  const cargarManifest = useVisor((s) => s.cargarManifest)
  const haySeleccion = useVisor((s) => s.seleccion !== null)
  const [capasAbiertas, setCapasAbiertas] = useState(false)
  const [creditos, setCreditos] = useState(false)

  useEffect(() => {
    cargarManifest()
  }, [cargarManifest])

  // Si se elige una estructura en el celular, la ficha reemplaza al panel de capas.
  useEffect(() => {
    if (haySeleccion) setCapasAbiertas(false)
  }, [haySeleccion])

  const margen = escritorio
    ? { arriba: 0, abajo: 0, izquierda: 352 }
    : { arriba: 124, abajo: capasAbiertas ? Math.round(window.innerHeight * 0.46) : haySeleccion ? 200 : 24, izquierda: 0 }

  return (
    <div className="relative h-full w-full overflow-hidden">
      <div className="absolute inset-0">
        <Escena margen={margen} />
      </div>
      <Cargando />

      {escritorio ? (
        <>
          <aside className="pointer-events-none absolute inset-y-0 left-0 flex w-[352px] flex-col gap-3 p-4">
            <div className="pointer-events-auto">
              <Buscador />
            </div>
            <div className={`${panel} pointer-events-auto flex min-h-0 flex-col gap-4 overflow-y-auto p-4`}>
              <div>
                <h2 className="mb-2 text-xs font-semibold tracking-wide text-white/50 uppercase">Región</h2>
                <Regiones envolver />
              </div>
              <div>
                <h2 className="mb-1 text-xs font-semibold tracking-wide text-white/50 uppercase">Capas y transparencia</h2>
                <Capas />
              </div>
              <button
                type="button"
                onClick={() => setCreditos(true)}
                className="flex h-10 items-center gap-2 self-start rounded-lg px-1 text-sm text-white/60 hover:text-white"
              >
                <IconoInfo width={18} height={18} /> Créditos y licencia
              </button>
            </div>
          </aside>
          <div className="pointer-events-none absolute inset-y-0 right-0 flex w-[392px] flex-col gap-3 p-4">
            <div className="pointer-events-auto max-h-full min-h-0">
              <Ficha siempreAbierta />
            </div>
          </div>
          <div className="pointer-events-none absolute inset-x-0 bottom-4 flex flex-col items-center gap-2 pl-[352px]">
            <AvisoVista />
            <Ayuda />
          </div>
        </>
      ) : (
        <>
          <header className="pointer-events-none absolute inset-x-0 top-0 flex flex-col gap-2 pt-[max(0.75rem,env(safe-area-inset-top))]">
            <div className="pointer-events-auto flex gap-2 px-3">
              <div className="min-w-0 flex-1">
                <Buscador />
              </div>
              <button
                type="button"
                aria-label="Capas y transparencia"
                aria-expanded={capasAbiertas}
                onClick={() => setCapasAbiertas((a) => !a)}
                className={`${botonRedondo} ${capasAbiertas ? 'border-amber-400/80 text-amber-300' : ''}`}
              >
                <IconoCapas />
              </button>
              <button type="button" aria-label="Créditos y licencia" onClick={() => setCreditos(true)} className={botonRedondo}>
                <IconoInfo />
              </button>
            </div>
            <div className="pointer-events-auto">
              <Regiones />
            </div>
          </header>

          <div className="pointer-events-none absolute inset-x-0 bottom-0 flex flex-col gap-2 px-3 pb-[max(0.75rem,env(safe-area-inset-bottom))]">
            <AvisoVista />
            {!haySeleccion && !capasAbiertas && <Ayuda />}
            {capasAbiertas ? (
              <section aria-label="Capas y transparencia" className={`${panel} pointer-events-auto max-h-[46vh] overflow-y-auto overscroll-contain px-4 pt-2 pb-3 shadow-2xl`}>
                <div className="sticky top-0 -mx-4 flex items-center justify-between bg-[#161d24] px-4">
                  <h2 className="text-sm font-semibold text-white">Capas y transparencia</h2>
                  <button
                    type="button"
                    aria-label="Cerrar capas"
                    onClick={() => setCapasAbiertas(false)}
                    className="-mr-2 grid size-11 place-items-center rounded-full text-white/60 hover:text-white"
                  >
                    <IconoCerrar />
                  </button>
                </div>
                <Capas />
              </section>
            ) : (
              <div className="pointer-events-auto max-h-[68vh] empty:hidden">
                <Ficha />
              </div>
            )}
          </div>
        </>
      )}

      {creditos && <Creditos onCerrar={() => setCreditos(false)} />}
    </div>
  )
}
