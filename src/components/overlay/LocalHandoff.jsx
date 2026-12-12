import { t } from '../../i18n.js'
import { SvgIcon } from '../ui/GameIcon'

export default function LocalHandoff({ name, onReveal }) {
  return <div className="local-handoff">
    <button type="button" className="local-handoff__reveal ui-button"
      aria-label={t('Reveal {0}’s hand', name)} title={t('Pass the device or look away, then reveal')}
      onClick={onReveal}>
      <SvgIcon name="eye" />
      <span>{t('{0}’s turn', name)}</span>
    </button>
  </div>
}
