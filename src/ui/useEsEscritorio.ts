import { useSyncExternalStore } from 'react'

const consulta = typeof window !== 'undefined' ? window.matchMedia('(min-width: 1024px)') : null

export function useEsEscritorio(): boolean {
  return useSyncExternalStore(
    (avisar) => {
      consulta?.addEventListener('change', avisar)
      return () => consulta?.removeEventListener('change', avisar)
    },
    () => consulta?.matches ?? false,
  )
}
