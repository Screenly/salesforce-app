import '@screenly/edge-apps/test'
import { beforeEach, describe, expect, mock, test } from 'bun:test'
import type { DashboardResults, ReportResult } from '../types'
import type { ThemeSetting } from './theme.types'

const renderDashboard = mock(() => {})
const renderReport = mock(() => {})
mock.module('./dashboard', () => ({ renderDashboard }))
mock.module('./report', () => ({ renderReport }))

const { renderSalesforceContent } = await import('./index')

const SHARED = { showLabels: true, locale: 'de-DE', timeZone: 'Europe/Berlin' }

function darkDashboard(): DashboardResults {
  return {
    dashboardMetadata: {
      name: 'Dashboard',
      id: '01Z000000000001AAA',
      chartTheme: 'dark',
      components: [],
    },
    componentData: [],
  }
}

function renderDashboardWith(themeSetting: ThemeSetting): void {
  renderSalesforceContent({
    ...SHARED,
    contentType: 'dashboard',
    contentId: '01Z000000000001AAA',
    results: darkDashboard(),
    themeSetting,
  })
}

beforeEach(() => {
  renderDashboard.mockClear()
  renderReport.mockClear()
})

describe('renderSalesforceContent', () => {
  test('under Auto, shows the dashboard in its own look', () => {
    renderDashboardWith('auto')
    expect(document.documentElement.dataset.theme).toBe('dark')
  })

  test('a Light or Dark setting overrides the dashboard look', () => {
    renderDashboardWith('light')
    expect(document.documentElement.dataset.theme).toBe('light')
  })

  test('a report is light under Auto', () => {
    renderSalesforceContent({
      ...SHARED,
      contentType: 'report',
      contentId: '00O000000000001AAA',
      results: {} as ReportResult,
      themeSetting: 'auto',
    })
    expect(document.documentElement.dataset.theme).toBe('light')
  })

  test('passes the shared render options to the dashboard', () => {
    renderDashboardWith('auto')
    const calls = renderDashboard.mock.calls as unknown as unknown[][]
    expect(calls[0][1]).toMatchObject(SHARED)
  })
})
