import { t, useLanguage } from './i18n.js'
import { isDraftMode, isHiddenDraftDiscard, draftPickCount } from './game/draftMode.js'
import { useLayoutEffect, useState } from 'react'
import { CardMotionProvider, useCardMotion } from './components/animation/CardMotionContext'
import ImagePreloader from './components/card/ImagePreloader'
import './App.css'
import HandArea from './components/hand/HandArea'
import ScreenMenu from './components/menu/ScreenMenu'
import PackArea from './components/board/PackArea'
import TwentyCardsBoard from './components/board/TwentyCardsBoard'
import { twentyCardsScore } from './game/twentyCards'
import Pile from './components/board/Pile'
import ShuffleIntro from './components/board/ShuffleIntro'
import BattleArena from './components/battle/BattleArena'
import BattleOverlay from './components/battle/BattleOverlay'
import TabletopScore from './components/battle/TabletopScore'
import BattleStrip, { ContinueButton, CountControls, SetCount } from './components/battle/BattleStrip'
import { useBattleCount } from './components/battle/battleCount'
import useBattleAnimationSetting from './hooks/useBattleAnimationSetting'
import InfoOverlay from './components/overlay/InfoOverlay'
import LocalHandoff from './components/overlay/LocalHandoff'
import CardInspectProvider from './components/overlay/CardInspect'
import PileSheet from './components/overlay/PileSheet'
import HelpSheet from './components/overlay/HelpSheet'
import ScoreSheet from './components/overlay/ScoreSheet'
import CollectionSheet from './components/overlay/CollectionSheet'
import FactionPicker from './components/overlay/FactionPicker'
import TestDeckSheet from './components/overlay/TestDeckSheet'
import SideRail, { AverageChip, Pips, StatChips } from './components/hud/SideRail'
import SetRow from './components/hud/SetRow'
import { GameIcon, SvgIcon } from './components/ui/GameIcon'
import useBattlePlayback from './hooks/useBattlePlayback'
import useGameSession from './hooks/useGameSession'
import useRoom from './hooks/useRoom'
import RoomSheet from './components/overlay/RoomSheet'
import RoomEntry from './components/overlay/RoomEntry'
import PlayerIdentity from './components/hud/PlayerIdentity'
import RoomButtons from './components/hud/RoomButtons'
import { EmoteBubble, EmotePicker } from './components/hud/Emotes'
import { useElementSize } from './hooks/useFitLayout'
import { planHandRows } from './hooks/tablePlan'
import { SHUFFLE_LEAD_MS, getPackDealMs } from './hooks/dealTiming'
import { getHandStats } from './game/engine'
import { getHandAverageDamage } from './game/cardEvaluator'
import { getCardTabletopTypes } from './game/tabletop'
import { getOpponentAiName } from './game/opponentAi'
import { getLocalDisplaySeat, localPlayerName } from './game/localMultiplayer'
import BossBattle from './components/boss/BossBattle'
import { BOSS_MODE_STORAGE } from './game/bossBattle'

const BATTLE_HEALTH = 21
const RESULT_LABELS = { player: 'Victory', opponent: 'Defeat', tie: 'Draw' }
const DECK_SECTIONS = ['draft-deck', 'draw-deck']
const DISCARD_SECTIONS = ['draft-discard', 'player-discard']

function mapBattleValues(bursts = []) {
  return bursts.reduce((acc, burst) => {
    if (!burst?.uid || !burst?.damage) return acc
    acc[burst.uid] = burst.damage
    return acc
  }, {})
}

function clamp(value, min, max) {
  return Math.min(max, Math.max(min, value))
}

