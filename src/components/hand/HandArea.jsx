import { t } from '../../i18n.js'
import { useLayoutEffect, useRef, useState } from 'react'
import './HandArea.css'
import CardButton from '../card/CardButton'
import { MotionAnchor, useCardMotion } from '../animation/CardMotionContext'
import { CARD_ASPECT, computeGridFit, computeRowFit, getGridColumns, getGridPlaces, useElementSize } from '../../hooks/useFitLayout'
import { getCardCharge } from '../card/cardMeta'
import { SvgIcon } from '../ui/GameIcon'

const ENTER_STAGGER_MS = 85
const GLIDE_MS = 340
const EMPTY = []

// Cards that stay in the hand glide to their new place and size when others join
// or leave. Offsets ignore running transforms, so a resize never replays it.
function useGlide(rowRef, handKey) {
  const lastRef = useRef(null)
  useLayoutEffect(() => {
    const row = rowRef.current
    if (!row) return
    const places = new Map()
    for (const slot of row.children) {
      const uid = slot.querySelector('[data-card-uid]')?.dataset.cardUid
      if (uid) places.set(uid, { slot, x: slot.offsetLeft + slot.offsetWidth / 2, y: slot.offsetTop + slot.offsetHeight / 2, width: slot.offsetWidth })
    }
    const last = lastRef.current
    lastRef.current = { handKey, places }
    if (!last || last.handKey === handKey || window.matchMedia?.('(prefers-reduced-motion: reduce)').matches) return
    for (const [uid, to] of places) {
      const from = last.places.get(uid)
      if (!from || !to.width || !to.slot.animate) continue
      const dx = from.x - to.x
      const dy = from.y - to.y
      const scale = from.width / to.width
      if (Math.abs(dx) + Math.abs(dy) < 2 && Math.abs(scale - 1) < 0.01) continue
      to.slot.animate([{ transform: `translate(${dx}px, ${dy}px) scale(${scale})` }, { transform: 'none' }],
        { duration: GLIDE_MS, easing: 'cubic-bezier(.2,.8,.25,1)' })
    }
  })
}

