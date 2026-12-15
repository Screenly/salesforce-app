import '@screenly/edge-apps/test'
import { afterEach, beforeEach, describe, expect, mock, test } from 'bun:test'
import type { DashboardResults, ReportResult } from '../types'
import type { ThemeSetting } from './theme'

const renderDashboard = mock(() => {})
const renderReport = mock(() => {})
mock.module('./dashboard', () => ({ renderDashboard }))
mock.module('./report', () => ({ renderReport }))

const { renderSalesforceContent } = await import('./index')

const DASH = '01Z000000000001AAA'
const KEY = `salesforce-edge-app:v1:theme:${DASH}`

function darkDashboard(): DashboardResults {
  return {
    dashboardMetadata: {
      name: 'Dashboard',
      id: DASH,
      chartTheme: 'dark',
      components: [],
    },
    componentData: [],
  } as unknown as DashboardResults
}

function renderDashboardWith(themeSetting: ThemeSetting): void {
  renderSalesforceContent({
    contentType: 'dashboard',
    contentId: DASH,
    results: darkDashboard(),
    showLabels: false,
    themeSetting,
    locale: 'en-US',
    timeZone: 'UTC',
  })
}

let stored: Map<string, string>
let previous: unknown
const scope = globalThis as { localStorage?: unknown }

beforeEach(() => {
  stored = new Map()
  previous = scope.localStorage
  scope.localStorage = {
    getItem: (key: string) => stored.get(key) ?? null,
    setItem: (key: string, value: string) => void stored.set(key, value),
  }
})

afterEach(() => {
  scope.localStorage = previous
})

describe('renderSalesforceContent theme', () => {
  test('under Auto, shows and keeps the dashboard look', () => {
    renderDashboardWith('auto')
    expect(document.documentElement.dataset.theme).toBe('dark')
    expect(stored.get(KEY)).toBe('dark')
  })

  test('a forced look is shown, but the Auto look is what is kept', () => {
    renderDashboardWith('light')
    expect(document.documentElement.dataset.theme).toBe('light')
    expect(stored.get(KEY)).toBe('dark')
  })

  test('a report is light and keeps nothing', () => {
    renderSalesforceContent({
      contentType: 'report',
      contentId: '00O000000000001AAA',
      results: {} as ReportResult,
      showLabels: false,
      themeSetting: 'auto',
      locale: 'en-US',
      timeZone: 'UTC',
    })
    expect(document.documentElement.dataset.theme).toBe('light')
    expect(stored.size).toBe(0)
  })
})
