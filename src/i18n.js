import { useSyncExternalStore } from 'react'
import sv from './sv.js'
import svRules from './svRules.js'

// This is a local display preference. Game settings are synced between players
// and some changes there deal a new game, so keep language entirely separate.
const storageKey = 'crd-language-v1'
const listeners = new Set()
let language = 'en'
try {
  if (window.localStorage.getItem(storageKey) === 'sv') language = 'sv'
} catch { /* No persistent storage in this browser. */ }

function subscribe(listener) {
  listeners.add(listener)
  return () => listeners.delete(listener)
}

export function getLanguage() { return language }

export function useLanguage() {
  return useSyncExternalStore(subscribe, getLanguage, getLanguage)
}

export function setLanguage(next) {
  if (!['en', 'sv'].includes(next) || next === language) return
  language = next
  try { window.localStorage.setItem(storageKey, next) } catch { /* Keep it for this visit. */ }
  for (const listener of listeners) listener()
}

// Insert data after lookup. Never pass player names through the dictionary.
const swedish = { ...sv, ...svRules }
export function t(english, ...values) {
  const template = language === 'sv' && Object.hasOwn(swedish, english) ? swedish[english] : english
  if (!values.length) return template
  return template.replace(/\{(\d+)\}/g, (_, index) => values[index])
}
