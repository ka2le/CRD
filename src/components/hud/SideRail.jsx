import { t } from '../../i18n.js'
import './SideRail.css'
import { GameIcon } from '../ui/GameIcon'
import { CLASS_KEYS } from '../ui/iconSources'
import { MotionAnchor } from '../animation/CardMotionContext'
import { formatAverage } from '../card/cardMeta'

export function StatChips({ stats = {}, compact = false }) {
  return (
    <div className={['stat-chips', compact ? 'stat-chips--compact' : ''].filter(Boolean).join(' ')}>
      {CLASS_KEYS.filter(key => key !== 'monster' || stats.monster !== undefined).map((key) => {
        const value = stats?.[key] ?? 0
        return (
          <span key={key} className={['stat-chip', `stat-chip--${key}`, value === 0 ? 'stat-chip--zero' : ''].filter(Boolean).join(' ')}>
            <GameIcon name={key} title={t(key)} />
            <span key={value} className="stat-chip__value">{value}</span>
          </span>
        )
      })}
    </div>
  )
}

export function AverageChip({ value, tabletop = false }) {
  return (
    <span className="avg-chip" title={tabletop ? t('Base power before shields and bonus') : t('Average damage per round')}>
      <GameIcon name="damage" />
      <span key={formatAverage(value)} className="avg-chip__value">{formatAverage(value)}</span>
    </span>
  )
}

export function Pips({ total, current, done = 0, side = 'neutral' }) {
  return (
    <span className={`pips pips--${side}`} aria-label={t('{0} of {1}', Math.min(current, total), total)}>
      {Array.from({ length: total }).map((_, index) => (
        <span
          key={index}
          className={[
            'pip',
            index < done ? 'pip--done' : '',
            index === current - 1 ? 'pip--current' : '',
          ].filter(Boolean).join(' ')}
        />
      ))}
    </span>
  )
}

export function ThinkingDots({ progress = null }) {
  const stage = progress === null ? null : Math.min(2, Math.floor(Math.max(0, progress) * 3))
  return (
    <span className={`thinking-dots${stage === null ? '' : ' thinking-dots--progress'}`} aria-label={stage === 2 ? t('Finishing') : t('Thinking')}>
      {[0, 1, 2].map((index) => <span key={index} className={stage === null ? undefined : index < stage ? 'is-done' : index === stage ? 'is-current' : undefined} />)}
    </span>
  )
}

function HealthBar({ health, max, lost = 0, tick, side }) {
  const lostStart = health
  const lostEnd = Math.min(max, health + lost)
  const low = health <= Math.ceil(max / 3)

  return (
    <div className={['health', `health--${side}`, low ? 'health--low' : '', health <= 0 ? 'health--dead' : ''].filter(Boolean).join(' ')}>
      <MotionAnchor section={`${side}-hp`} className="health__track">
        {Array.from({ length: max }).map((_, index) => {
          const isFilled = index < health
          const isLost = !isFilled && index >= lostStart && index < lostEnd
          return (
            <span
              key={isLost ? `${index}-${tick}` : index}
              className={['health__seg', isFilled ? 'health__seg--on' : '', isLost ? 'health__seg--lost' : ''].filter(Boolean).join(' ')}
            />
          )
        })}
      </MotionAnchor>
      <span key={health} className="health__value">{health}</span>
    </div>
  )
}

// A player's row along the table's edge. Left: who they are and what their set is
// worth. Middle: whose turn it is. Right: that side's piles and buttons.
// turnSpace keeps the turn's place in both rows, so no number moves when it changes hands.
export default function SideRail({
  side = 'player',
  identity = null,
  set = null,
  center = null,
  health = null,
  maxHealth = 21,
  lost = 0,
  hitTick = null,
  shield = 0,
  blocked = 0,
  turn = false,
  turnLabel = null,
  turnSpace = null,
  winner = null,
  rootRef = null,
  children,
}) {
  const inBattle = health !== null

  return (
    <div
      ref={rootRef}
      className={[
        'side-rail',
        `side-rail--${side}`,
        turn ? 'side-rail--turn' : '',
        inBattle ? 'side-rail--battle' : '',
        winner === side ? 'side-rail--winner' : '',
      ].filter(Boolean).join(' ')}
    >
      <span className="side-rail__marker" aria-hidden="true" />
      <div className="side-rail__who">
        {identity ? <div className="side-rail__identity">{identity}</div> : null}
        {set}
      </div>
      {inBattle ? (
        <div className="side-rail__vitals">
          <HealthBar health={health} max={maxHealth} lost={lost} tick={hitTick} side={side} />
          {shield > 0 ? (
            <span key={`shield-${hitTick}`} className="side-rail__shield">
              <GameIcon name="shield" />
              <span>{shield}</span>
            </span>
          ) : null}
          {lost > 0 ? (
            <span key={`hit-${hitTick}`} className="side-rail__hit">-{lost}</span>
          ) : null}
          {blocked > 0 ? (
            <span key={`block-${hitTick}`} className="side-rail__block">
              <GameIcon name="shield" />
              {blocked}
            </span>
          ) : null}
        </div>
      ) : null}
      {turnSpace ? <span className="side-rail__turn side-rail__turn--space" data-label={turnSpace} aria-hidden="true" /> : null}
      {turnLabel ? <div className="side-rail__turn" role="status" aria-live="polite" aria-atomic="true">
        {turn ? <span className="side-rail__turn-direction" aria-hidden="true">{side === 'player' ? '↓' : '↑'}</span> : null}
        <strong>{turnLabel}</strong>
      </div> : center}
      <div className="side-rail__right">{children}</div>
    </div>
  )
}
