import { t } from '../../i18n.js'
import { isMainAbilityRules } from '../../game/tabletop'
import { GameIcon } from '../ui/GameIcon'
import './TabletopScore.css'
import { PROTOTYPE_ABILITY_RULES, MAIN_ABILITY_RULES } from '../../game/tabletop'

export function TabletopFormula({ score, label }) {
  const hasCalculation = score.blocked > 0 || score.bonus > 0
  const prototype = score.rules === 'abilities-prototype'
  const main = isMainAbilityRules(score.rules)
  const bonusTitle = prototype || (main && MAIN_ABILITY_RULES.perfectBalance)
    ? t('Perfect Balance: +{0} {1}', score.bonus, main ? t('before shields') : t('after shields'))
    : t('{0} faction bonus{1}{2} after shields', score.baseBonus, score.shortcuts > 0 ? t(' (Shortcut: {0} → {1})', score.naturalBonus, score.baseBonus) : '', score.bonusMultiplier > 1 ? ` * ${score.bonusMultiplier}` : '')
  const bonusText = score.bonus > 0 ? t(' plus {0} bonus', score.bonus) : ''
  const shieldText = score.blocked > 0 ? t(' minus {0} shields', score.blocked) : ''
  const description = t('{0}: {1} base{2} equals {3} damage', label, score.base, main ? bonusText + shieldText : shieldText + bonusText, score.score)
  return (
    <div className="tabletop-formula" aria-label={description}>
      <span className="tabletop-formula__label">{label}</span>
      {score.damageType ? <GameIcon name={score.damageType} title={t('{0} damage type', t(score.damageType))} style={{ color: `var(--${score.damageType})` }} /> : <span />}
      <span className="tabletop-formula__equation">
        {main && score.reconfigured ? <span className="tabletop-formula__ability" title={t('Reconfigure: {0} Robot {1}', score.reconfigured.count ?? 1, score.reconfigured.direction === 'stat-to-attack' ? t('stat pip(s) became attack units') : t('attack unit(s) became stats'))}><GameIcon name="robot" />⇄</span> : null}
        {main && score.winsTies ? <span className="tabletop-formula__ability" title={t('Critters win equal scores against other factions')}>=★</span> : null}
        {prototype && score.adaptedUid ? (
          <span className="tabletop-formula__ability" title={t('Adapt: a Critter stat card became a Critter attack')}>
            <GameIcon name="critter" style={{ color: 'var(--critter)' }} />⇒
          </span>
        ) : null}
        {(prototype || main) && score.overwhelming ? (
          <span className="tabletop-formula__ability" title={t('Overwhelming: {0} power {1}+ gained one Dragon stat', main ? t('Dragon main faction with total') : t('Dragon'), main ? MAIN_ABILITY_RULES.overwhelmingAt : PROTOTYPE_ABILITY_RULES.overwhelmingAt)}>
            <GameIcon name="dragon" style={{ color: 'var(--dragon)' }} />+1
          </span>
        ) : null}
        {hasCalculation ? <span title={t('Base power')}>{score.base}</span> : null}
        {main && score.bonus > 0 ? <>
          <span>+</span><span title={bonusTitle}>{score.bonus}<GameIcon name="damage" className="tabletop-formula__damage" /></span>
        </> : null}
        {score.blocked > 0 ? <>
          <span>−</span>
          <span title={t('{0} enemy shields; {1} penalty, capped at {2}', score.enemyShields, score.shieldPenalty, main ? t('power plus bonuses') : t('base power'))}>{score.blocked}<GameIcon name="shield" className="tabletop-formula__shield" /></span>
        </> : null}
        {!main && score.bonus > 0 ? <>
          <span>+</span><span title={bonusTitle}>{score.bonus}<GameIcon name="damage" className="tabletop-formula__damage" /></span>
        </> : null}
        {hasCalculation ? <span>=</span> : null}
        <strong>{score.score}<GameIcon name="damage" className="tabletop-formula__damage" /></strong>
      </span>
    </div>
  )
}

export default function TabletopScore({ result, resultLabel, onShowResult }) {
  if (!result) return null
  return (
    <section className="tabletop-score" aria-label={t('Tabletop battle scores')}>
      <div className="tabletop-score__formulas">
        <TabletopFormula score={result.opponent} label={t('Opponent')} />
        <TabletopFormula score={result.player} label={t('You')} />
      </div>
      <button type="button" className="ui-button" onClick={onShowResult}>{resultLabel}</button>
    </section>
  )
}
