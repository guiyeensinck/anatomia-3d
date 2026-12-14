import type { ReactNode } from 'react'
import { ETIQUETA_CAPA, ETIQUETA_REGION, nombreDe } from '../datos/tipos'
import { regionDe, useVisor } from '../estado/store'
import { IconoAislar, IconoCentrar, IconoCerrar, IconoOcultar, IconoVecinos } from './iconos'

function Accion({ etiqueta, icono, onClick }: { etiqueta: string; icono: ReactNode; onClick: () => void }) {
  return (
    <button
      type="button"
      onClick={onClick}
      className="flex min-h-14 flex-1 flex-col items-center justify-center gap-1 rounded-xl bg-white/8 px-1 text-xs font-medium text-white/85 hover:bg-white/14 active:bg-white/20"
    >
      {icono}
      {etiqueta}
    </button>
  )
}

// Ficha básica de la estructura elegida. El contenido anatómico completo llega con las fichas JSON.
export function Ficha() {
  const manifest = useVisor((s) => s.manifest)
  const id = useVisor((s) => s.seleccion)
  const { seleccionar, aislar, ocultar, mostrarVecinos, centrar, irA } = useVisor.getState()
  const e = id && manifest ? manifest.get(id) : undefined
  if (!e || !manifest) return null

  const region = regionDe(e, manifest)
  const musculo = e.insercion?.musculo ? manifest.get(e.insercion.musculo) : undefined
  const hueso = e.insercion?.hueso ? manifest.get(e.insercion.hueso) : undefined
  const datos = [ETIQUETA_CAPA[e.capa], region && ETIQUETA_REGION[region], e.lado && `Lado ${e.lado}`].filter(Boolean)

  return (
    <section aria-label="Estructura elegida" className="rounded-2xl border border-white/10 bg-[#161d24]/95 p-4 shadow-2xl backdrop-blur">
      <div className="flex items-start gap-2">
        <div className="min-w-0 flex-1">
          <h2 className="text-lg leading-snug font-semibold text-balance text-white">{nombreDe(e)}</h2>
          {e.nombre_la && <p className="text-sm text-white/60 italic">{e.nombre_la}</p>}
        </div>
        <button
          type="button"
          aria-label="Cerrar"
          onClick={() => seleccionar(null)}
          className="-mt-1.5 -mr-1.5 grid size-11 shrink-0 place-items-center rounded-full text-white/60 hover:bg-white/10 hover:text-white"
        >
          <IconoCerrar />
        </button>
      </div>

      <p className="mt-1.5 text-sm text-white/65">{datos.join(' · ')}</p>

      {e.insercion && (
        <p className="mt-2 text-sm text-white/80">
          {e.insercion.tipo === 'origen' ? 'Origen' : 'Inserción'}
          {musculo && (
            <>
              {' de '}
              <button type="button" className="text-amber-300 underline underline-offset-2" onClick={() => irA(musculo.id)}>
                {nombreDe(musculo)}
              </button>
            </>
          )}
          {hueso && (
            <>
              {' en '}
              <button type="button" className="text-amber-300 underline underline-offset-2" onClick={() => irA(hueso.id)}>
                {nombreDe(hueso)}
              </button>
            </>
          )}
          .
        </p>
      )}

      <div className="mt-3 flex gap-2">
        <Accion etiqueta="Aislar" icono={<IconoAislar />} onClick={() => aislar(e.id)} />
        <Accion etiqueta="Vecinos" icono={<IconoVecinos />} onClick={() => mostrarVecinos(e.id)} />
        <Accion etiqueta="Ocultar" icono={<IconoOcultar />} onClick={() => ocultar(e.id)} />
        <Accion etiqueta="Centrar" icono={<IconoCentrar />} onClick={() => centrar(e.id)} />
      </div>
    </section>
  )
}
