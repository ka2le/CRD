import { t } from '../../i18n.js'
import { useMemo } from 'react'
import './SetRow.css'
import { GameIcon } from '../ui/GameIcon'
import { Crown } from '../overlay/AbilityCards'
import { summarizeSet } from './setSummary'

// The sign each ability has on its card: a crown, stats = attacks, a power of 7 or more.
function AbilitySign({ type }) {
  if (type === 'critter') return <Crown className="set-ability__crown" />
  return <span className="set-ability__sign" aria-hidden="true">{type === 'robot' ? '=' : '7+'}</span>
}

function factionTitle({ type, stats, attacks, power }) {
  return `${t(type)}: ${stats} × ${attacks} = ${power}`
}

// A player's set as one line of numbers: stats × attacks per faction, the power
// they add up to, shield points, and the ability the set has earned.
export default function SetRow({ hand, chosenType = null }) {
  const set = useMemo(() => summarizeSet(hand, chosenType), [hand, chosenType])
  return (
    <div className="set-row">
      <div className="set-row__cells">
        {set.factions.map((faction) => (
          <span key={faction.type} title={factionTitle(faction)}
            className={['set-cell', `set-cell--${faction.type}`,
              !faction.stats && !faction.attacks ? 'is-empty' : !faction.power ? 'is-idle' : '',
              set.main === faction.type ? 'is-main' : '', set.tied.includes(faction.type) ? 'is-tied' : ''].filter(Boolean).join(' ')}>
            <GameIcon name={faction.type} title={t(faction.type)} />
            <span key={`stats-${faction.stats}`} className="set-cell__stats">{faction.stats}</span>
            {faction.attacks ? <span key={`attacks-${faction.attacks}`} className="set-cell__attacks">×{faction.attacks}<GameIcon name="damage" /></span> : null}
          </span>
        ))}
        {set.neutral ? <span className="set-cell set-cell--neutral" title={t('Neutral damage')}>
          <span key={set.neutral} className="set-cell__stats">+{set.neutral}</span><GameIcon name="damage" />
        </span> : null}
      </div>
      <div className="set-row__totals">
        <strong className="set-row__power" title={t('Power before enemy shields')}>
          <GameIcon name="damage" title={t('Power before enemy shields')} />
          <span key={set.power} className="set-row__value">{set.power}</span>
        </strong>
        {set.shields ? <span className="set-row__shields" title={t('Shield points')}>
          <GameIcon name="shield" title={t('Shield points')} />
          <span key={set.shields} className="set-row__value">{set.shields}</span>
        </span> : null}
        {set.ability ? <span key={set.ability.type} className={`set-ability set-ability--${set.ability.type}`} title={t(set.ability.name)}>
          <AbilitySign type={set.ability.type} />
          <span className="set-ability__name">{t(set.ability.name)}</span>
        </span> : null}
      </div>
    </div>
  )
}
