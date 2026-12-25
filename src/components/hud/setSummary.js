import { getTabletopProfile, isMainAbilityRules, scoreTabletopHand } from '../../game/tabletop.js'
import { buildTabletopSidePlan } from '../../game/tabletopResolution.js'

// Abilities by main faction, with the names used on the ability cards.
const ABILITY_NAMES = { critter: 'Win Ties', robot: 'Perfect Balance', dragon: 'Overwhelming' }

function earnedAbility(score, main) {
  if (!main || !isMainAbilityRules(score.rules)) return null
  const earned = main === 'critter' ? score.winsTies && score.contributions.critter > 0
    : main === 'robot' ? score.bonus > 0
      : main === 'dragon' && score.overwhelming
  return earned ? { type: main, name: ABILITY_NAMES[main] } : null
}

// What one hand is worth right now, in the terms printed on the cards: stats times
// attacks for each faction, neutral power, shields and the ability it has earned.
// Two factions sharing the lead have no main faction until the player picks one.
export function summarizeSet(hand, chosenType = null) {
  const profile = getTabletopProfile(hand)
  const typed = Object.values(profile.contributions).some((power) => power > 0)
  const main = profile.types.includes(chosenType) ? chosenType
    : typed && profile.types.length === 1 ? profile.types[0] : null
  const score = main ? scoreTabletopHand(hand, 0, main) : profile
  const { pulses } = buildTabletopSidePlan(hand, score, [])
  return {
    factions: pulses.map(({ type, cards }) => ({
      type,
      stats: score.stats[type] ?? 0,
      attacks: cards.reduce((sum, card) => sum + card.units, 0),
      power: score.contributions[type] ?? 0,
    })),
    main,
    tied: !main && typed ? profile.types : [],
    neutral: score.neutral,
    shields: score.shields,
    power: main ? score.score : profile.base,
    ability: earnedAbility(score, main),
  }
}
