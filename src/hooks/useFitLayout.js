import { useLayoutEffect, useState } from 'react'

export const CARD_ASPECT = 635 / 888

// Observe an element's content box. Returns [ref callback, size].
export function useElementSize() {
  const [element, setElement] = useState(null)
  const [size, setSize] = useState({ width: 0, height: 0 })

  useLayoutEffect(() => {
    if (!element) return undefined

    const measure = () => {
      const rect = element.getBoundingClientRect()
      setSize((current) => (
        Math.abs(current.width - rect.width) < 0.5 && Math.abs(current.height - rect.height) < 0.5
          ? current
          : { width: rect.width, height: rect.height }
      ))
    }

    measure()
    if (typeof ResizeObserver === 'undefined') {
      window.addEventListener('resize', measure)
      return () => window.removeEventListener('resize', measure)
    }

    const observer = new ResizeObserver(measure)
    observer.observe(element)
    return () => observer.disconnect()
  }, [element])

  return [setElement, size]
}

// Space between cards. It grows with them, so a large card's ring and star have
// room of their own and a small row stays tight.
const CARD_GAP = { min: 5, max: 16, ratio: 0.055 }

export function getCardGap(cardWidth) {
  return Math.min(CARD_GAP.max, Math.max(CARD_GAP.min, Math.round(cardWidth * CARD_GAP.ratio)))
}

// Largest card size that fits `count` cards into a width x height box. Each row
// count uses as few columns as it needs (7 cards: 4 + 3, never 6 + 1). Equal
// sizes prefer fewer rows: a wide row reads better than a tall stack.
export function computeGridFit({
  width,
  height,
  count,
  gap = 'card',
  aspect = CARD_ASPECT,
  maxCardHeight = Infinity,
}) {
  const safeCount = Math.max(1, count)
  let best = { cardWidth: 0, cols: 1, rows: safeCount, gap: gap === 'card' ? CARD_GAP.min : gap }

  if (width <= 0 || height <= 0) return best

  for (let target = safeCount; target >= 1; target -= 1) {
    const cols = Math.ceil(safeCount / target)
    const rows = Math.ceil(safeCount / cols)
    const widthWith = (space) => Math.floor(Math.min(
      (width - (space * (cols - 1))) / cols,
      ((height - (space * (rows - 1))) / rows) * aspect,
      maxCardHeight * aspect,
    ))
    const space = gap === 'card' ? getCardGap(widthWith(CARD_GAP.min)) : gap
    const cardWidth = widthWith(space)

    if (cardWidth >= best.cardWidth) best = { cardWidth, cols, rows, gap: space }
  }

  return best
}

// Cards per row, as even as possible. With an odd number of rows the odd one out
// sits in the middle: 5 cards in 3 rows is 2 + 1 + 2, 7 cards is 2 + 3 + 2.
export function balanceRows(count, cols) {
  const rows = Math.max(1, Math.ceil(count / Math.max(1, cols)))
  const lengths = Array.from({ length: rows }, () => Math.floor(count / rows))
  let extra = count % rows
  if (rows % 2 && extra % 2) {
    lengths[(rows - 1) / 2] += 1
    extra -= 1
  }
  for (let index = 0; extra > 0; index += 1) {
    lengths[index] += 1
    extra -= 1
    if (extra > 0) {
      lengths[rows - 1 - index] += 1
      extra -= 1
    }
  }
  return lengths
}

// Where each card sits on a CSS grid of half-card columns, so a shorter row can
// centre itself without wrapping its cards in another element.
export function getGridPlaces(count, cols) {
  return balanceRows(count, cols).flatMap((length, row) => (
    Array.from({ length }, (_, index) => ({
      gridRow: row + 1,
      gridColumn: `${cols - length + 1 + (index * 2)} / span 2`,
    }))
  ))
}

export function getGridColumns({ cols, cardWidth, gap }) {
  return `repeat(${cols * 2}, ${(cardWidth + gap) / 2}px)`
}

// Single row sized from width (stable for `slots` cards); extra cards overlap
// like a real hand. Card icons sit on the left edge, so overlap keeps them visible.
export function computeRowFit({
  width,
  count,
  slots = 5,
  gap = 'card',
  aspect = CARD_ASPECT,
  maxCardHeight = Infinity,
  minVisibleFraction = 0.42,
}) {
  const fixedGap = gap === 'card' ? CARD_GAP.min : gap
  if (width <= 0) return { cardWidth: 0, step: 0, gap: fixedGap }

  const baseSlots = Math.max(slots, 1)
  const widthWith = (space) => Math.floor(Math.min(
    (width - (space * (baseSlots - 1))) / baseSlots,
    maxCardHeight * aspect,
  ))
  const space = gap === 'card' ? getCardGap(widthWith(fixedGap)) : gap
  let cardWidth = widthWith(space)

  if (count <= 1) return { cardWidth, step: cardWidth + space, gap: space }

  let step = cardWidth + space
  const needed = (count - 1) * step + cardWidth

  if (needed > width) {
    step = (width - cardWidth) / (count - 1)
    if (step < cardWidth * minVisibleFraction) {
      cardWidth = Math.floor(width / (1 + (minVisibleFraction * (count - 1))))
      step = cardWidth * minVisibleFraction
    }
  }

  return { cardWidth, step, gap: space }
}
