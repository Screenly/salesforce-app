import { renderDashboard } from './dashboard'
import { renderReport } from './report'
import type { RenderableSalesforceContent, RenderOptions } from './index.types'
import {
  applyThemeMode,
  rememberAutoThemeMode,
  resolveThemeMode,
} from './theme'

export type { RenderableSalesforceContent } from './index.types'

function showDashboardContainer(): void {
  const el = document.getElementById('dashboard-container')
  if (el) el.style.display = 'flex'
}

export function renderSalesforceContent(
  content: RenderableSalesforceContent
): void {
  const dashboard = content.contentType === 'dashboard' ? content.results : null
  const theme = resolveThemeMode(content.themeSetting, dashboard)
  applyThemeMode(theme)
  // Kept whatever the Theme setting is, so Auto can start in it next time.
  if (dashboard) {
    rememberAutoThemeMode(
      content.contentId,
      resolveThemeMode('auto', dashboard)
    )
  }

  const options: RenderOptions = {
    showLabels: content.showLabels,
    theme,
    locale: content.locale,
    timeZone: content.timeZone,
  }

  // Shown before the cards are drawn, so each chart is laid out at its real
  // width (a hidden container measures 0) and picks its layout from it.
  // Nothing is painted until rendering finishes, so no half-drawn state shows.
  showDashboardContainer()

  if (content.contentType === 'dashboard') {
    renderDashboard(content.results, options)
  } else {
    renderReport(content.contentId, content.results, options)
  }
}
