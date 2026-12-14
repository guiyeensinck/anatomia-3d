import { useEffect } from 'react'
import { IconoCerrar } from './iconos'

const enlace = 'text-amber-300 underline underline-offset-2'

export function Creditos({ onCerrar }: { onCerrar: () => void }) {
  useEffect(() => {
    const tecla = (e: KeyboardEvent) => e.key === 'Escape' && onCerrar()
    window.addEventListener('keydown', tecla)
    return () => window.removeEventListener('keydown', tecla)
  }, [onCerrar])

  return (
    <div className="fixed inset-0 z-50 grid place-items-end bg-black/60 p-3 sm:place-items-center" onClick={onCerrar}>
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby="creditos-titulo"
        className="max-h-[85vh] w-full max-w-lg overflow-y-auto rounded-2xl border border-white/10 bg-[#161d24] p-5 text-[15px] leading-relaxed text-white/80"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="mb-3 flex items-center justify-between">
          <h2 id="creditos-titulo" className="text-lg font-semibold text-white">
            Créditos y licencia
          </h2>
          <button
            type="button"
            aria-label="Cerrar"
            autoFocus
            onClick={onCerrar}
            className="-mr-2 grid size-11 place-items-center rounded-full text-white/60 hover:bg-white/10 hover:text-white"
          >
            <IconoCerrar />
          </button>
        </div>

        <p>El modelo 3D de esta app es una obra derivada de dos proyectos abiertos:</p>
        <ul className="mt-3 flex flex-col gap-3">
          <li>
            <strong className="text-white">Z-Anatomy</strong>, el atlas libre de anatomía en 3D, de Gauthier Kervyn y
            colaboradores. Licencia{' '}
            <a className={enlace} href="https://creativecommons.org/licenses/by-sa/4.0/deed.es" target="_blank" rel="noreferrer">
              CC BY-SA 4.0
            </a>
            .{' '}
            <a className={enlace} href="https://github.com/Z-Anatomy/Models-of-human-anatomy" target="_blank" rel="noreferrer">
              Ver el proyecto
            </a>
            .
          </li>
          <li>
            <strong className="text-white">BodyParts3D</strong>, © The Database Center for Life Science, licensed under{' '}
            <a className={enlace} href="https://creativecommons.org/licenses/by/4.0/deed.es" target="_blank" rel="noreferrer">
              CC Attribution 4.0 International
            </a>
            .{' '}
            <a className={enlace} href="https://dbarchive.biosciencedbc.jp/en/bodyparts3d/" target="_blank" rel="noreferrer">
              Ver el proyecto
            </a>
            .
          </li>
        </ul>
        <p className="mt-3">
          Los nombres en español y en latín vienen de la tabla de terminología de Z-Anatomy (traducción al español de
          Carlos Torres Villar).
        </p>
        <p className="mt-3">
          Cambios hechos al original: se extrajo solo el sistema musculoesquelético, se redujo la cantidad de polígonos,
          se reemplazaron los materiales y se convirtió a formato GLB.
        </p>
        <p className="mt-3">
          El modelo modificado se comparte bajo la misma licencia CC BY-SA 4.0, junto con el código de la app, en{' '}
          <a className={enlace} href="https://github.com/guiyeensinck/anatomia-3d" target="_blank" rel="noreferrer">
            el repositorio del proyecto
          </a>
          .
        </p>
        <p className="mt-4 rounded-xl bg-white/6 p-3 text-sm text-white/70">
          Esta app es educativa. No reemplaza la consulta con un médico o kinesiólogo.
        </p>
      </div>
    </div>
  )
}
