import { t } from '../../i18n.js'
import { useCallback, useEffect, useRef, useState } from 'react'
import './CardInspect.css'
import CardVisual from '../card/CardVisual'
import { getAccentStyle, getCardSummary, getDamageDelta, formatDelta } from '../card/cardMeta'
import { InspectContext } from './inspectContext'
import { GameIcon } from '../ui/GameIcon'

function CardInspectOverlay({ entry, onClose }) {
  // A long press opens this overlay while the finger is still down, so the
  // release (click / contextmenu) lands on the overlay itself. Only close on a
  // gesture that started after the overlay appeared.
  const armedRef = useRef(false)

  useEffect(() => {
    function handleKey(event) {
      if (event.key === 'Escape') onClose()
    }
    window.addEventListener('keydown', handleKey)
    return () => window.removeEventListener('keydown', handleKey)
  }, [onClose])

  const { card, hand } = entry
  const summary = getCardSummary(card)
  const delta = getDamageDelta(card, hand)
  const cd = typeof card.cd === 'number' ? card.cd : 0

  return (
    <div
      className="card-inspect"
      onPointerDown={() => { armedRef.current = true }}
      onClick={() => { if (armedRef.current) onClose() }}
      onContextMenu={(event) => { event.preventDefault(); if (armedRef.current) onClose() }}
    >
      <div className="card-inspect__stage" style={getAccentStyle(card)}>
        <div className="card-inspect__card">
          <CardVisual card={card} />
          <span className="card-inspect__frame" />
        </div>
        <div className="card-inspect__info">
          <div className="card-inspect__timing">
            {cd > 0 ? (
              <span className="card-inspect__hourglasses">
                {Array.from({ length: cd }).map((_, index) => <GameIcon key={index} name="cd" />)}
              </span>
            ) : null}
            <span>{summary.timing}</span>
          </div>
          {summary.text ? <p className="card-inspect__text">{summary.text}</p> : null}
          {delta !== null && hand.length > 0 ? (
            <div className={['card-inspect__delta', delta < 0 ? 'card-inspect__delta--neg' : ''].filter(Boolean).join(' ')}>
              <span>{formatDelta(delta)}</span>
              <GameIcon name="damage" />
              <span className="card-inspect__delta-unit">{t(card.tabletop ? 'power for your hand' : '/ round for your hand')}</span>
            </div>
          ) : null}
        </div>
      </div>
    </div>
  )
}

export default function CardInspectProvider({ children }) {
  const [entry, setEntry] = useState(null)
  const inspect = useCallback((card, hand = []) => {
    if (!card) return
    setEntry({ card, hand })
  }, [])
  const close = useCallback(() => setEntry(null), [])

  return (
    <InspectContext.Provider value={inspect}>
      {children}
      {entry ? <CardInspectOverlay entry={entry} onClose={close} /> : null}
    </InspectContext.Provider>
  )
}
