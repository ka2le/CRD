import { memo } from 'react'
import { getExpandedCoreDeck } from '../../game/cards'
import { getImageUrl } from './imageAssets'

export default memo(function ImagePreloader({ tabletop = true }) {
  const cards = getExpandedCoreDeck({ tabletop })
  // Card back first: it is on screen before any face is revealed.
  const backside = 'https://cdn.midjourney.com/210b3cd1-dec8-453e-8d1a-d967cea6e283/0_0.png'
  const imageUrls = Array.from(new Set([backside, ...cards.flatMap((card) => card.images ?? [])].map(getImageUrl).filter(Boolean)))

  return (
    <div aria-hidden="true" style={{ position: 'absolute', width: 0, height: 0, overflow: 'hidden', opacity: 0, pointerEvents: 'none' }}>
      {imageUrls.map((src) => (
        <img key={src} src={src} alt="" loading="eager" decoding="async" fetchPriority="high" />
      ))}
    </div>
  )
})
