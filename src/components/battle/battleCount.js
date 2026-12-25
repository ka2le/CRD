import { useState, useSyncExternalStore } from 'react'
import { buildTabletopResolutionPlan, canAnimateTabletopResolution, emptyLedgerSide, finalLedgerSide } from '../../game/tabletopResolution'
import { createResolutionRunner } from './tabletopResolutionRunner'

const FAST_SPEED = 2.5

function ledgerFor(plan, done) {
  return {
    player: done ? finalLedgerSide(plan.player) : emptyLedgerSide(),
    opponent: done ? finalLedgerSide(plan.opponent) : emptyLedgerSide(),
    focus: null,
    current: null,
    stage: done ? 'done' : 'counting',
    tiebreak: done ? plan.tiebreak : null,
  }
}

// One battle's count. The players' rows, the score between the hands and the
// controls in the dock all read it, so only they redraw while it runs.
export function createBattleCount(result) {
  const plan = buildTabletopResolutionPlan(result)
  if (!plan) return null
  const listeners = new Set()
  let ledger = ledgerFor(plan, false)
  let speed = 1
  let settled = false
  let runner = null
  let finished = null

  function publish(next) {
    ledger = typeof next === 'function' ? next(ledger) : next
    listeners.forEach((listener) => listener())
  }

  function stop() {
    runner?.cancel()
    runner = null
  }

  // The final numbers at once: skipped, or never animated. A settled count never runs again.
  function settle() {
    if (settled) return
    settled = true
    stop()
    publish(ledgerFor(plan, true))
    finished?.()
  }

  // Counts from the cards on the table. Returns a cleanup that stops it.
  function run({ root, fx, onFinished }) {
    finished = onFinished
    if (settled) {
      finished?.()
      return () => { finished = null }
    }
    publish(ledgerFor(plan, false))
    const current = createResolutionRunner({ root, fx, getSpeed: () => speed, update: publish, settleMs: 0 })
    runner = current
    current.start(plan).then((completed) => {
      if (completed && runner === current) settle()
    })
    return () => {
      finished = null
      if (runner === current) stop()
    }
  }

  return {
    plan,
    run,
    settle,
    subscribe(listener) {
      listeners.add(listener)
      return () => listeners.delete(listener)
    },
    getLedger: () => ledger,
    getSpeed: () => speed,
    toggleSpeed() {
      speed = speed > 1 ? 1 : FAST_SPEED
      listeners.forEach((listener) => listener())
    },
  }
}

// The count of the battle on the table, or null when its result cannot be counted.
// A room sends the same battle again when somebody joins or reconnects, so a new
// battle key starts a new count, never a new result object.
export function useBattleCount(battleKey, result) {
  const key = result && canAnimateTabletopResolution(result) ? battleKey : null
  const [held, setHeld] = useState({ key: null, count: null })
  if (held.key === key) return held.count
  const count = key === null ? null : createBattleCount(result)
  setHeld({ key, count })
  return count
}

export function useBattleLedger(count) {
  return useSyncExternalStore(count.subscribe, count.getLedger, count.getLedger)
}

export function useBattleSpeed(count) {
  return useSyncExternalStore(count.subscribe, count.getSpeed, count.getSpeed)
}

// The score so far: hearts as they land, then the bonus and the enemy's shields.
export function runningTotal(side) {
  if (side.base === null) return Object.values(side.damage).reduce((sum, value) => sum + value, 0)
  return side.base + side.bonus - side.blocked
}
