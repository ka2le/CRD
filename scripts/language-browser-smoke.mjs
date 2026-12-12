import assert from 'node:assert/strict'
import { createRequire } from 'node:module'
import { mkdir, readFile, writeFile } from 'node:fs/promises'

const { chromium } = createRequire(import.meta.url)(process.env.CRD_PLAYWRIGHT_MODULE || 'playwright')
const output = process.env.CRD_BROWSER_OUTPUT || 'artifacts/ui/language'
await mkdir(output, { recursive: true })
const browser = await chromium.launch({ executablePath: process.env.CRD_BROWSER_EXECUTABLE })
const errors = [], checks = []
const activity = await readFile('android/app/src/main/java/dev/kalle/crd/MainActivity.kt', 'utf8')
const androidBack = activity.split('val BACK_SCRIPT = """')[1].split('"""')[0]
const back = async () => assert.equal(await page.evaluate(androidBack.trim()), true)
const sizes = [{ width: 1360, height: 900 }, { width: 390, height: 844 }, { width: 844, height: 390 }]
const page = await browser.newPage({ locale: 'sv-SE', viewport: sizes[0], hasTouch: true })
page.setDefaultTimeout(20000)
page.on('pageerror', error => errors.push(error.message))
const menu = page.locator('.screen-menu__trigger')
const preferences = page.locator('.screen-menu__preferences')
const open = async () => { if (!await preferences.count()) await menu.click() }
const button = name => page.getByRole('button', { name, exact: true })
const choose = async name => { await open(); await button(name).click() }
const save = () => page.evaluate(() => JSON.parse(localStorage.getItem('crd-local-game-v1')).state)
const language = async value => {
  await open()
  if (!await preferences.locator('select').isVisible()) await preferences.locator('summary').click()
  const label = await page.locator('html').getAttribute('lang') === 'en' ? 'Language' : 'Språk'
  await page.getByRole('combobox', { name: label }).selectOption(value)
  await page.waitForFunction(lang => document.documentElement.lang === lang, value)
  assert.equal(await page.evaluate(() => localStorage.getItem('crd-language-v1')), value)
  assert.equal(await preferences.locator('select').inputValue(), value)
}
async function check(label, selector) {
  await page.locator(selector).first().waitFor()
  await page.locator('.shuffle-intro').waitFor({ state: 'hidden' })
  await page.evaluate(async () => {
    await document.fonts.ready
    await Promise.all(document.getAnimations().filter(a => a.effect.getTiming().iterations === 1)
      .map(a => a.finished.catch(() => {})))
  })
  const metrics = await page.locator(selector).first().evaluate(root => {
    const bounds = root.getBoundingClientRect()
    // The result rays intentionally extend outside the score panel.
    const content = root.matches('.battle-result__panel') ? root.querySelector('.battle-result__title') : root
    return {
      width: innerWidth, height: innerHeight, left: bounds.left, right: bounds.right,
      overflow: content.scrollWidth - content.clientWidth,
      untranslated: [...root.querySelectorAll('[title], [aria-label], img[alt], input[placeholder]')]
        .flatMap(el => ['title', 'aria-label', 'alt', 'placeholder'].map(attr => el.getAttribute(attr)))
        .filter(label => label && /\b(Open menu|Opponent|Hidden card|Player [12]|Draft packs|Your hand|Discard pile|Room controls|Change your name|shield|damage|critter|score|cooldown|Neutral damage|recycle_card|draw_2_extra|custom-\d+)\b/i.test(label)),
      clipped: [...root.querySelectorAll('button:not(.card):not(.pile), summary, select, .monster-editor__name, .sheet__body')]
        .filter(el => el.clientWidth && el.scrollWidth > el.clientWidth + 2).map(el => el.innerText.slice(0, 60)),
      text: root.innerText,
    }
  })
  const file = label + '-' + metrics.width
  await page.screenshot({ animations: 'disabled', path: output + '/' + file + '.png' })
  checks.push({ file, ...metrics })
  if (metrics.left < -1 || metrics.right > metrics.width + 1 || metrics.overflow > 2 || metrics.clipped.length) {
    errors.push(file + ' layout: ' + JSON.stringify({ ...metrics, text: undefined }))
  }
  assert.deepEqual(metrics.untranslated, [])
  assert.doesNotMatch(metrics.text, /\b(New game|How to play|Play online|Opponent|Your turn|Boss options|Discard pile|Choose faction|Your hand|Discard for Damage|Attack[s]?|Player [12]|Draft packs|Each player|Replay prep|Skip to result|Test deck|Secret Card|Spela online online)\b/i)
}
try {
  await page.goto(process.env.CRD_URL || 'http://127.0.0.1:5173/')
  await page.waitForFunction(() => window.crdDev && localStorage.getItem('crd-local-game-v1'))
  assert.equal(await page.locator('html').getAttribute('lang'), 'en')
  await button('Open menu').click()
  assert.equal(await preferences.locator('select').isVisible(), false)
  await preferences.locator('summary').focus()
  await page.keyboard.press('Enter')
  assert.equal(await preferences.locator('select').inputValue(), 'en')
  await page.keyboard.press('Tab')
  await page.keyboard.press('ArrowDown')
  await page.locator('html[lang=sv]').waitFor()
  await page.keyboard.press('Escape')
  assert.equal(await preferences.locator('select').isVisible(), false)
  await page.keyboard.press('Escape')
  assert.equal(await preferences.count(), 0)
  await page.reload()
  await button('Öppna menyn').waitFor()
  await page.locator('.name-editor').first().click()
  await page.locator('input.name-editor').fill('Dragon')
  await page.locator('input.name-editor').press('Enter')
  await open()
  await page.getByRole('combobox', { name: 'Motståndare' }).selectOption('local')
  await page.waitForFunction(() => document.body.innerText.includes('Spelare 1'))
  const before = await save()
  await language('en')
  assert.match(await page.locator('body').innerText(), /Player one/)
  await language('sv')
  assert.deepEqual((await save()).game, before.game)
  assert.deepEqual((await save()).settings, before.settings)
  for (const viewport of sizes) {
    await page.setViewportSize(viewport)
    await preferences.locator('select').scrollIntoViewIfNeeded()
    await check('preferences', '.screen-menu__popover')
  }
  await page.setViewportSize({ width: 320, height: 660 })
  await page.evaluate(() => { document.documentElement.style.fontSize = '19px' })
  await preferences.locator('select').scrollIntoViewIfNeeded()
  await check('large-text', '.screen-menu__popover')
  await page.evaluate(() => { document.documentElement.style.fontSize = '' })
  await page.setViewportSize(sizes[1])
  await page.getByRole('combobox', { name: 'Motståndare' }).selectOption('rules')
  assert.equal(await page.locator('.name-editor__text').first().innerText(), 'Dragon')
  await open()
  await page.getByText('Testläge', { exact: true }).click()
  await check('testing', '.screen-menu__popover')
  for (const [label, mode] of [['6-draft', '6draft'], ['20 kort', '20cards'], ['Byt', 'five-hand-discard'], ['Draft', 'draft']]) {
    await open()
    await page.getByRole('radio', { name: label, exact: true }).click()
    await page.waitForFunction(id => JSON.parse(localStorage.getItem('crd-local-game-v1')).state.game.mode === id, mode)
    await check(mode, '.table')
  }
  await choose('Spela online')
  await page.locator('.room-sheet__advanced summary').click()
  await check('room', '.sheet__panel')
  await back()
  await open()
  await page.getByRole('radio', { name: 'Monster', exact: true }).click()
  await choose('Samling')
  await button('Ändra kortantal').click()
  await check('monster', '.sheet__panel')
  await button('Stäng').click()
  await choose('Testlek')
  await check('testdeck', '.sheet__panel')
  await button('Stäng').click()
  await page.evaluate(() => window.crdDev.prepare('new-cards', { rules: 'abilities-new-cards' }))
  await button('Dra 2 och kasta 2').click()
  await check('discard', '.table')
  await page.evaluate(() => window.crdDev.result('perfect-balance', { rules: 'abilities-new-cards' }))
  if (await button('Gå till resultatet').count()) await button('Gå till resultatet').click()
  await check('result', '.battle-result__panel')
  await button('Visa bordet').click()
  await choose('Bosskamp · samarbete')
  await check('boss-setup', '.boss-setup')
  await choose('Bossinställningar')
  await check('boss-options', '.sheet__panel')
  await button('Stäng').click()
  await button('Draft').click()
  await page.locator('.boss-draft-pack .card--interactive').first().click()
  await page.locator('.boss-draft-pack .card--interactive').last().click()
  await button('Byt senaste').waitFor()
  const boss = () => page.evaluate(() => localStorage.getItem('crd-boss-run-v1'))
  const run = await boss()
  await language('en')
  await language('sv')
  await back()
  assert.equal(await preferences.locator('select').isVisible(), false)
  await back()
  assert.equal(await preferences.count(), 0)
  assert.equal(await boss(), run)
  for (const viewport of sizes) {
    await page.setViewportSize(viewport)
    await check('boss', '.boss-shell')
  }
  await button('Absorbera').click()
  await language('en')
  await page.reload()
  await button('Open menu').waitFor()
  assert.equal(await page.locator('html').getAttribute('lang'), 'en')
  assert.deepEqual(errors, [])
  console.log(checks.length + ' rendered checks passed')
} catch (error) {
  await page.screenshot({ path: output + '/failure.png' })
  console.log(errors)
  throw error
} finally {
  await writeFile(output + '/language-checks.json', JSON.stringify({ errors, checks }, null, 2))
  await browser.close()
}
