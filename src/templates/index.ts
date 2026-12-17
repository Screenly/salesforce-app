import { renderDashboard } from './dashboard'
import { renderReport } from './report'
import type { RenderableSalesforceContent } from './index.types'
import { applyThemeMode, resolveThemeMode } from './theme'

export type { RenderableSalesforceContent } from './index.types'

function showDashboardContainer(): void {
  const el = document.getElementById('dashboard-container')
  if (el) el.style.display = 'flex'
}

export function renderSalesforceContent(
  content: RenderableSalesforceContent
): void {
  const dashboard = content.contentType === 'dashboard' ? content.results : null
  // Applied before any card is drawn: charts read their colours from it.
  applyThemeMode(resolveThemeMode(content.themeSetting, dashboard))

  // Shown before the cards are drawn, so each chart is laid out at its real
  // width (a hidden container measures 0) and picks its layout from it.
  showDashboardContainer()

  if (content.contentType === 'dashboard') {
    renderDashboard(content.results, content)
  } else {
    renderReport(content.contentId, content.results, content)
  }
}
