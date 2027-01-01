import { useSyncExternalStore } from 'react'

const QUERY = '(min-width: 768px)'

function subscribe(onChange) {
  const media = window.matchMedia(QUERY)
  media.addEventListener('change', onChange)
  return () => media.removeEventListener('change', onChange)
}

// True when there is room for the timeline and the details side by side.
export function useIsWide() {
  return useSyncExternalStore(subscribe, () => window.matchMedia(QUERY).matches)
}
