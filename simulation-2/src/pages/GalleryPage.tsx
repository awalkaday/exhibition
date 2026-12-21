// simulation-2/src/pages/GalleryPage.tsx
//
// Adapted from KilledByAPixel/fxhashArchive's src/pages/GalleryPage.tsx (MIT
// licensed — see simulation-2/THIRD_PARTY_LICENSES/fxhashArchive-LICENSE). Kept:
// the WebGL probe and the lazy import, so three.js is never fetched on a device
// that can't run it. Changed: the probe asks for WebGL 2, the only one three.js
// still draws with, gives its context back, and keeps what the browser said; and
// where there is no WebGL, or it fails later, the room is shown in still pictures.

import { lazy, Suspense, useCallback, useState } from 'react'
import { Threshold } from '../components/Hectolitre'

// three.js lives behind this import and is only fetched once WebGL is known to exist.
const GalleryView = lazy(() => import('../gallery/GalleryView'))
const StillRoom = lazy(() => import('../still/StillRoom'))

/** Null when WebGL works; otherwise the browser's reason, which may be empty. */
export function whyNoWebGL(): string | null {
  try {
    const c = document.createElement('canvas')
    let reason = ''
    c.addEventListener('webglcontextcreationerror', (e) => { reason = (e as WebGLContextEvent).statusMessage })
    const gl = c.getContext('webgl2')
    gl?.getExtension('WEBGL_lose_context')?.loseContext()   // browsers allow only a few at a time
    return gl ? null : reason
  } catch (err) {
    return String(err)
  }
}

/**
 * The room. Full-bleed, outside any site chrome: the page is
 * the building, and a site header over a building reads as a bug.
 * `?still` shows the still pictures to anybody.
 */
export default function GalleryPage() {
  const [asked] = useState(() => new URLSearchParams(location.search).has('still'))
  const [reason, setReason] = useState(whyNoWebGL)
  const giveUp = useCallback((why: string) => setReason(why), [])
  return (
    <Suspense fallback={<div className="gallery"><Threshold /></div>}>
      {asked ? <StillRoom /> : reason !== null ? <StillRoom reason={reason} /> : <GalleryView onFail={giveUp} />}
    </Suspense>
  )
}
