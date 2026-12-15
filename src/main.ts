import './css/style.css'
import '@screenly/edge-apps/components'
import {
  getSettingWithDefault,
  setupErrorHandling,
  signalReady,
} from '@screenly/edge-apps'
import { setupSentry } from '@screenly/edge-apps/utils'
import { applyStartupTheme, refresh } from './content'
import { rescaleCharts } from './templates/chart'

// <auto-scaler> fires this when the screen size changes its scale.
document.addEventListener('scalechange', rescaleCharts)

// Runs before the page is first painted, so the screen starts in the right
// look instead of switching once Salesforce answers.
applyStartupTheme()

setupSentry('salesforce', {
  salesforce: { content_id: screenly.settings.content_id },
})

document.addEventListener('DOMContentLoaded', async () => {
  setupErrorHandling()

  const refreshInterval = getSettingWithDefault<number>('refresh_interval', 300)

  await refresh()

  signalReady()

  setInterval(refresh, refreshInterval * 1000)
})
