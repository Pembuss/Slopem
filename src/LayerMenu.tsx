import { useState } from 'react'
import { useLang, type Key } from './i18n'
import { LAYER_KEYS, setLayerPref, useLayerPrefs } from './layerPrefs'

const LABEL: Record<string, Key> = { roads: 'layRoads', trails: 'layTrails', green: 'layGreen', water: 'layWater', labels: 'layLabels' }

/** Round button on the map that opens a small panel with layer switches (remembered). */
export function LayerMenu() {
  const { t } = useLang()
  const prefs = useLayerPrefs()
  const [open, setOpen] = useState(false)
  return (
    <div className="layer-menu">
      <button className="layer-btn" aria-label={t('layers')} aria-expanded={open} onClick={() => setOpen(!open)}>
        <svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
          <path d="M12 3 3 8l9 5 9-5-9-5zM3 13l9 5 9-5M3 17.5l9 5 9-5" />
        </svg>
      </button>
      {open && (
        <div className="layer-panel" role="group" aria-label={t('layers')}>
          {LAYER_KEYS.map((k) => (
            <label key={k} className="switch">
              <span>{t(LABEL[k])}</span>
              <input type="checkbox" checked={prefs[k]} onChange={(e) => setLayerPref(k, e.target.checked)} />
            </label>
          ))}
        </div>
      )}
    </div>
  )
}
