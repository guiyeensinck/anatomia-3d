import { CAPAS } from '../datos/tipos'
import { useVisor } from '../estado/store'

export function Capas() {
  const capas = useVisor((s) => s.capas)
  const alternar = useVisor((s) => s.alternarCapa)
  const opacidad = useVisor((s) => s.opacidadCapa)
  return (
    <ul className="flex flex-col">
      {CAPAS.map((c) => {
        const estado = capas[c.capa]
        return (
          <li key={c.capa} className="flex min-h-12 items-center gap-3 py-1">
            <button
              type="button"
              role="switch"
              aria-checked={estado.visible}
              aria-label={c.etiqueta}
              onClick={() => alternar(c.capa)}
              className={`relative h-7 w-12 shrink-0 rounded-full transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-amber-400 ${
                estado.visible ? 'bg-amber-400' : 'bg-white/15'
              }`}
            >
              <span
                className={`absolute top-0.5 left-0.5 size-6 rounded-full bg-white shadow transition-transform ${
                  estado.visible ? 'translate-x-5' : ''
                }`}
              />
            </button>
            <div className="min-w-0 flex-1">
              <p className={`text-[15px] leading-tight ${estado.visible ? 'text-white' : 'text-white/55'}`}>{c.etiqueta}</p>
              {c.ayuda && <p className="text-xs leading-tight text-white/45">{c.ayuda}</p>}
            </div>
            <input
              type="range"
              min={0.15}
              max={1}
              step={0.05}
              value={estado.opacidad}
              disabled={!estado.visible}
              aria-label={`Transparencia de ${c.etiqueta.toLowerCase()}`}
              title="Transparencia"
              onChange={(e) => opacidad(c.capa, Number(e.target.value))}
              className="h-8 w-24 shrink-0 accent-amber-400 disabled:opacity-30"
            />
          </li>
        )
      })}
    </ul>
  )
}
