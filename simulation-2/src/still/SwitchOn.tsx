// simulation-2/src/still/SwitchOn.tsx
//
// Ours. Tells a visitor, once and briefly, why the room is made of still pictures and
// how to get the one that can be walked through.

import { useState } from 'react'
import { words } from '../lib/words'

export default function SwitchOn({ reason }: { reason: string }) {
  const [open, setOpen] = useState(false)
  const [gone, setGone] = useState(false)
  if (gone) return null
  const w = words()
  return (
    <aside className="still-note" aria-label={w.stillAbout}>
      <p>
        {w.stillWhy}{' '}
        <button className="link-button" onClick={() => setOpen(!open)} aria-expanded={open}>{w.turn3dOn}</button>{' · '}
        <button className="link-button" onClick={() => setGone(true)}>{w.stayHere}</button>
      </p>
      {open && (
        <>
          <ol>
            {w.stillSteps.map((step) => <li key={step}>{step}</li>)}
          </ol>
          <p>{w.stillAlready}</p>
          <p><button className="link-button" onClick={() => location.reload()}>{w.try3dAgain}</button></p>
          {reason && <p className="still-reason">{w.browserSaid(reason)}</p>}
        </>
      )}
    </aside>
  )
}
