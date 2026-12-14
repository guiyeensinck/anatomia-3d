import { REGIONES } from '../datos/tipos'
import { useVisor } from '../estado/store'

export function Regiones({ envolver = false }: { envolver?: boolean }) {
  const region = useVisor((s) => s.region)
  const filtrar = useVisor((s) => s.filtrarRegion)
  const chip = (activo: boolean) =>
    `h-10 shrink-0 rounded-full border px-4 text-sm font-medium transition-colors ${
      activo
        ? 'border-amber-400 bg-amber-400 text-black'
        : 'border-white/10 bg-[#161d24]/95 text-white/80 backdrop-blur hover:bg-white/10'
    }`
  return (
    <div
      role="group"
      aria-label="Filtrar por región"
      className={envolver ? 'flex flex-wrap gap-2' : 'flex gap-2 overflow-x-auto px-3 pb-1 [scrollbar-width:none]'}
    >
      <button type="button" aria-pressed={region === null} className={chip(region === null)} onClick={() => filtrar(null)}>
        Todo
      </button>
      {REGIONES.map((r) => (
        <button
          key={r.region}
          type="button"
          aria-pressed={region === r.region}
          className={chip(region === r.region)}
          onClick={() => filtrar(region === r.region ? null : r.region)}
        >
          {r.etiqueta}
        </button>
      ))}
    </div>
  )
}
