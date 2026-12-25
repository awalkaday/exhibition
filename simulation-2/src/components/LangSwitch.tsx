// simulation-2/src/components/LangSwitch.tsx
//
// Ours. EN · FR · NL: one click to the same page in another language. A plain link,
// so that it works without JavaScript and loads the page in its language whole.

import { Fragment, useEffect, useState } from 'react'
import { keepLang, keptLang, LANGS, pageLang, samePageIn, type Lang } from '../lib/i18n'
import { words } from '../lib/words'

export function LangSwitch({ className = '' }: { className?: string }) {
  const here = pageLang()
  const w = words()
  return (
    <nav className={`lang-switch ${className}`} aria-label={w.language}>
      {LANGS.map((l, i) => (
        <Fragment key={l}>
          {i > 0 && <span aria-hidden="true"> · </span>}
          {l === here
            ? <strong aria-current="page" lang={l} title={w.langName[l]}>{l.toUpperCase()}</strong>
            : <a href={samePageIn(l)} hrefLang={l} lang={l} title={w.langName[l]} onClick={() => keepLang(l)}>{l.toUpperCase()}</a>}
        </Fragment>
      ))}
    </nav>
  )
}

/**
 * On an English page, once, for a browser set to French or Dutch that has not chosen
 * yet: a line in its own language. Never a redirect, so shared links stay what they are.
 */
export function LangHint({ className = '' }: { className?: string }) {
  const [offer, setOffer] = useState<Lang | null>(null)
  useEffect(() => {
    if (pageLang() !== 'en' || keptLang()) return
    const wanted = (navigator.languages ?? [navigator.language]).map((l) => l.slice(0, 2).toLowerCase())
      .find((l) => l === 'fr' || l === 'nl' || l === 'en') as Lang | undefined
    if (wanted && wanted !== 'en') setOffer(wanted)
  }, [])
  if (!offer) return null
  return (
    <p className={`lang-hint ${className}`} lang={offer}>
      <a href={samePageIn(offer)} hrefLang={offer} onClick={() => keepLang(offer)}>{words().readIn[offer]}</a>
    </p>
  )
}
