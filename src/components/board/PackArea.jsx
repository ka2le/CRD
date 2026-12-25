import { useState } from 'react'
import './PackArea.css'
import CardButton from '../card/CardButton'
import { MotionAnchor, useCardMotion } from '../animation/CardMotionContext'
import { computeGridFit, getGridColumns, getGridPlaces, useElementSize } from '../../hooks/useFitLayout'
import { formatDelta, getDamageDelta } from '../card/cardMeta'
import { DEAL_STAGGER_MS } from '../../hooks/dealTiming'
import { PACK_MAX_CARD_HEIGHT } from '../../hooks/tablePlan'

// Cards keep their slot when neighbours are picked, like a real table.
function usePackSlots(packKey, row) {
  const [slots, setSlots] = useState({ key: null, uids: [] })
  const rowUids = row.map((card) => card.uid)
  const hasUnknown = rowUids.some((uid) => !slots.uids.includes(uid))

  if ((slots.key !== packKey || hasUnknown) && rowUids.length) {
    const next = { key: packKey, uids: rowUids }
    setSlots(next)
    return next.uids
  }

  return slots.uids
}

export default function PackArea({
  packKey,
  packSize = 5,
  row = [],
  onPick,
  canPick = false,
  eyedUid = null,
  eyedDelayMs = 0,
  playerHand = [],
  dealDelayMs = 0,
  turn = null,
}) {
  const [measureRef, size] = useElementSize()
  const { hiddenSlots } = useCardMotion()
  const slotUids = usePackSlots(packKey, row)
  const byUid = new Map(row.map((card) => [card.uid, card]))
  const slotCount = Math.max(packSize, slotUids.length)
  const fit = computeGridFit({ width: size.width, height: size.height, count: slotCount, maxCardHeight: PACK_MAX_CARD_HEIGHT })
  const { cardWidth } = fit
  const places = getGridPlaces(slotCount, fit.cols)

  return (
    <section
      ref={measureRef}
      className={['pack-area', turn ? `pack-area--turn-${turn}` : ''].filter(Boolean).join(' ')}
    >
      {cardWidth > 0 ? (
        <div className="pack-area__grid" style={{ '--card-w': `${cardWidth}px`, gridTemplateColumns: getGridColumns(fit), rowGap: `${fit.gap}px` }}>
          {Array.from({ length: slotCount }).map((_, index) => {
            const uid = slotUids[index]
            const card = uid ? byUid.get(uid) : null

            if (!card) {
              return <div key={`empty-${index}`} className="pack-area__slot pack-area__slot--empty" style={{ width: `${cardWidth}px`, ...places[index] }} />
            }

            const masked = (hiddenSlots[`draft-row::${card.uid}`] ?? 0) > 0
            const dealing = card.draftAnimation === 'dealing'
            const delta = getDamageDelta(card, playerHand)

            return (
              <MotionAnchor
                key={card.uid}
                section="draft-row"
                slot={card.uid}
                className="pack-area__slot"
                style={{ width: `${cardWidth}px`, ...places[index] }}
              >
                <CardButton
                  card={card}
                  onToggle={onPick}
                  disabled={!canPick}
                  masked={masked}
                  eyed={eyedUid === card.uid}
                  eyedDelayMs={eyedDelayMs}
                  dimmed={Boolean(eyedUid) && eyedUid !== card.uid}
                  enterFrom={dealing ? { section: 'draft-deck', delayMs: dealDelayMs + (index * DEAL_STAGGER_MS) } : null}
                  hint={delta === null ? null : formatDelta(delta)}
                  inspectContextHand={playerHand}
                />
              </MotionAnchor>
            )
          })}
        </div>
      ) : null}
    </section>
  )
}
