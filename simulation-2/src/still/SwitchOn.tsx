// simulation-2/src/still/SwitchOn.tsx
//
// Ours. Tells a visitor, once and briefly, why the room is made of still pictures and
// how to get the one that can be walked through.

import { useState } from 'react'

export default function SwitchOn({ reason }: { reason: string }) {
  const [open, setOpen] = useState(false)
  const [gone, setGone] = useState(false)
  if (gone) return null
  return (
    <aside className="still-note" aria-label="About this version of the room">
      <p>
        3D graphics are not working in this browser, so this is the room in still pictures.{' '}
        <button className="link-button" onClick={() => setOpen(!open)} aria-expanded={open}>Turn 3D on</button>{' · '}
        <button className="link-button" onClick={() => setGone(true)}>Stay here</button>
      </p>
      {open && (
        <>
          <ol>
            <li>In Chrome, Brave or Edge, open Settings, then System.</li>
            <li>Switch on “Use graphics acceleration when available”.</li>
            <li>Relaunch the browser and come back.</li>
          </ol>
          <p>If it is on already, restart the computer or try another browser: the graphics driver may have stopped.</p>
          <p><button className="link-button" onClick={() => location.reload()}>Try 3D again</button></p>
          {reason && <p className="still-reason">The browser said: {reason}</p>}
        </>
      )}
    </aside>
  )
}
