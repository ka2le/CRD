import { t } from '../../i18n.js'

// The device changes hands: a band across the covered cards says whose turn it is.
// The whole band reveals, and so does the button in the confirm place.
export default function LocalHandoff({ name, onReveal }) {
  return <div className="local-handoff">
    <button type="button" className="local-handoff__reveal" aria-label={t('Reveal {0}’s hand', name)} onClick={onReveal}>
      <strong>{t('{0}’s turn', name)}</strong>
      <span>{t('Pass the device or look away, then reveal')}</span>
    </button>
  </div>
}
