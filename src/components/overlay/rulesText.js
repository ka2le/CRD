import { t } from '../../i18n.js'
import { isMainAbilityRules, normalizeTabletopRules } from '../../game/tabletop'
import { getCardSummary } from '../card/cardMeta'
import { TABLETOP_THRESHOLDS, PERFECT_BALANCE_BONUS } from '../../game/tabletop'
import { getRulesTitle, getRulesCards, getHandBuildingFacts, getMainAbilityNotes, getShieldRuleText, getMainShieldText, MONSTER_RULES_TEXT } from './rulesPresentation'

// Plain text includes the meaning of the illustrated rules, rather than losing icons
// when copying the sheet's DOM text. Card descriptions use the same source as inspection.
export function getRulesText(rules = false, mode, poolMode, options = {}) {
  rules = normalizeTabletopRules(rules)
  const main = isMainAbilityRules(rules)
  const prototype = rules === 'abilities-prototype'
  const title = getRulesTitle(rules)
  const notes = getMainAbilityNotes(rules)
  const lines = [`Critters Robots Dragons — ${title}`, '']
  lines.push(...getHandBuildingFacts(rules, mode, { ...options, poolMode }).map(fact => fact.text))
  lines.push(t('Use specials before battle, or press Battle to finish preparation.'), '')
  if (rules) {
    lines.push(t('Each ordinary attack gives 1 power per matching stat; Ultimates (including Devour) give 2. Add all attacks.'),
      t('Bite adds {0} power, no stats needed.', main ? 2 : 1),
      main ? t('Your largest typed damage contribution determines your main faction. If tied, choose among the tied factions. With no typed damage, choose any faction, even at zero power. One of Each is neutral damage and does not count for Perfect Balance.') : t('Your largest faction contribution is your main faction. If tied, choose before battle. Neutral-only power counts as Robot.'),
      getShieldRuleText(rules))
    if (main || prototype) {
      if (prototype) lines.push(t('Adapt: the Critter stats on one stat card become a Critter attack, used automatically when it scores more. Other stats stay.'))
      lines.push(main ? notes.robot : t('Perfect Balance: with Robot as main faction, equal positive Robot stats and Robot attacks add +{0} after shields. Robot Ultimate counts as two attacks; Critter * Robot * Dragon counts as one if it deals damage.', PERFECT_BALANCE_BONUS),
        main ? notes.dragon : t('Overwhelming: 7+ Dragon power before shields adds one Dragon stat. Recalculate all attacks once.'),
        main ? t('Apply all effects and bonuses first, then subtract enemy shields from the total, floored at zero. Power + Perfect Balance − enemy shields = score. Higher score wins.') : t('Power − enemy shields + Perfect Balance = score. Higher score wins.'),
        main ? notes.critter : t('Equal scores tie.'))
    } else {
      const bonuses = Object.entries(TABLETOP_THRESHOLDS).map(([type, { at, bonus }]) =>
        t('{0} +{1} at {2} power', t(type), bonus, at))
      lines.push(t('After shields, your main faction earns one bonus: {0}.', bonuses.join(', ')),
        t('Power − enemy shields + bonus = score. Higher score wins; equal scores tie.'))
    }
    if (main) lines.push(t('Devour and Dragon Ultimate each give 2 power per Dragon stat. Devour does not grant a main faction choice.'))
    if (main) lines.push(getMainShieldText(rules))
  } else {
    lines.push(t('Attacks fire when the round is a multiple of their cooldown. Damage = attack damage * matching stats.'),
      t('Ordinary Critter attacks: 1 damage per stat every round. Robot: 2 every 2 rounds. Dragon: 3 every 3 rounds.'),
      t('Shields block damage on the round they fire. Both sides attack simultaneously.'),
      t('Taking 21 damage means defeat. If both reach 21 at once, more total damage dealt wins; equal totals tie. No defeat by round 50 means a tie.'))
  }
  if (rules === 'monsters') lines.push(t(MONSTER_RULES_TEXT))
  const cards = getRulesCards({ ...options, tabletop: rules, mode: poolMode })
  lines.push('', t('Cards — {0} in deck', cards.reduce((sum, card) => sum + card.copies, 0)))
  for (const card of cards) {
    const { timing, text } = getCardSummary(card)
    lines.push(t('{0}: {1}. {2} ({3} in deck)', t(card.name), timing, text, card.copies))
  }
  lines.push('', t('Hold or right-click any card to inspect it.'))
  return lines.join('\n')
}
