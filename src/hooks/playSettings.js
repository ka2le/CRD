import { getCoreCards } from '../game/cards.js'
import { normalizeMonsterDeck, monsterDeckRecipe, MIN_MONSTER_DECK } from '../game/monsters.js'
import { DEFAULT_OPPONENT_AI, normalizeOpponentSettings } from '../game/opponentAi.js'
import { normalizePlayableTabletopRules } from '../game/tabletop.js'

const STORAGE_KEY = 'crd-dev-settings-v1'

export const DEFAULT_SETTINGS = {
  gameMode: 'draft',
  showOpponentCards: true,
  wildDeck: false,
  tabletop: 'abilities-new-cards',
  testing: false,
  secretCard: false,
  opponentAi: DEFAULT_OPPONENT_AI,
}

export function normalizePlaySettings(settings, patch = {}) {
  const testing = Boolean(patch.testing ?? settings.testing)
  const mode = patch.gameMode ?? settings.gameMode ?? 'draft'
  const gameMode = ['draft', '6draft', 'five-hand-discard', '20cards'].includes(mode) && (testing || mode !== '20cards') ? mode : 'draft'
  const secretCard = testing && gameMode === 'draft' && Boolean(patch.secretCard ?? settings.secretCard)
  const specialMode = secretCard || gameMode === '20cards'
  const next = normalizeOpponentSettings(settings, {
    ...patch,
    testing, gameMode, secretCard,
    ...(!testing ? { tabletop: 'abilities-new-cards', wildDeck: false, showOpponentCards: true } : {}),
  })
  next.tabletop = normalizePlayableTabletopRules(next.tabletop)
  if (next.monsterDeck !== undefined) {
    const definitions = getCoreCards({ tabletop: 'monsters', includeDisabled: true })
    const clean = normalizeMonsterDeck(next.monsterDeck, definitions)
    const { total } = monsterDeckRecipe(definitions, { monsterDeck: clean, wildDeck: next.wildDeck })
    const counts = total >= MIN_MONSTER_DECK && (!specialMode || total >= 40) ? clean : {}
    if (JSON.stringify(counts) !== JSON.stringify(next.monsterDeck)) next.monsterDeck = counts
  }
  return next
}

export function loadStoredSettings() {
  if (typeof window === 'undefined') return normalizePlaySettings(DEFAULT_SETTINGS)

  try {
    const raw = window.localStorage.getItem(STORAGE_KEY)
    if (!raw) return normalizePlaySettings(DEFAULT_SETTINGS)

    const parsed = JSON.parse(raw)
    return normalizePlaySettings({
      ...DEFAULT_SETTINGS,
      ...parsed,
      tabletop: normalizePlayableTabletopRules(parsed.tabletop ?? DEFAULT_SETTINGS.tabletop),
    })
  } catch {
    return normalizePlaySettings(DEFAULT_SETTINGS)
  }
}

export function saveStoredSettings(settings, gameMode) {
  if (typeof window === 'undefined') return

  try {
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify({ ...settings, gameMode }))
  } catch {
    // Storage can be unavailable in private browsing.
  }
}
