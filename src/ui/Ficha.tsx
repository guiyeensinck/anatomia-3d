import { useEffect, useState, type ReactNode } from 'react'
import { ETIQUETA_CAPA, ETIQUETA_REGION, nombreDe } from '../datos/tipos'
import { fichaDeMalla, type Ficha as DatosFicha, type Relacion } from '../datos/fichas'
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

function Seccion({ titulo, children }: { titulo: string; children: ReactNode }) {
  return (
    <div>
      <h3 className="mb-1 text-xs font-semibold tracking-wide text-amber-300/90 uppercase">{titulo}</h3>
      <div className="text-[15px] leading-relaxed text-white/85">{children}</div>
    </div>
  )
}

function Lista({ items }: { items: string[] }) {
  if (items.length === 1) return <p>{items[0]}</p>
  return (
    <ul className="list-disc space-y-0.5 pl-5 marker:text-white/35">
      {items.map((i) => (
        <li key={i}>{i}</li>
      ))}
    </ul>
  )
}

function Relaciones({ items, lado }: { items: Relacion[]; lado: '_l' | '_r' }) {
  const irAFicha = useVisor((s) => s.irAFicha)
  return (
    <ul className="flex flex-wrap gap-2 pt-0.5">
      {items.map((r) =>
        r.ficha ? (
          <li key={r.nombre}>
            <button
              type="button"
              onClick={() => irAFicha(r.ficha!, lado)}
              className="min-h-9 rounded-full border border-amber-400/40 px-3 text-sm text-amber-200 hover:bg-amber-400/10"
            >
              {r.nombre}
            </button>
          </li>
        ) : (
          <li key={r.nombre} className="flex min-h-9 items-center rounded-full border border-white/12 px-3 text-sm text-white/70">
            {r.nombre}
          </li>
        ),
      )}
    </ul>
  )
}

function Detalle({ f, lado }: { f: DatosFicha; lado: '_l' | '_r' }) {
  const hay50 = f.a_los_50.cambios || f.a_los_50.lesiones.length > 0
  return (
    <div className="mt-4 flex flex-col gap-4 border-t border-white/10 pt-4">
      {hay50 && (
        <div className="rounded-xl bg-amber-400/8 p-3">
          <Seccion titulo="A los 50">
            {f.a_los_50.cambios && <p>{f.a_los_50.cambios}</p>}
            {f.a_los_50.lesiones.length > 0 && (
              <div className="mt-2">
                <p className="mb-1 text-sm text-white/60">Molestias y lesiones frecuentes:</p>
                <Lista items={f.a_los_50.lesiones} />
              </div>
            )}
          </Seccion>
        </div>
      )}
      {f.accion.length > 0 && (
        <Seccion titulo="Qué hace">
          <Lista items={f.accion} />
        </Seccion>
      )}
      {f.origen.length > 0 && (
        <Seccion titulo="Origen (dónde nace)">
          <Lista items={f.origen} />
        </Seccion>
      )}
      {f.insercion.length > 0 && (
        <Seccion titulo="Inserción (dónde termina)">
          <Lista items={f.insercion} />
        </Seccion>
      )}
      {f.inervacion.nervio && (
        <Seccion titulo="Nervio que lo activa">
          <p>
            {f.inervacion.nervio}
            {f.inervacion.raices && <span className="text-white/55"> · raíces {f.inervacion.raices}</span>}
          </p>
        </Seccion>
      )}
      {f.articulaciones.length > 0 && (
        <Seccion titulo="Articulaciones que cruza">
          <Lista items={f.articulaciones} />
        </Seccion>
      )}
      {f.agonistas.length > 0 && (
        <Seccion titulo="Trabajan con él (agonistas)">
          <Relaciones items={f.agonistas} lado={lado} />
        </Seccion>
      )}
      {f.antagonistas.length > 0 && (
        <Seccion titulo="Hacen lo contrario (antagonistas)">
          <Relaciones items={f.antagonistas} lado={lado} />
        </Seccion>
      )}
      {f.revision === 'sin-revisar' && (
        <p className="text-xs text-white/45">Contenido educativo, todavía sin revisar por un profesional de la salud.</p>
      )}
    </div>
  )
}

// Ficha de la estructura elegida. Si la malla pertenece a una ficha anatómica se muestra
// su contenido; si no, solo los datos del modelo.
export function Ficha({ siempreAbierta = false }: { siempreAbierta?: boolean }) {
  const manifest = useVisor((s) => s.manifest)
  const id = useVisor((s) => s.seleccion)
  const { seleccionar, aislar, ocultar, mostrarVecinos, centrar, irA } = useVisor.getState()
  const [abierta, setAbierta] = useState(false)
  const e = id && manifest ? manifest.get(id) : undefined
  const f = e ? fichaDeMalla(e.id) : undefined

  useEffect(() => setAbierta(false), [f?.id])

  if (!e || !manifest) return null

  const region = regionDe(e, manifest)
  const lado = e.id.endsWith('_l') ? '_l' : '_r'
  const musculo = e.insercion?.musculo ? manifest.get(e.insercion.musculo) : undefined
  const hueso = e.insercion?.hueso ? manifest.get(e.insercion.hueso) : undefined
  const datos = [ETIQUETA_CAPA[e.capa], region && ETIQUETA_REGION[region], e.lado && `Lado ${e.lado}`].filter(Boolean)
  const verDetalle = f && (siempreAbierta || abierta)

  return (
    <section
      aria-label="Estructura elegida"
      className="flex max-h-[inherit] flex-col rounded-2xl border border-white/10 bg-[#161d24]/95 shadow-2xl backdrop-blur"
    >
      <div className="overflow-y-auto overscroll-contain p-4">
        <div className="flex items-start gap-2">
          <div className="min-w-0 flex-1">
            <h2 className="text-lg leading-snug font-semibold text-balance text-white">{f ? f.nombre.es : nombreDe(e)}</h2>
            {(f ? f.nombre.la : e.nombre_la) && <p className="text-sm text-white/60 italic">{f ? f.nombre.la : e.nombre_la}</p>}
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

        <p className="mt-1.5 text-sm text-white/65">
          {f && f.mallas.length > 1 && <span className="text-white/85">{nombreDe(e)} · </span>}
          {datos.join(' · ')}
        </p>

        {f?.explicacion && <p className="mt-3 text-[15px] leading-relaxed text-white/90">{f.explicacion}</p>}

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

        {f && !siempreAbierta && (
          <button
            type="button"
            aria-expanded={abierta}
            onClick={() => setAbierta((a) => !a)}
            className="mt-3 h-11 w-full rounded-xl border border-white/12 text-sm font-medium text-white/85 hover:bg-white/8"
          >
            {abierta ? 'Ver menos' : 'Ver ficha completa'}
          </button>
        )}

        {verDetalle && <Detalle f={f} lado={lado} />}
      </div>
    </section>
  )
}
