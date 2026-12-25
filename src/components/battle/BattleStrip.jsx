import { t } from '../../i18n.js'
import { useEffect, useLayoutEffect, useRef, useState } from 'react'
import { createPortal } from 'react-dom'
import './BattleStrip.css'
import { GameIcon, SvgIcon } from '../ui/GameIcon'
import { TabletopLedgerRow } from './TabletopResolution'
import { runningTotal, useBattleLedger, useBattleSpeed } from './battleCount'

function StripScore({ side, name, ledger, winner }) {
  const total = runningTotal(ledger[side])
  const outcome = ledger.stage !== 'done' ? '' : winner === 'tie' ? 'is-tie' : winner === side ? 'is-win' : 'is-loss'
  return (
    <div className={['battle-strip__side', `battle-strip__side--${side}`, outcome,
      ledger.current && ledger.current !== side ? 'is-waiting' : ''].filter(Boolean).join(' ')}>
      <span className="battle-strip__name">{name}</span>
      <strong className="battle-strip__total" data-ttr={`${side}-total`}>
        <span key={total} className="battle-strip__number">{total}</span><GameIcon name="damage" />
      </strong>
    </div>
  )
}

// The score between the two hands: both totals climb while the cards are counted,
// and the outcome lands between them. Nothing covers the cards.
export default function BattleStrip({ count, animate = true, playerName, opponentName, title, titleIsName = false, note = null, onFinished }) {
  const rootRef = useRef(null)
  const fxRef = useRef(null)
  const onFinishedRef = useRef(onFinished)
  const ledger = useBattleLedger(count)
  const { winner } = count.plan
  const done = ledger.stage === 'done'

  useEffect(() => { onFinishedRef.current = onFinished })

  // Without the animation the final score is there from the first picture.
  useLayoutEffect(() => { if (!animate) count.settle() }, [animate, count])

  useEffect(() => count.run({
    root: rootRef.current.closest('.table'),
    fx: fxRef.current,
    onFinished: () => onFinishedRef.current?.(),
  }), [count])

  return (
    <section ref={rootRef} className={['battle-strip', `battle-strip--${ledger.stage}`, done ? `battle-strip--${winner}` : ''].filter(Boolean).join(' ')}
      aria-label={t('Battle resolution')}>
      <StripScore side="player" name={playerName} ledger={ledger} winner={winner} />
      <div className="battle-strip__outcome" role="status">
        {done ? <>
          <strong className={['battle-strip__title', titleIsName ? 'battle-strip__title--name' : ''].filter(Boolean).join(' ')}>{title}</strong>
          {note ? <span className="battle-strip__note">{note}</span> : null}
        </> : <SvgIcon name="swords" className="battle-strip__swords" />}
      </div>
      <StripScore side="opponent" name={opponentName} ledger={ledger} winner={winner} />
      {typeof document !== 'undefined' ? createPortal(<div ref={fxRef} className="ttr__fx" aria-hidden="true" />, document.body) : null}
    </section>
  )
}

// One player's cards being counted, in that player's own row.
export function SetCount({ side, name, count }) {
  const ledger = useBattleLedger(count)
  const { plan } = count
  return (
    <div className={['set-row set-row--count ttr', `ttr--${ledger.stage}`].join(' ')}>
      <TabletopLedgerRow side={side} name={name} plan={plan[side]} state={ledger[side]}
        focus={ledger.focus} current={ledger.current} stage={ledger.stage} winner={plan.winner}
        crowned={ledger.tiebreak === side} bonusFirst={plan.bonusFirst}
        showNeutral={plan[side].final.damage.neutral > 0} showTotal={false} />
    </div>
  )
}

// The next step after a result takes the place of Skip and Battle. It wakes up a moment
// later, so a tap meant for them never starts a new game.
const CONTINUE_GUARD_MS = 650

export function ContinueButton({ icon, label, onClick }) {
  const [awake, setAwake] = useState(false)
  useEffect(() => {
    const id = window.setTimeout(() => setAwake(true), CONTINUE_GUARD_MS)
    return () => window.clearTimeout(id)
  }, [])
  return (
    <button type="button" className="ui-button ui-button--primary table__action table__continue" disabled={!awake} onClick={onClick}>
      <SvgIcon name={icon} /><span>{label}</span>
    </button>
  )
}

// While it counts, the confirm place holds the way past it.
export function CountControls({ count }) {
  const fast = useBattleSpeed(count) > 1
  return <>
    <button type="button" className={['ui-button ui-button--icon table__action', fast ? 'is-on' : ''].filter(Boolean).join(' ')}
      onClick={count.toggleSpeed} aria-label={fast ? t('Normal speed') : t('Fast forward')} aria-pressed={fast}>
      <GameIcon name="fast" />
    </button>
    <button type="button" className="ui-button table__action table__skip" onClick={count.settle} aria-label={t('Skip to result')}>
      <SvgIcon name="skip" /><span>{t('Skip')}</span>
    </button>
  </>
}
