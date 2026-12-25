import { t } from '../../i18n.js'
import { useMemo } from 'react'
import './TabletopResolution.css'
import { GameIcon } from '../ui/GameIcon'
import { Crown } from '../overlay/AbilityCards'
import { buildTabletopResolutionPlan, finalLedgerSide } from '../../game/tabletopResolution'
import { chooseTabletopType, resolveTabletopBattle } from '../../game/tabletop'

const FACTIONS = ['critter', 'robot', 'dragon']

// One hand counted out: stats and damage per faction, then base, bonus and shields.
// `showTotal` off leaves the outcome to the score between the hands.
export function TabletopLedgerRow({ side, visualSide = side, name, plan, state, focus, current, stage, winner, crowned, bonusFirst, showNeutral, showTotal = true }) {
  const mainType = state.main ? plan.mainType : null
  const settled = stage === 'done'
  const outcome = settled ? (winner === 'tie' ? 'tie' : winner === side ? 'win' : 'loss') : null
  const total = state.base === null ? null : state.base + state.bonus - state.blocked
  // Chips are laid out from the start (hidden until earned) so nothing shifts mid-count.
  const hasBonus = plan.final.bonus > 0
  const hasShield = plan.shields.cards.length > 0
  const hasFormula = hasBonus || hasShield || !showTotal
  // One faction and nothing to add or take away: its own damage already says it.
  const plainBase = !showTotal && !hasBonus && !hasShield && Object.values(plan.final.damage).filter(Boolean).length < 2
  const bonusChip = hasBonus ? (
    <span className={['ttr-sum__chip', 'ttr-sum__bonus', plan.rules === 'threshold' ? 'ttr-sum__bonus--star' : '',
      state.bonusShown ? '' : 'is-hidden'].filter(Boolean).join(' ')}
      data-ttr={`${side}-bonus`} title={plan.rules === 'threshold' ? t('Faction bonus') : t('Perfect Balance')}>
      +{state.bonus}<GameIcon name={plan.rules === 'threshold' ? 'star' : 'damage'} />
    </span>
  ) : null
  const shieldChip = hasShield ? (
    <span className={['ttr-sum__chip', 'ttr-sum__shield', state.shieldShown ? '' : 'is-hidden'].filter(Boolean).join(' ')}
      data-ttr={`${side}-shield`} title={t('Enemy shields: −{0} per shield point', plan.shields.cost)}>
      −{state.blocked}<GameIcon name="shield" />
    </span>
  ) : null

  return (
    <div className={['ttr-row', `ttr-row--${visualSide}`, outcome ? `is-${outcome}` : '',
      current ? (current === side ? 'is-current' : 'is-waiting') : ''].filter(Boolean).join(' ')} aria-label={name}>
      <span className="ttr-row__name">{name}</span>
      <div className="ttr-row__cells">
        {(plan.rules === 'monsters' ? [...FACTIONS, 'monster'] : FACTIONS).map((type) => {
          const isMain = mainType === type
          const isCrowned = crowned && type === 'critter'
          return (
            <span key={type} data-ttr={`${side}-${type}`} className={['ttr-cell', `ttr-cell--${type}`,
              isMain ? 'is-main' : '', mainType && !isMain ? 'is-off' : '',
              focus?.side === side && focus.type === type ? 'is-active' : '',
              !state.stats[type] && !state.damage[type] ? 'is-zero' : '',
              !plan.final.stats[type] && !plan.final.damage[type] ? 'is-absent' : '',
              isCrowned ? 'is-crowned' : ''].filter(Boolean).join(' ')}>
              {isCrowned ? <Crown className="ttr-cell__crown" /> : null}
              <span className="ttr-cell__icon" data-ttr={`${side}-${type}-icon`}><GameIcon name={type} title={t(type)} /></span>
              <span className="ttr-cell__stat" data-ttr={`${side}-${type}-stat`}>{state.stats[type] ?? 0}</span>
              <span className="ttr-cell__dmg" data-ttr={`${side}-${type}-dmg`}>{state.damage[type] ?? 0}<GameIcon name="damage" /></span>
            </span>
          )
        })}
        {showNeutral ? (
          <span data-ttr={`${side}-neutral`} title={t('Neutral damage')} className={['ttr-cell', 'ttr-cell--neutral',
            focus?.side === side && focus.type === 'neutral' ? 'is-active' : '',
            !state.damage.neutral ? 'is-zero' : ''].filter(Boolean).join(' ')}>
            <span className="ttr-cell__dmg" data-ttr={`${side}-neutral-dmg`}>{state.damage.neutral}<GameIcon name="damage" /></span>
          </span>
        ) : null}
      </div>
      <div className="ttr-sum">
        {hasFormula ? <>
          <span className={['ttr-sum__base', plainBase ? 'is-plain' : ''].filter(Boolean).join(' ')} data-ttr={`${side}-base`} title={t('Total damage')}>{state.base ?? '–'}<GameIcon name="damage" /></span>
          {bonusFirst ? <>{bonusChip}{shieldChip}</> : <>{shieldChip}{bonusChip}</>}
          {showTotal ? <span className="ttr-sum__eq">=</span> : null}
        </> : null}
        {showTotal ? <strong className="ttr-sum__total" data-ttr={hasFormula ? `${side}-total` : `${side}-total ${side}-base`}>
          {total ?? '–'}<GameIcon name="damage" />
        </strong> : null}
      </div>
    </div>
  )
}

// The same completed row as the battle animation, kept current for a visible
// hand during drafting/preparation. Opposing hands only supply shield points.
export function LiveTabletopLedger({ hand, enemyHand, name = t('Monster') }) {
  const plan = useMemo(() => {
    const result = resolveTabletopBattle(hand, enemyHand, { playerType: chooseTabletopType(hand) })
    return buildTabletopResolutionPlan(result)?.player
  }, [hand, enemyHand])
  if (!plan) return null
  return <section className="ttr ttr--live" aria-label={t('{0} live totals', name)}>
    <div className="ttr__rows">
      <TabletopLedgerRow side="opponent" name={name} plan={plan} state={finalLedgerSide(plan)} stage="live"
        bonusFirst={plan.rules !== 'threshold'} showNeutral />
    </div>
  </section>
}