export default function HandArea({
  hand = EMPTY,
  side = 'player',
  layout = 'row',
  slots = 5,
  maxCardHeight = Infinity,
  hidden = false,
  hiddenIds = EMPTY,
  secretIds = EMPTY,
  selectedIds = EMPTY,
  discardIds = EMPTY,
  onToggle,
  className = '',
  activeCardIds = EMPTY,
  activationKey = 0,
  readyIds = EMPTY,
  dimmedIds = EMPTY,
  defeated = false,
  animateOnMount = true,
  enterFromSection = null,
  enterBaseDelayMs = 0,
  cardsDisabled = false,
  motionSection = '',
  suppressedIds = EMPTY,
  targetableIds = EMPTY,
  battleValuesById = null,
  battleRound = null,
  inspectContextHand = null,
  hintFor = null,
  showEmptySlots = false,
  nextSlotLit = false,
}) {
  const [measureRef, size] = useElementSize()
  const rowRef = useRef(null)
  const { hiddenSlots } = useCardMotion()
  // Cards mounting with the hand are the opening deal; later mounts are newcomers.
  const [mountedAt] = useState(() => performance.now())

  const activeIds = new Set(activeCardIds)
  const suppressedSet = new Set(suppressedIds)
  const targetableSet = new Set(targetableIds)
  const readySet = new Set(readyIds)
  const dimmedSet = new Set(dimmedIds)
  const selectedSet = new Set(selectedIds)
  const discardSet = new Set(discardIds)
  const grid = layout === 'grid'
  const fit = grid
    ? computeGridFit({ width: size.width, height: size.height, count: Math.max(hand.length, slots), maxCardHeight })
    : computeRowFit({ width: size.width, count: hand.length, slots, maxCardHeight })
  const { cardWidth, gap, step = 0 } = fit
  const emptySlots = showEmptySlots ? Math.max(0, slots - hand.length) : 0
  const places = grid ? getGridPlaces(hand.length + emptySlots, fit.cols) : null

  const cardHeight = Math.round(cardWidth / CARD_ASPECT)
  const overlap = !grid && step < cardWidth + gap - 0.5
  const contextHand = inspectContextHand ?? hand

  const rowStyle = { '--card-w': `${cardWidth}px`, '--hand-gap': `${gap}px`,
    ...(grid ? { gridTemplateColumns: getGridColumns(fit) } : { height: `${cardHeight}px` }) }
  useGlide(rowRef, hand.map((card) => card.uid).join('|'))

  return (
    <section
      ref={measureRef}
      className={[
        'hand-area',
        `hand-area--${layout}`,
        `hand-area--${side}`,
        className,
      ].filter(Boolean).join(' ')}
      style={grid ? undefined : { minHeight: `${cardHeight}px` }}
    >
      {cardWidth > 0 ? (
        <div ref={rowRef} className={['hand-area__row', overlap ? 'hand-area__row--overlap' : ''].filter(Boolean).join(' ')} style={rowStyle}>
          {hand.map((card, index) => {
            const cardHidden = hidden || hiddenIds.includes(card.uid)
            const slotKey = motionSection ? `${motionSection}::${card.uid}` : ''
            const isSuppressed = suppressedSet.has(card.uid)
            const isMasked = isSuppressed || Boolean(slotKey && (hiddenSlots[slotKey] ?? 0) > 0)
            const enterFrom = enterFromSection
              ? {
                section: enterFromSection,
                delayMs: index * ENTER_STAGGER_MS,
                leadMs: enterBaseDelayMs,
                mountedAt,
                animateOnMount,
                flip: !cardHidden,
              }
              : null
            const slotStyle = {
              '--i': index,
              width: `${cardWidth}px`,
              marginLeft: !grid && index > 0 ? `${step - cardWidth}px` : undefined,
              zIndex: overlap ? index + 1 : undefined,
              ...places?.[index],
            }

            const button = <>
              {secretIds.includes(card.uid) ? <span className="hand-area__secret" title={t('Secret card · hidden from opponent')} aria-label={t('Secret card · hidden from opponent')}><SvgIcon name="eye-off" /></span> : null}
              {
              <CardButton
                card={card}
                hidden={cardHidden}
                selected={selectedSet.has(card.uid)}
                discardMarked={discardSet.has(card.uid)}
                active={activeIds.has(card.uid)}
                activationKey={activationKey}
                lungeDirection={side === 'player' ? -1 : 1}
                ready={readySet.has(card.uid)}
                dimmed={dimmedSet.has(card.uid)}
                defeated={defeated}
                masked={isMasked}
                onToggle={onToggle}
                disabled={cardsDisabled}
                targetable={targetableSet.has(card.uid)}
                battleValue={battleValuesById?.[card.uid] ?? 0}
                charge={battleRound === null ? null : getCardCharge(card, battleRound)}
                hint={hintFor ? hintFor(card) : null}
                enterFrom={enterFrom}
                inspectContextHand={contextHand}
              />
              }</>

            if (!motionSection) {
              return <div key={card.uid} className="hand-area__slot" style={slotStyle}>{button}</div>
            }

            return (
              <MotionAnchor
                key={card.uid}
                section={motionSection}
                slot={card.uid}
                className="hand-area__slot"
                style={slotStyle}
              >
                {button}
              </MotionAnchor>
            )
          })}
          {Array.from({ length: emptySlots }, (_, index) => (
            <div
              key={`empty-${index}`}
              className={['hand-area__slot hand-area__slot--empty', nextSlotLit && index === 0 ? 'hand-area__slot--next' : ''].filter(Boolean).join(' ')}
              style={{ width: `${cardWidth}px`, marginLeft: !grid && (hand.length + index) > 0 ? `${gap}px` : undefined, ...places?.[hand.length + index] }}
            />
          ))}
        </div>
      ) : null}
    </section>
  )
}
