import { renderDashboard } from './dashboard'
import { renderReport } from './report'
import type { RenderableSalesforceContent, RenderOptions } from './index.types'
import { applyThemeMode, resolveThemeMode } from './theme'

export type { RenderableSalesforceContent } from './index.types'

function showDashboardContainer(): void {
  const el = document.getElementById('dashboard-container')
  if (el) el.style.display = 'flex'
}

export function renderSalesforceContent(
  content: RenderableSalesforceContent
): void {
  const theme = resolveThemeMode(
    content.themeSetting,
    content.contentType === 'dashboard' ? content.results : null
  )
  applyThemeMode(theme, content.contentId)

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