function AppContent({ onBossBattle }) {
  const { animateCardMove, getAnchorRect, maskSlot, unmaskSlot } = useCardMotion()
  const room = useRoom()
  const session = useGameSession({ animateCardMove, getAnchorRect, maskSlot, unmaskSlot, room })
  const [roomOpen, setRoomOpen] = useState(false)
  // A failed automatic copy (no clipboard permission) opens the room sheet so the link can be copied by hand.
  const [copyFailureSeen, setCopyFailureSeen] = useState(0)
  const roomSheetOpen = roomOpen || room.copyFailedAt > copyFailureSeen
  function closeRoomSheet() {
    setRoomOpen(false)
    setCopyFailureSeen(room.copyFailedAt)
  }
  const roomRequest = room.presence?.pending?.[0]
  const roomStatus = t(room.error)
    || (roomRequest ? t('{0} wants to {1} · tap to answer', roomRequest.name, roomRequest.desired === 'viewer' ? t('watch') : t('play'))
      : room.record?.role === 'pending' ? t('Waiting for the host to let you in') : t(room.notice))
  const {
    settings,
    gameMode,
    game,
    selectedIds,
    battleStarted,
    battleKey,
    dealId,
    battleDeck,
    discardPhase,
    opponentDiscarding,
    opponentPreparing,
    canStartBattle,
    deckCount,
    pendingDraftPickUid,
    canPickDraftCard,
    suppressedHandCardIds,
    resetGame,
    handleGameModeChange,
    updateSettings,
    toggleSelected,
    submitDiscard,
    handleDraftPick,
    startBattle,
    isWaitingForPlayerChoice,
    activatePlayerPreBattleCard,
    resolvePlayerRecyclePick,
    cancelPlayerRecyclePick,
    closePreBattleInfoOverlay,
    armedPlayerCopyUid,
    recycleSelectionCards,
    isRecyclePicking,
    recycleOverlay,
    resolvedPlayerHand,
    resolvedOpponentHand,
    activatablePreBattleIds,
    copyCandidateIds,
    isPreBattleReady,
    discardCards,
    tabletopChoice,
    choosingTabletopType,
    choosePlayerTabletopType,
    cancelTabletopTypeChoice,
    tabletopTypeCardUid,
    tabletopSelectedCardUid,
    testEditable,
    testDeckZones,
    swapTestDeckCards,
    moveTestDeckCardToTop,
  } = session
  const [battleAnimation, setBattleAnimation] = useBattleAnimationSetting()

  const {
    battlePlayback,
    battleResult,
    showBattleResult,
    damageFlash,
    speed,
    setSpeed,
    skipToEnd,
    roundIntervalMs,
  } = useBattlePlayback({
    battleStarted,
    battleInstance: battleKey,
    playerHand: resolvedPlayerHand,
    opponentHand: resolvedOpponentHand,
    deck: battleDeck,
    tabletop: settings.tabletop,
    playerType: tabletopChoice.selectedType,
    opponentType: session.opponentTabletopType,
    animate: battleAnimation,
  })
  // Tabletop scores count up on the table first; the result waits for that.
  const [tabletopCountedKey, setTabletopCountedKey] = useState(null)
  const battleCount = useBattleCount(battleKey, settings.tabletop ? battleResult : null)
  const tabletopCounting = Boolean(battleCount && battleAnimation && tabletopCountedKey !== battleKey)

  const [tableRef, tableSize] = useElementSize()
  const [topRailRef, topRailSize] = useElementSize()
  const [bottomRailRef, bottomRailSize] = useElementSize()
  const [dismissedResultKey, setDismissedResultKey] = useState(null)
  const [helpOpen, setHelpOpen] = useState(false)
  const [scoreOpen, setScoreOpen] = useState(false)
  const [pileOpen, setPileOpen] = useState(false)
  const [setAsideOpen, setSetAsideOpen] = useState(false)
  // Deck browser: 'collection' (every card in the game) or 'test' (testing: the live deck/zones).
  const [deckView, setDeckView] = useState(null)

  const testDeckAvailable = Boolean(settings.testing && !battleStarted && !session.localMultiplayer && game.mode !== '6draft' && game.mode !== '20cards' && !game.secretCard)
  const lineupPhase = game.mode === '20cards' && game.phase === 'lineup'
  const hiddenDraftDiscard = isHiddenDraftDiscard(game)
  const sixDraftPrivate = game.mode === '6draft' && (hiddenDraftDiscard || game.phase === 'battle-ready') && !battleStarted
  const setAsideCards = battleStarted && game.mode === '6draft' ? [...game.playerHiddenDiscard, ...game.opponentHiddenDiscard] : []

  const layout = battleStarted
    ? 'battle'
    : lineupPhase ? 'lineup' : (isDraftMode(game.mode) && !hiddenDraftDiscard && game.phase !== 'battle-ready' ? 'draft' : 'focus')
  const handSlots = layout === 'draft' ? draftPickCount(game) : (game.handSize ?? 5)

  const playerHand = battleStarted ? (battlePlayback?.playerHand ?? resolvedPlayerHand) : resolvedPlayerHand
  const opponentHand = battleStarted ? (battlePlayback?.opponentHand ?? resolvedOpponentHand) : resolvedOpponentHand
  const opponentVisibleHand = !battleStarted && game.secretCard ? opponentHand.filter(card => !card.secret) : opponentHand

  const privateLocalTurn = session.localMultiplayer && !battleStarted && !session.localPlay.showAll
    && (sixDraftPrivate || game.mode === 'five-hand-discard' || game.mode === '20cards' || game.secretOpening || game.phase === 'battle-ready')
  const localHandoff = Boolean(session.localPlay?.handoff)
  const opponentHidden = localHandoff || privateLocalTurn || (sixDraftPrivate && !(session.localMultiplayer && session.localPlay.showAll))
    || (!battleStarted && (game.mode === '20cards' || (game.mode === 'five-hand-discard' && !settings.showOpponentCards)))
  const opponentThinking = (isDraftMode(game.mode) && game.phase === 'draft-opponent-thinking') || opponentDiscarding
    || opponentPreparing
  const playerTurn = !session.onlineBlocked && (layout === 'draft' ? canPickDraftCard : layout === 'focus')
  const battleFinished = battleStarted && showBattleResult && !tabletopCounting
  const resultDismissed = dismissedResultKey === battleKey
  const winner = battleFinished ? battleResult?.winner : null
  const matchScore = game.mode === '20cards' ? twentyCardsScore([...game.roundResults,
    ...(battleFinished && battleResult && !game.optionalRound ? [battleResult.winner] : [])]) : null
  const nextRoundAvailable = matchScore && battleFinished && !matchScore.complete
  const thirdRoundAvailable = matchScore?.complete && battleFinished && game.roundIndex === 1
  function handleMatchContinue() {
    if (nextRoundAvailable) session.nextMatchRound()
    else handleNewGame()
  }
  const roster = room.presence ?? room.record?.roster
  const spectating = session.online && room.record?.role === 'viewer'
  const guestSeat = room.record?.role === 'guest'
  const ownMember = session.online ? (guestSeat ? roster?.guest : roster?.host) : null
  const rivalMember = session.online ? (guestSeat ? roster?.host : roster?.guest) : null
  const localSeat = session.localPlay?.seat
  const displayLocalSeat = session.localMultiplayer ? getLocalDisplaySeat(session.rawSession) : localSeat
  const rivalLocalSeat = displayLocalSeat === 'host' ? 'guest' : 'host'
  function localDisplayName(seat) {
    const name = localPlayerName(session.rawSession, seat)
    return session.rawSession.settings.localNames?.[seat] ? name : t(name)
  }
  const playerName = session.localMultiplayer ? localDisplayName(displayLocalSeat) : ownMember?.name ?? room.profile.name
  const opponentName = session.localMultiplayer ? localDisplayName(rivalLocalSeat)
    : rivalMember?.name ?? (session.online ? t('Player two') : getOpponentAiName(settings.opponentAi))
  const draftTurn = game.phase === 'draft-player-pick' && (canPickDraftCard || spectating)
    ? 'player' : game.phase === 'draft-opponent-thinking' ? 'opponent' : null
  const ownTurnText = spectating || session.localMultiplayer ? t("{0}'s turn", playerName) : t('Your turn')
  const rivalTurnText = t("{0}'s turn", opponentName)
  const draftTurnLabel = draftTurn === 'player' ? ownTurnText : draftTurn === 'opponent' ? rivalTurnText
    : game.phase === 'draft-player-pick' ? t('Waiting to connect') : t('Next pack')
  // A deciding round names the winner of the match; otherwise the result is this battle's.
  const outcome = matchScore?.complete && !game.optionalRound ? matchScore.winner : battleResult?.winner
  const outcomeByName = (spectating || session.localMultiplayer) && outcome && outcome !== 'tie'
  const outcomeTitle = outcomeByName ? t('{0} wins', outcome === 'player' ? playerName : opponentName) : t(RESULT_LABELS[outcome] ?? '')
  const outcomeNote = matchScore
    ? `${game.optionalRound ? t('Round 3 · Match won by {0}', matchScore.winner === 'player' ? playerName : opponentName) : matchScore.complete ? t('Match') : t('Round')} · ${matchScore.player} – ${matchScore.opponent}`
    : battleCount?.plan.tiebreak ? t('Critters win ties') : null
  const winnerName = winner === 'player' ? playerName : winner === 'opponent' ? opponentName : ''
  const resultLabel = winner === 'tie' ? t('Draw') : winnerName ? `${spectating || session.localMultiplayer ? '' : `${t(RESULT_LABELS[winner])} · `}${t('{0} wins', winnerName)}` : ''
  function winsFor(member) {
    if (!member) return null
    const score = room.record?.scores?.[member.id] ?? 0
    return score - (battleStarted && !battleFinished && session.rawSession.roomResult?.winnerId === member.id ? 1 : 0)
  }
  // Emotes: online players only. Viewers see the host at the bottom, like the host does.
  const seated = session.online && ['host', 'guest'].includes(room.record?.role)
  const bottomSeat = guestSeat ? 'guest' : 'host'
  const emote = session.online ? room.emote : null
  const emoteSide = emote ? (emote.seat === bottomSeat ? 'player' : 'opponent') : null
  const bottomIdentity = <>
    <PlayerIdentity name={playerName} wins={winsFor(ownMember)}
      connected={!session.online || (room.connection === 'connected' && Boolean(ownMember?.connected))}
      editable={!spectating} label={session.localMultiplayer ? t('Player name') : undefined}
      onRename={(name) => session.localMultiplayer ? session.renameLocalPlayer(displayLocalSeat, name) : room.client.rename(name)} />
    {seated ? <EmotePicker onSend={(id) => room.client.sendEmote(id)} disabled={room.connection !== 'connected'} /> : null}
  </>
  const topIdentity = <PlayerIdentity name={opponentName} wins={winsFor(rivalMember)}
    editable={session.localMultiplayer} label={t('Player name')} onRename={(name) => session.renameLocalPlayer(rivalLocalSeat, name)}
    connected={!session.online || (room.connection === 'connected' && Boolean(rivalMember?.connected))} />
  const dealLeadMs = isDraftMode(game.mode) ? (game.packNumber === 1 ? SHUFFLE_LEAD_MS : 0) : SHUFFLE_LEAD_MS

  // The cards that matter are sized first; the two small hands share what is left.
  const packSize = game.secretOpening ? 5 : game.packSize ?? 5
  const rowHeights = planHandRows({ layout, ...tableSize, railHeight: topRailSize.height + bottomRailSize.height,
    count: layout === 'draft' ? packSize : Math.max(playerHand.length, handSlots), opponentHidden })
  const impactMs = clamp(Math.round(roundIntervalMs * 0.9), 320, 900)

  const playerBattleValues = battleStarted ? mapBattleValues(battlePlayback?.playerBursts) : null
  const opponentBattleValues = battleStarted ? mapBattleValues(battlePlayback?.opponentBursts) : null
  const battleRound = battleStarted ? (battlePlayback?.round ?? 0) : null

  const opponentLost = damageFlash?.opponent ?? 0
  const playerLost = damageFlash?.player ?? 0

  const preparationDiscardPending = isPreBattleReady ? session.pendingPreparationDiscard : null
  const damageDiscard = preparationDiscardPending?.cardId === 'discard_for_damage'
  const preparationDiscardSelected = preparationDiscardPending?.selectedIds ?? []

  function handlePrimaryAction() {
    if (discardPhase) submitDiscard()
    else startBattle()
  }

  function handleNewGame() {
    if (session.online && room.record?.role !== 'host') { setRoomOpen(true); return }
    setPileOpen(false)
    if (deckView === 'test') setDeckView(null)
    resetGame()
  }

  const piles = (
    <div className="table__piles">
      {game.mode === 'five-hand-discard' && !isPreBattleReady ? <Pips total={2}
        current={discardPhase ? game.playerDiscardsUsed + 1 : game.playerDiscardsUsed}
        done={opponentDiscarding ? game.playerDiscardsUsed - 1 : game.playerDiscardsUsed} /> : null}
      <Pile
        kind="deck"
        sections={DECK_SECTIONS}
        count={deckCount}
        pulse={game.phase === 'draft-pack-dealing'}
        onOpen={() => setDeckView(testDeckAvailable ? 'test' : 'collection')}
        label={t('Deck')}
      />
      <Pile
        kind="discard"
        sections={DISCARD_SECTIONS}
        count={privateLocalTurn ? 0 : discardCards?.length ?? 0}
        topCard={privateLocalTurn ? null : discardCards?.[discardCards.length - 1] ?? null}
        pulse={game.phase === 'draft-pack-clearing'}
        onOpen={privateLocalTurn ? undefined : () => setPileOpen(true)}
        label={t('Discard pile')}
      />
    </div>
  )

  let primaryAction = null
  if (layout === 'focus' && !localHandoff) {
    if (preparationDiscardPending) {
      primaryAction = <>
        {damageDiscard ? <button type="button" className="ui-button ui-button--icon table__action" disabled={session.onlineBlocked}
          onClick={session.cancelPreparationDiscard} aria-label={t('Cancel')} title={t('Cancel')}><SvgIcon name="close" /></button> : null}
        <button type="button" className="ui-button ui-button--primary table__action"
          disabled={session.onlineBlocked || (!damageDiscard && preparationDiscardSelected.length !== preparationDiscardPending.remaining)}
          onClick={session.submitPreparationDiscard}>
          {!damageDiscard ? <SvgIcon name="check" /> : null}<span>{t('Accept')} {damageDiscard && preparationDiscardSelected.includes(preparationDiscardPending.sourceUid) ? 0 : preparationDiscardSelected.length}{!damageDiscard ? `/${preparationDiscardPending.remaining}` : null}</span>
          {damageDiscard ? <GameIcon name="damage" /> : null}
        </button>
      </>
    } else if (opponentDiscarding) {
      primaryAction = (
        <button type="button" className="ui-button ui-button--primary table__action" disabled>
          <GameIcon name="redraw" />
          <span>{t('Waiting')}</span>
        </button>
      )
    } else if (discardPhase) {
      const count = selectedIds.length
      primaryAction = (
        <button type="button" className="ui-button ui-button--primary table__action" disabled={session.onlineBlocked || (hiddenDraftDiscard && count !== 1)} onClick={handlePrimaryAction}>
          {count > 0 ? <GameIcon name="redraw" /> : <SvgIcon name="check" />}
          <span>{session.onlineDiscardSubmitted ? t('Waiting') : hiddenDraftDiscard ? t('Discard 1') : count > 0 ? t('Redraw {0}', count) : t('Keep')}</span>
        </button>
      )
    } else {
      const needsType = choosingTabletopType && tabletopChoice.needsChoice
      primaryAction = (
        <button
          type="button"
          className={['ui-button ui-button--primary table__action', needsType ? 'table__action--ask' : ''].filter(Boolean).join(' ')}
          onClick={handlePrimaryAction}
          disabled={!canStartBattle || isRecyclePicking || needsType}
        >
          {needsType ? null : <SvgIcon name="swords" />}
          <span>{needsType ? t('Choose type') : (opponentPreparing ? t('Waiting') : session.localMultiplayer ? t('Ready') : t('Battle'))}</span>
        </button>
      )
    }
  }

  if (lineupPhase && !localHandoff) {
    const lineupComplete = new Set(game.playerLineup.filter(Boolean)).size === game.playerLineup.length
    primaryAction = (
      <button type="button" className="ui-button ui-button--primary table__action table__action--lock"
        disabled={!lineupComplete || game.playerLocked || session.onlineBlocked} onClick={session.lockLineup}>
        <SvgIcon name="check" /><span>{game.playerLocked ? t('Waiting') : t('Lock in')}</span>
      </button>
    )
  }

  if (localHandoff) {
    primaryAction = (
      <button type="button" className="ui-button ui-button--primary table__action" onClick={session.revealLocalTurn}>
        <SvgIcon name="eye" /><span>{t('Reveal')}</span>
      </button>
    )
  }

  if (battleFinished) {
    const guest = session.online && room.record?.role !== 'host'
    primaryAction = <ContinueButton key={battleKey} icon={guest ? 'online' : nextRoundAvailable ? 'swords' : 'replay'}
      label={guest ? t('Room controls') : nextRoundAvailable ? t('Next round') : t('Play again')}
      onClick={guest ? () => setRoomOpen(true) : handleMatchContinue} />
  }

  // The confirm place is never empty in the draft: it counts the packs until there is something to confirm.
  const packPlate = layout === 'draft' ? <div className="table__pack">
    <span>{t('Pack {0} of {1}', game.packNumber, draftPickCount(game))}</span>
    <Pips total={draftPickCount(game)} current={game.packNumber} done={game.packNumber - 1} />
  </div> : null

  // What each set is worth right now, in its player's row. A hidden hand keeps its numbers to itself.
  function setFor(hand, chosenType = null) {
    if (settings.tabletop) return <SetRow hand={hand} chosenType={chosenType} />
    return <div className="set-row">
      <StatChips stats={getHandStats(hand)} compact={battleStarted} />
      {battleStarted ? null : <AverageChip value={getHandAverageDamage(hand)} />}
    </div>
  }

  const opponentHandProps = {
    hand: privateLocalTurn && isPreBattleReady ? game.opponentHand : opponentHand,
    side: 'opponent',
    hidden: opponentHidden,
    hiddenIds: !battleStarted && game.secretCard && !(session.localMultiplayer && !game.secretOpening && localSeat === 'guest') ? opponentHand.filter(card => card.secret).map(card => card.uid) : [],
    secretIds: !battleStarted && game.secretCard ? opponentHand.filter(card => card.secret).map(card => card.uid) : [],
    motionSection: 'opponent-hand',
    suppressedIds: battleStarted ? [] : (suppressedHandCardIds?.opponent ?? []),
    activeCardIds: battleStarted ? (battlePlayback?.opponentTriggeredIds ?? []) : [],
    activationKey: battleStarted ? (battlePlayback?.activationTick ?? 0) : 0,
    battleValuesById: opponentBattleValues,
    battleRound,
    defeated: !battleCount && winner === 'player' && !resultDismissed,
    className: battleCount && winner === 'opponent' ? 'hand-area--won' : '',
    cardsDisabled: true,
    animateOnMount: !game.devScenario && !session.localMultiplayer,
    enterFromSection: game.devScenario || session.localMultiplayer ? null : 'draw-deck',
    enterBaseDelayMs: dealLeadMs + 300,
    inspectContextHand: opponentVisibleHand,
  }

  const playerInteractive = !battleStarted && !session.onlineBlocked && !opponentPreparing
  const chameleonIds = settings.tabletop && isPreBattleReady && !opponentPreparing
    ? playerHand.filter((card) => card.id === 'chameleon').map((card) => card.uid) : []
  function handlePlayerCardClick(uid) {
    if (preparationDiscardPending) session.togglePreparationDiscard(uid)
    else if (discardPhase) toggleSelected(uid)
    else if (!armedPlayerCopyUid && !isRecyclePicking && (chameleonIds.includes(uid) || choosingTabletopType)) choosePlayerTabletopType(uid)
    else if (isWaitingForPlayerChoice) activatePlayerPreBattleCard(uid)
  }
  const factionPickerCard = playerHand.find((card) => card.uid === tabletopTypeCardUid)
  const playerHandProps = {
    slots: handSlots,
    hand: playerHand,
    hidden: localHandoff,
    hiddenIds: !battleStarted && game.secretCard && session.localMultiplayer && !game.secretOpening && localSeat === 'guest' ? playerHand.filter(card => card.secret).map(card => card.uid) : [],
    secretIds: !battleStarted && game.secretCard ? playerHand.filter(card => card.secret).map(card => card.uid) : [],
    side: 'player',
    motionSection: 'player-hand',
    suppressedIds: battleStarted ? [] : (suppressedHandCardIds?.player ?? []),
    onToggle: playerInteractive && !localHandoff ? handlePlayerCardClick : undefined,
    cardsDisabled: localHandoff || !playerInteractive || opponentPreparing || !(preparationDiscardPending || discardPhase || isWaitingForPlayerChoice || choosingTabletopType || chameleonIds.length),
    discardIds: localHandoff ? [] : preparationDiscardPending ? preparationDiscardSelected : discardPhase ? selectedIds : [],
    selectedIds: localHandoff ? [] : isPreBattleReady && armedPlayerCopyUid ? [armedPlayerCopyUid] : (isPreBattleReady && tabletopSelectedCardUid ? [tabletopSelectedCardUid] : []),
    readyIds: !localHandoff && isPreBattleReady && !preparationDiscardPending ? [...activatablePreBattleIds, ...chameleonIds] : [],
    targetableIds: localHandoff ? [] : choosingTabletopType ? playerHand.filter((card) => getCardTabletopTypes(card, tabletopChoice).length).map((card) => card.uid) : (isPreBattleReady ? copyCandidateIds : []),
    dimmedIds: !localHandoff && choosingTabletopType ? playerHand.filter((card) => !getCardTabletopTypes(card, tabletopChoice).length).map((card) => card.uid) : [],
    activeCardIds: battleStarted ? (battlePlayback?.playerTriggeredIds ?? []) : [],
    activationKey: battleStarted ? (battlePlayback?.activationTick ?? 0) : 0,
    battleValuesById: playerBattleValues,
    battleRound,
    defeated: !battleCount && winner === 'opponent' && !resultDismissed,
    className: battleCount && winner === 'player' ? 'hand-area--won' : '',
    animateOnMount: !game.devScenario && !session.localMultiplayer,
    enterFromSection: game.devScenario || session.localMultiplayer ? null : 'draw-deck',
    enterBaseDelayMs: dealLeadMs,
  }

  return (
    <div
      className={['app-shell', `app-shell--${layout}`].join(' ')}
      style={{ '--impact-ms': `${impactMs}ms`, '--burst-ms': `${Math.max(600, impactMs + 200)}ms` }}
    >
      <ImagePreloader tabletop={settings.tabletop} />
      <div className="local-table-content">
      {room.entry ? <RoomEntry key={room.entry.key} room={room} /> : null}
      {roomStatus && !roomSheetOpen ? <button type="button" className={`room-status${room.error ? ' room-status--error' : room.presence?.pending?.length ? ' room-status--request' : ''}`} onClick={() => setRoomOpen(true)}>
        {roomStatus}
      </button> : null}
        {session.opponentAiFeedback?.error ? <div className="ai-status" role="alert">
          {t(session.opponentAiFeedback.error)}
          <button type="button" onClick={session.retryOpponentAi}>{t('Retry')}</button>
        </div> : null}

      <main ref={tableRef} className={['table', `table--${layout}`].join(' ')}>
        <SideRail
          side="opponent"
          rootRef={topRailRef}
          identity={topIdentity}
          set={battleCount ? <SetCount side="opponent" name={opponentName} count={battleCount} />
            : opponentHidden || lineupPhase ? null : setFor(opponentVisibleHand)}
          health={battleStarted && !settings.tabletop ? (battlePlayback?.opponentHealth ?? BATTLE_HEALTH) : null}
          lost={opponentLost}
          hitTick={damageFlash?.tick ?? null}
          shield={battleStarted ? (battlePlayback?.opponentShield ?? 0) : 0}
          blocked={damageFlash?.opponentBlocked ?? 0}
          turn={layout === 'draft' ? draftTurn === 'opponent' : opponentThinking}
          turnLabel={layout === 'draft' && draftTurn === 'opponent' ? draftTurnLabel : null}
          turnSpace={layout === 'draft' ? rivalTurnText : null}
          winner={winner}
        >
          <EmoteBubble emote={emoteSide === 'opponent' ? emote : null} side="opponent" />
          {matchScore ? <span className="match-score">{t('Round')} {game.roundIndex + 1} · {matchScore.player} – {matchScore.opponent}</span> : null}
          {!session.localMultiplayer ? <RoomButtons room={room} onOpenRoom={() => setRoomOpen(true)} /> : null}
          {session.localMultiplayer && layout === 'focus' ? <button type="button" className="ui-button local-visibility"
            onClick={session.toggleLocalShowAll} aria-pressed={session.localPlay.showAll}>
            <SvgIcon name="eye" /><span>{session.localPlay.showAll ? t('Hide') : t('Show all')}</span>
          </button> : null}
          <ScreenMenu
            onBossBattle={onBossBattle}
            onNewGame={handleNewGame}
            gameMode={gameMode}
            onChangeGameMode={handleGameModeChange}
            settings={settings}
            onUpdateSettings={updateSettings}
            battleAnimation={battleAnimation}
            onBattleAnimation={(next) => {
              // Turning it on mid-battle keeps the result already on the table.
              if (next && battleStarted) setTabletopCountedKey(battleKey)
              setBattleAnimation(next)
            }}
            onHelp={() => setHelpOpen(true)}
            onScoreCard={() => setScoreOpen(true)}
            onCollection={() => setDeckView('collection')}
            onFullCollection={() => setDeckView('full')}
            onTestDeck={() => setDeckView('test')}
            onRoom={() => setRoomOpen(true)}
            inRoom={Boolean(room.record)}
            canConfigure={!session.online || room.record?.role === 'host'}
            humanOpponent={session.online}
          />
        </SideRail>

        <div className="table__zone table__zone--opponent">
          <HandArea
            slots={handSlots}
            key={`opp-${layout === 'battle' ? 'grid' : 'row'}`}
            {...opponentHandProps}
            layout={layout === 'battle' ? 'grid' : 'row'}
            maxCardHeight={layout === 'battle' ? Infinity : rowHeights.opponent}
            showEmptySlots={layout === 'draft'}
            nextSlotLit={draftTurn === 'opponent'}
          />
        </div>

        <div className="table__zone table__zone--center">
          {session.localMultiplayer && layout === 'draft' ? <div className={`local-turn-notice local-turn-notice--${draftTurn ?? 'player'}`} role="status"
            key={`${dealId}-${game.packNumber}-${game.picksThisPack}-${localSeat}`}>
            <GameIcon name="copy" /><span>{t('{0}’s turn', draftTurn === 'opponent' ? opponentName : playerName)}</span>
          </div> : null}
          {localHandoff ? <LocalHandoff name={playerName} onReveal={session.revealLocalTurn} /> : null}
          {!game.devScenario ? <ShuffleIntro key={dealId} /> : null}
          {lineupPhase && !localHandoff ? <TwentyCardsBoard key={`${dealId}-${localSeat ?? 'solo'}`}
            pool={game.playerPool} lineup={game.playerLineup} locked={game.playerLocked}
            onPlace={session.placeLineupCard} /> : null}
          {layout === 'draft' && !localHandoff && !(game.secretOpening && opponentThinking) ? (
            <PackArea
              packKey={`${dealId}-${game.packNumber}-${game.secretOpening ? localSeat ?? 'secret' : 'public'}`}
              packSize={packSize}
              row={game.draftRow}
              onPick={handleDraftPick}
              canPick={canPickDraftCard}
              eyedUid={opponentThinking ? pendingDraftPickUid : null}
              eyedDelayMs={game.picksThisPack === 0 ? getPackDealMs(game.draftRow.length, game.packNumber === 1) : 250}
              playerHand={session.localMultiplayer && draftTurn === 'opponent' ? opponentHand : playerHand}
              dealDelayMs={dealLeadMs}
              turn={draftTurn}
            />
          ) : null}
          {game.secretOpening && opponentThinking && !localHandoff ? <div className="secret-pick-wait" role="status"><SvgIcon name="eye-off" />{t('Opponent choosing a secret card')}</div> : null}
          {layout === 'focus' ? (
            <HandArea key="player-focus" {...playerHandProps} layout="grid" />
          ) : null}
          {battleCount ? (
            <BattleStrip
              key={battleKey}
              count={battleCount}
              animate={battleAnimation}
              playerName={playerName}
              opponentName={opponentName}
              title={outcomeTitle}
              titleIsName={Boolean(outcomeByName)}
              note={outcomeNote}
              onFinished={() => setTabletopCountedKey(battleKey)}
            />
          ) : null}
          {layout === 'battle' && settings.tabletop && !battleCount ? (
            <TabletopScore result={battleResult} resultLabel={resultLabel} onShowResult={() => setDismissedResultKey(null)} />
          ) : null}
          {layout === 'battle' && !settings.tabletop ? (
            <BattleArena
              battlePlayback={battlePlayback}
              impactMs={impactMs}
              speed={speed}
              onToggleSpeed={() => setSpeed(speed > 1 ? 1 : 2.5)}
              onSkip={skipToEnd}
              finished={battleFinished}
              resultLabel={resultLabel}
              onShowResult={() => setDismissedResultKey(null)}
            />
          ) : null}
        </div>

        {layout !== 'focus' && layout !== 'lineup' ? (
          <div className="table__zone table__zone--player">
            <HandArea
              slots={handSlots}
              key={`player-${layout}`}
              {...playerHandProps}
              layout={layout === 'battle' ? 'grid' : 'row'}
              maxCardHeight={layout === 'battle' ? Infinity : rowHeights.player}
              showEmptySlots={layout === 'draft'}
              nextSlotLit={draftTurn === 'player'}
            />
          </div>
        ) : null}

        <SideRail
          side="player"
          rootRef={bottomRailRef}
          identity={bottomIdentity}
          set={battleCount ? <SetCount side="player" name={playerName} count={battleCount} />
            : lineupPhase ? null : localHandoff ? <div className="set-row" />
            : setFor(playerHandProps.hiddenIds.length ? playerHand.filter((card) => !playerHandProps.hiddenIds.includes(card.uid)) : playerHand, tabletopChoice.selectedType)}
          center={choosingTabletopType && !localHandoff ? (
            <div className="tabletop-choice" role="status">
              {tabletopChoice.selectedType
                ? <span className="tabletop-choice__selected">{t('Main type')} <GameIcon name={tabletopChoice.selectedType} title={t(tabletopChoice.selectedType)} /></span>
                : <span>{t('Tap a highlighted card')}</span>}
            </div>
          ) : null}
          health={battleStarted && !settings.tabletop ? (battlePlayback?.playerHealth ?? BATTLE_HEALTH) : null}
          lost={playerLost}
          hitTick={damageFlash?.tick ?? null}
          shield={battleStarted ? (battlePlayback?.playerShield ?? 0) : 0}
          blocked={damageFlash?.playerBlocked ?? 0}
          turn={layout === 'draft' ? draftTurn === 'player' : playerTurn}
          turnLabel={layout === 'draft' && draftTurn !== 'opponent' ? draftTurnLabel : null}
          turnSpace={layout === 'draft' ? ownTurnText : null}
          winner={winner}
        >
          <EmoteBubble emote={emoteSide === 'player' ? emote : null} side="player" />
          {layout !== 'battle' ? piles : null}
          {setAsideCards.length ? <Pile kind="discard" sections={[]} count={setAsideCards.length}
            topCard={setAsideCards[setAsideCards.length - 1]} label={t('Set aside')} title={t('Set aside')}
            onOpen={() => setSetAsideOpen(true)} /> : null}
          {battleFinished && session.replayPreparation ? (
            <button type="button" className="ui-button ui-button--icon table__action" onClick={session.replayPreparation}
              aria-label={t('Replay from preparation')} title={t('Replay from preparation (testing)')}>
              <SvgIcon name="rewind" />
            </button>
          ) : null}
          {thirdRoundAvailable && (!session.online || room.record?.role === 'host') ? (
            <button type="button" className="ui-button table__action" onClick={session.seeThirdRound}>
              <SvgIcon name="eye" /><span>{t('See round 3')}</span>
            </button>
          ) : null}
          <div className="table__confirm">
            {tabletopCounting ? <CountControls count={battleCount} /> : primaryAction ?? packPlate}
          </div>
        </SideRail>
      </main>

      <BattleOverlay
        visible={battleFinished && !battleCount && !resultDismissed}
        battlePlayback={battlePlayback}
        battleResult={battleResult}
        playerName={playerName}
        opponentName={opponentName}
        spectating={spectating || session.localMultiplayer}
        newGameLabel={nextRoundAvailable ? t('Round {0}', game.roundIndex + 2) : session.online && room.record?.role !== 'host' ? t('Room controls') : t('Play again')}
        onNewGame={handleMatchContinue}
        matchScore={matchScore}
        optionalRound={game.optionalRound}
        onSeeThirdRound={thirdRoundAvailable ? session.seeThirdRound : null}
        onReplayPreparation={session.replayPreparation}
        onClose={() => setDismissedResultKey(battleKey)}
      />

      <PileSheet
        open={pileOpen && !isRecyclePicking && !privateLocalTurn}
        cards={discardCards ?? []}
        onClose={() => setPileOpen(false)}
        contextHand={playerHand}
      />

      <PileSheet
        open={isRecyclePicking && !localHandoff}
        cards={recycleSelectionCards}
        onPick={resolvePlayerRecyclePick}
        onClose={cancelPlayerRecyclePick}
        contextHand={playerHand}
      />
      <PileSheet open={setAsideOpen && battleStarted && game.mode === '6draft'} cards={setAsideCards}
        title={t('Set aside')} onClose={() => setSetAsideOpen(false)} contextHand={playerHand} />

      <TestDeckSheet
        open={testDeckAvailable && deckView === 'test'}
        zones={testDeckZones}
        editable={testEditable}
        onSwap={swapTestDeckCards}
        onToTop={moveTestDeckCardToTop}
        onClose={() => setDeckView(null)}
        onSwitch={setDeckView}
        contextHand={playerHand}
      />

      <HelpSheet open={helpOpen} onClose={() => setHelpOpen(false)} tabletop={settings.tabletop} mode={game.mode} poolMode={game.poolOptions?.mode}
        wildDeck={Boolean(settings.wildDeck)} monsterDeck={settings.monsterDeck} secretCard={Boolean(game.secretCard)} />
      <RoomSheet open={roomSheetOpen} onClose={closeRoomSheet} room={room} />
      <FactionPicker open={Boolean(isPreBattleReady && session.monsterTransformUid && !localHandoff)} title={t('Transform Monster stats into…')}
        types={['critter', 'robot', 'dragon']} selectedType={null}
        onChoose={session.chooseMonsterTransform} onClose={session.cancelMonsterTransform} />
      <FactionPicker open={Boolean(isPreBattleReady && factionPickerCard && !localHandoff)}
        types={factionPickerCard ? getCardTabletopTypes(factionPickerCard, tabletopChoice) : []}
        selectedType={tabletopChoice.selectedType}
        onChoose={(type) => choosePlayerTabletopType(tabletopTypeCardUid, type)}
        onClose={cancelTabletopTypeChoice} />
      <ScoreSheet open={scoreOpen} onClose={() => setScoreOpen(false)} tabletop={settings.tabletop} />
      {settings.testing && deckView === 'full' &&
        <CollectionSheet open full onClose={() => setDeckView(null)} />}
      <CollectionSheet
        open={deckView === 'collection'}
        mode={game.poolOptions?.mode}
        gameMode={game.mode}
        secretCard={Boolean(game.secretCard)}
        onClose={() => setDeckView(null)}
        onSwitch={testDeckAvailable ? setDeckView : null}
        tabletop={settings.tabletop}
        wildDeck={Boolean(settings.wildDeck)}
        testing={settings.testing}
        monsterDeck={settings.monsterDeck}
        onUpdateSettings={updateSettings}
      />

      <InfoOverlay
        visible={Boolean(recycleOverlay && !localHandoff)}
        title={t(recycleOverlay?.title ?? 'Notice')}
        message={t(recycleOverlay?.message ?? '')}
        onClose={closePreBattleInfoOverlay}
      />
      </div>
    </div>
  )
}

function App() {
  const language = useLanguage()
  useLayoutEffect(() => {
    document.documentElement.lang = language
    if (import.meta.env.VITE_ANDROID_WRAPPER === 'true') {
      window.CRDAndroid?.postMessage(JSON.stringify({ type: 'language', text: language }))
    }
  }, [language])

  const [bossMode, setBossMode] = useState(() => {
    try { return !new URLSearchParams(window.location.hash.slice(1)).has('room') && localStorage.getItem(BOSS_MODE_STORAGE) === 'true' } catch { return false }
  })
  function changeBossMode(value) {
    try { localStorage.setItem(BOSS_MODE_STORAGE, String(value)) } catch { /* Storage may be unavailable. */ }
    setBossMode(value)
  }
  return (
    <CardMotionProvider>
      <CardInspectProvider>
        {bossMode ? <BossBattle onExit={() => changeBossMode(false)} /> : <AppContent onBossBattle={() => changeBossMode(true)} />}
      </CardInspectProvider>
    </CardMotionProvider>
  )
}

export default App
