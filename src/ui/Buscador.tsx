import { useMemo, useRef, useState } from 'react'
import { ETIQUETA_CAPA, nombreDe, sinAcentos, type Estructura } from '../datos/tipos'
import { useVisor } from '../estado/store'
import { FICHAS } from '../datos/fichas'
import { IconoBuscar, IconoCerrar } from './iconos'

const LADO = { izquierdo: 'izq.', derecho: 'der.' } as const

export function Buscador() {
  const manifest = useVisor((s) => s.manifest)
  const irA = useVisor((s) => s.irA)
  const irAFicha = useVisor((s) => s.irAFicha)
  const [texto, setTexto] = useState('')
  const [abierto, setAbierto] = useState(false)
  const entrada = useRef<HTMLInputElement>(null)

  // Las áreas de inserción repiten el nombre del músculo: se llega a ellas desde la ficha.
  const indice = useMemo(
    () =>
      manifest
        ? [...manifest.values()]
            .filter((e) => e.capa !== 'inserciones')
            .map((e) => ({ e, clave: sinAcentos([e.nombre_es, e.nombre_la, e.nombre_en].filter(Boolean).join(' | ')) }))
        : [],
    [manifest],
  )

  const resultados = useMemo(() => {
    const q = sinAcentos(texto.trim())
    if (q.length < 2) return []
    const palabras = q.split(/\s+/)
    const hallados: { e: Estructura; puntos: number }[] = []
    for (const { e, clave } of indice) {
      if (!palabras.every((p) => clave.includes(p))) continue
      const nombre = sinAcentos(nombreDe(e))
      const puntos = (nombre.startsWith(q) ? 0 : nombre.includes(q) ? 1 : 2) + nombre.length / 1000
      hallados.push({ e, puntos })
    }
    return hallados.sort((a, b) => a.puntos - b.puntos || (a.e.lado === 'derecho' ? -1 : 1)).slice(0, 40)
  }, [texto, indice])

  // Las fichas van primero: se buscan también por su nombre común ("gemelos", "cuádriceps").
  const fichas = useMemo(() => {
    const q = sinAcentos(texto.trim())
    if (q.length < 2) return []
    const palabras = q.split(/\s+/)
    return [...FICHAS.values()]
      .map((f) => ({ f, clave: sinAcentos([f.nombre.es, f.nombre.la, ...f.tambien_conocido].join(' | ')) }))
      .filter(({ clave }) => palabras.every((p) => clave.includes(p)))
      .map(({ f }) => f)
      .sort((a, b) => a.nombre.es.localeCompare(b.nombre.es))
  }, [texto])

  const cerrar = () => {
    setTexto('')
    setAbierto(false)
    entrada.current?.blur()
  }

  const elegir = (id: string) => {
    irA(id)
    setTexto('')
    setAbierto(false)
    entrada.current?.blur()
  }

  return (
    <div className="relative">
      <label className="flex h-12 items-center gap-2 rounded-2xl border border-white/10 bg-[#161d24]/95 px-3.5 text-white/60 backdrop-blur focus-within:border-amber-400/70">
        <IconoBuscar className="shrink-0" />
        <span className="sr-only">Buscar una estructura</span>
        <input
          ref={entrada}
          type="search"
          enterKeyHint="search"
          autoComplete="off"
          spellCheck={false}
          placeholder="Buscar músculo, hueso…"
          className="h-full min-w-0 flex-1 bg-transparent text-base text-white outline-none placeholder:text-white/40 [&::-webkit-search-cancel-button]:hidden"
          value={texto}
          onChange={(e) => {
            setTexto(e.target.value)
            setAbierto(true)
          }}
          onFocus={() => setAbierto(true)}
          onKeyDown={(e) => {
            if (e.key === 'Enter') {
              if (fichas[0]) (irAFicha(fichas[0].id), cerrar())
              else if (resultados[0]) elegir(resultados[0].e.id)
            }
            if (e.key === 'Escape') setAbierto(false)
          }}
        />
        {texto && (
          <button
            type="button"
            aria-label="Borrar búsqueda"
            className="-mr-2 grid size-10 shrink-0 place-items-center rounded-full text-white/60 hover:text-white"
            onClick={() => {
              setTexto('')
              entrada.current?.focus()
            }}
          >
            <IconoCerrar width={18} height={18} />
          </button>
        )}
      </label>

      {abierto && texto.trim().length >= 2 && (
        <ul
          role="listbox"
          aria-label="Resultados"
          className="absolute inset-x-0 top-full z-20 mt-2 max-h-[50vh] overflow-y-auto overscroll-contain rounded-2xl border border-white/10 bg-[#161d24] py-1 shadow-2xl"
        >
          {resultados.length === 0 && fichas.length === 0 && <li className="px-4 py-3 text-sm text-white/60">No encontré nada con ese nombre.</li>}
          {fichas.map((f) => (
            <li key={f.id} role="option" aria-selected={false}>
              <button
                type="button"
                className="flex min-h-12 w-full flex-col justify-center px-4 py-1.5 text-left hover:bg-white/8 focus-visible:bg-white/8 focus-visible:outline-none"
                onClick={() => (irAFicha(f.id), cerrar())}
              >
                <span className="text-[15px] leading-snug font-medium text-white">{f.nombre.es}</span>
                <span className="text-xs text-amber-300/90">Músculo con ficha completa</span>
              </button>
            </li>
          ))}
          {resultados.map(({ e }) => (
            <li key={e.id} role="option" aria-selected={false}>
              <button
                type="button"
                className="flex min-h-12 w-full flex-col justify-center px-4 py-1.5 text-left hover:bg-white/8 focus-visible:bg-white/8 focus-visible:outline-none"
                onClick={() => elegir(e.id)}
              >
                <span className="text-[15px] leading-snug text-white">
                  {nombreDe(e)}
                  {e.lado && <span className="text-white/50"> · {LADO[e.lado]}</span>}
                </span>
                <span className="text-xs text-white/50">{ETIQUETA_CAPA[e.capa]}</span>
              </button>
            </li>
          ))}
        </ul>
      )}
    </div>
  )
}
