import { t, getLanguage, setLanguage } from '../../i18n.js'
import { useEffect, useLayoutEffect, useRef, useState, useSyncExternalStore } from 'react'
import './ScreenMenu.css'
import { GameIcon, SvgIcon } from '../ui/GameIcon'
import { getOpponentAiOptions } from '../../game/opponentAi'
import { getAppUpdate, subscribeAppUpdate, reloadApp } from '../../pwaUpdates.js'

// Playable scoring modes. Abilities Prototype is intentionally hidden.
const BATTLE_RULES = [
  { value: false, label: 'Battle' },
  { value: 'threshold', label: 'Threshold' },
  { value: 'abilities-main', label: 'Abilities' },
  { value: 'monsters', label: 'Monsters' },
  { value: 'abilities-new-cards', label: 'Abilities+NewCards' },
]

export default function ScreenMenu({ onNewGame, gameMode, onChangeGameMode, settings, onUpdateSettings, battleAnimation = true, onBattleAnimation, onHelp, onScoreCard, onCollection, onFullCollection, onTestDeck, onRoom, inRoom = false, canConfigure = true, humanOpponent = false, onBossBattle, bossMode = false, onLeaveBoss, onBossOptions, onRestartBoss, onReplayPrep }) {
  const [menuOpen, setMenuOpen] = useState(false)
  const [fullscreen, setFullscreen] = useState(false)
  const menuRef = useRef(null)
  const popoverRef = useRef(null)
  const updateAvailable = useSyncExternalStore(subscribeAppUpdate, getAppUpdate, () => false)

  useEffect(() => {
    function handlePointerDown(event) {
      if (!menuRef.current?.contains(event.target)) setMenuOpen(false)
    }

    window.addEventListener('pointerdown', handlePointerDown)
    return () => window.removeEventListener('pointerdown', handlePointerDown)
  }, [])

  useEffect(() => {
    function handleFullscreenChange() {
      setFullscreen(Boolean(document.fullscreenElement))
    }

    document.addEventListener('fullscreenchange', handleFullscreenChange)
    handleFullscreenChange()
    return () => document.removeEventListener('fullscreenchange', handleFullscreenChange)
  }, [])

  // Keep the popover inside the viewport; it scrolls when the screen is short (e.g. phone landscape).
  useLayoutEffect(() => {
    if (!menuOpen) return undefined
    function fit() {
      const popover = popoverRef.current
      if (!popover) return
      const top = popover.getBoundingClientRect().top
      popover.style.maxHeight = `${Math.max(120, window.innerHeight - top - 10)}px`
    }
    fit()
    window.addEventListener('resize', fit)
    return () => window.removeEventListener('resize', fit)
  }, [menuOpen])

  function handleMenuKey(event) {
    if (event.key !== 'Escape') return
    const preferences = popoverRef.current?.querySelector('details[open]')
    if (preferences) {
      preferences.open = false
      preferences.querySelector('summary').focus()
    } else {
      setMenuOpen(false)
      menuRef.current.querySelector('.screen-menu__trigger').focus()
    }
  }

  async function toggleFullscreen() {
    try {
      if (document.fullscreenElement) {
        await document.exitFullscreen()
      } else {
        await document.documentElement.requestFullscreen()
      }
    } catch {
      // Browser/fullscreen permission failures should not break the menu.
    }
  }

  function run(action) {
    setMenuOpen(false)
    action?.()
  }

  return (
    <div className="screen-menu" ref={menuRef} onKeyDown={handleMenuKey}>
      <button
        type="button"
        className={`screen-menu__trigger ui-button ui-button--icon${updateAvailable ? ' has-update' : ''}`}
        aria-label={t('Open menu')}
        aria-expanded={menuOpen}
        onClick={() => setMenuOpen((open) => !open)}
      >
        <SvgIcon name={menuOpen ? 'close' : 'menu'} />
      </button>

      {menuOpen && (
        <div className="screen-menu__popover ui-panel" ref={popoverRef}>
          {updateAvailable ? <button type="button" className="screen-menu__item screen-menu__item--primary" onClick={reloadApp}>
            <SvgIcon name="replay" /><span>{t('Update game')}</span>
          </button> : null}
          <button type="button" disabled={!canConfigure} className="screen-menu__item screen-menu__item--primary" onClick={() => run(onNewGame)}>
            <SvgIcon name="replay" />
            <span>{bossMode ? t('Fresh deal') : t('New game')}</span>
          </button>

          {!bossMode ? <button type="button" className="screen-menu__item" onClick={() => run(onRoom)}><SvgIcon name="online" /><span>{inRoom ? t('Room & players') : t('Play online')}</span></button> : <button type="button" className="screen-menu__item" onClick={() => run(onLeaveBoss)}><SvgIcon name="replay" /><span>{t('Normal play')}</span></button>}
          {bossMode ? <>
            <button type="button" className="screen-menu__item screen-menu__item--primary" onClick={() => run(onBossOptions)}><SvgIcon name="flask" /><span>{t('Boss options')}</span></button>
            <button type="button" className="screen-menu__item" onClick={() => run(onRestartBoss)}><SvgIcon name="replay" /><span>{t('Restart same deal')}</span></button>
            <button type="button" disabled={!onReplayPrep} className="screen-menu__item" onClick={() => run(onReplayPrep)}><SvgIcon name="replay" /><span>{t('Replay prep')}</span></button>
          </> : <>
          <fieldset className="screen-menu__game-controls" disabled={!canConfigure}>
          <div className={`screen-menu__segmented${settings.testing ? '' : ' screen-menu__segmented--three'}`} role="radiogroup" aria-label={t('Mode')}>
            <button
              type="button"
              role="radio"
              aria-checked={gameMode === 'draft'}
              className={gameMode === 'draft' ? 'is-on' : ''}
              onClick={() => run(() => gameMode !== 'draft' && onChangeGameMode('draft'))}
            >
              <GameIcon name="copy" />
              <span>{t('Draft')}</span>
            </button>
            <button type="button" role="radio" aria-checked={gameMode === '6draft'}
              className={gameMode === '6draft' ? 'is-on' : ''}
              onClick={() => run(() => gameMode !== '6draft' && onChangeGameMode('6draft'))}>
              <GameIcon name="copy" /><span>{t('6draft')}</span>
            </button>
            <button
              type="button"
              role="radio"
              aria-checked={gameMode === 'five-hand-discard'}
              className={gameMode === 'five-hand-discard' ? 'is-on' : ''}
              onClick={() => run(() => gameMode !== 'five-hand-discard' && onChangeGameMode('five-hand-discard'))}
            >
              <GameIcon name="redraw" />
              <span>{t('Discard')}</span>
            </button>
            {settings.testing ? <button type="button" role="radio" aria-checked={gameMode === '20cards'}
              className={gameMode === '20cards' ? 'is-on' : ''}
              onClick={() => run(() => gameMode !== '20cards' && onChangeGameMode('20cards'))}>
              <GameIcon name="copy" /><span>{t('20Cards')}</span>
            </button> : null}
          </div>

          <label className="screen-menu__toggle">
            <input
              type="checkbox"
              checked={Boolean(settings.testing)}
              disabled={humanOpponent}
              onChange={(event) => onUpdateSettings({ testing: event.target.checked })}
            />
            <span className="screen-menu__switch" aria-hidden="true" />
            <SvgIcon name="flask" />
            <span>{t('Testing')}</span>
          </label>

          {settings.testing && gameMode === 'draft' ? <label className="screen-menu__toggle">
            <input type="checkbox" checked={Boolean(settings.secretCard)}
              onChange={event => onUpdateSettings({ secretCard: event.target.checked })} />
            <span className="screen-menu__switch" aria-hidden="true" />
            <SvgIcon name="eye-off" /><span>{t('Secret Card')}</span>
          </label> : null}

          {settings.testing && !inRoom && onBossBattle ? <button type="button" className="screen-menu__item" onClick={() => run(onBossBattle)}>
            <GameIcon name="monster" /><span>{t('Boss battle · Co-op')}</span>
          </button> : null}

          {settings.testing ? (
            <div className="screen-menu__group">
              <span className="screen-menu__select-label">{t('Battle')}</span>
              <div className="screen-menu__segmented" role="radiogroup" aria-label={t('Battle rules')}>
                {BATTLE_RULES.map(({ value, label }) => (
                  <button
                    key={label}
                    type="button"
                    role="radio"
                    aria-checked={(settings.tabletop || false) === value}
                    className={(settings.tabletop || false) === value ? 'is-on' : ''}
                    onClick={() => run(() => (settings.tabletop || false) !== value && onUpdateSettings({ tabletop: value }))}
                  >
                    <span>{t(label)}</span>
                  </button>
                ))}
              </div>
            </div>
          ) : null}

          <label className="screen-menu__select">
            <span className="screen-menu__select-label">{t('Opponent')}</span>
            <select
              value={humanOpponent ? 'human' : settings.opponentAi}
              disabled={humanOpponent}
              onChange={(event) => run(() => onUpdateSettings({ opponentAi: event.target.value }))}
              aria-label={t('Opponent')}
            >
              {humanOpponent ? <option value="human">{t('Player in room')}</option> : null}
              {getOpponentAiOptions(gameMode, settings.tabletop, { secretCard: settings.secretCard, wildDeck: settings.wildDeck }).map((option) => (
                <option key={option.id} value={option.id}>{t(option.label)}</option>
              ))}
              <option value="local">{t('2 players · same screen')}</option>
            </select>
            <span className="screen-menu__select-chevron" aria-hidden="true" />
          </label>

          {settings.testing ? (
            <>
              <label className="screen-menu__toggle">
                <input
                  type="checkbox"
                  checked={settings.showOpponentCards}
                  onChange={(event) => onUpdateSettings({ showOpponentCards: event.target.checked })}
                />
                <span className="screen-menu__switch" aria-hidden="true" />
                <SvgIcon name="eye" />
                <span>{t('Opponent cards')}</span>
              </label>

              <label className="screen-menu__toggle">
                <input
                  type="checkbox"
                  checked={settings.wildDeck}
                  onChange={(event) => onUpdateSettings({ wildDeck: event.target.checked })}
                />
                <span className="screen-menu__switch" aria-hidden="true" />
                <GameIcon name="star" />
                <span>{t('Wild deck')}</span>
              </label>
            </>
          ) : null}

          {settings.testing && gameMode !== '20cards' && !settings.secretCard ? (
            <button type="button" className="screen-menu__item" onClick={() => run(onTestDeck)}>
              <SvgIcon name="flask" />
              <span>{t('Test deck')}</span>
            </button>
          ) : null}

          </fieldset>
          </>}
          {/* Personal display preference: not a shared room setting, never deals a new game. */}
          <label className="screen-menu__toggle">
            <input
              type="checkbox"
              checked={battleAnimation}
              onChange={(event) => onBattleAnimation?.(event.target.checked)}
            />
            <span className="screen-menu__switch" aria-hidden="true" />
            <SvgIcon name="swords" />
            <span>{t('Battle animation')}</span>
          </label>

          <div className="screen-menu__row screen-menu__row--split">
            <button type="button" className="screen-menu__item" onClick={() => run(onCollection)}>
              <SvgIcon name="collection" />
              <span>{t('Collection')}</span>
            </button>
            <button type="button" className="screen-menu__item" onClick={() => run(onScoreCard)}>
              <GameIcon name="star" />
              <span>{t('Score card')}</span>
            </button>
          </div>

          {settings.testing && <button type="button" className="screen-menu__item" onClick={() => run(onFullCollection)}>
            <SvgIcon name="collection" /><span>{t('Full collection')}</span>
          </button>}

          <div className="screen-menu__row">
            <button type="button" className="screen-menu__item" onClick={() => run(onHelp)}>
              <SvgIcon name="help" />
              <span>{bossMode ? t('Boss rules') : t('How to play')}</span>
            </button>
            {import.meta.env.VITE_ANDROID_WRAPPER !== 'true' && <button type="button" className="screen-menu__item screen-menu__item--square" onClick={() => run(toggleFullscreen)} aria-label={fullscreen ? t('Exit fullscreen') : t('Fullscreen')}>
              <SvgIcon name="fullscreen" />
            </button>}
          </div>
          <details className="screen-menu__preferences"
            onToggle={event => {
              if (event.currentTarget.open) event.currentTarget.scrollIntoView({ block: 'nearest' })
            }}>
            <summary>{t('Preferences')}</summary>
            <label className="screen-menu__select">
              <span className="screen-menu__select-label">{t('Language')}</span>
              <select value={getLanguage()} onChange={event => setLanguage(event.target.value)}>
                <option value="en" lang="en">English</option>
                <option value="sv" lang="sv">Svenska</option>
              </select>
              <span className="screen-menu__select-chevron" aria-hidden="true" />
            </label>
          </details>
        </div>
      )}
    </div>
  )
}
