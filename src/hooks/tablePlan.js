import { CARD_ASPECT, computeGridFit } from './useFitLayout'

export const PACK_MAX_CARD_HEIGHT = 520

// Room above and below your own hand for its rings, stars and a lifted card.
const HAND_MARGIN = { short: 5, normal: 12 }

function clamp(value, min, max) {
  return Math.min(Math.max(min, max), Math.max(min, value))
}

function stackHeight(fit) {
  return ((fit.cardWidth / CARD_ASPECT) * fit.rows) + (fit.gap * (fit.rows - 1))
}

// How tall the cards in the two small hands may be. The cards that matter are
// sized first; the height they leave goes to your own set, then to the opponent's.
//   draft – the pack matters, `count` is its size.
//   focus – your hand matters, `count` is its size; only the opponent has a row.
export function planHandRows({ layout, width, height, railHeight, count, opponentHidden = false }) {
  if (!width || !height) return { player: 0, opponent: 0 }
  const short = width > height && height <= 520
  const wide = width >= 900
  const gap = short ? 4 : wide ? 10 : 6
  const pad = short ? 4 : wide ? 12 : 6
  const zoneWidth = Math.min(width, Math.max(1500, height * 1.65)) - (pad * 2)

  if (layout === 'draft') {
    const free = height - railHeight - (gap * 4)
    const least = { player: height * 0.18, opponent: height * 0.145 }
    const pack = computeGridFit({ width: zoneWidth, height: free - least.player - least.opponent, count, maxCardHeight: PACK_MAX_CARD_HEIGHT })
    const packCard = pack.cardWidth / CARD_ASPECT
    const spare = free - stackHeight(pack)
    const player = clamp(spare * 0.58, least.player, packCard * 0.58)
    return { player: Math.floor(player), opponent: Math.floor(clamp(spare - player, least.opponent, packCard * 0.42)) }
  }

  const margin = short ? HAND_MARGIN.short : HAND_MARGIN.normal
  const free = height - railHeight - (gap * 3) - (margin * 2)
  const least = height * (opponentHidden ? 0.12 : short ? 0.165 : 0.145)
  const hand = computeGridFit({ width: zoneWidth, height: free - least, count })
  return { player: 0, opponent: Math.floor(clamp(free - stackHeight(hand), least, height * (opponentHidden ? 0.16 : 0.26))) }
}
