import '@screenly/edge-apps/test'
import { describe, expect, test } from 'bun:test'
import type { DashboardResults } from '../types'
import {
  applyThemeMode,
  resolveThemeMode,
  resolveThemeSetting,
  salesforceThemeMode,
} from './theme'

function dashboardWith(metadata: Record<string, unknown>): DashboardResults {
  return {
    dashboardMetadata: {
      name: 'Dashboard',
      id: '01Z',
      components: [],
      ...metadata,
    },
    componentData: [],
  } as DashboardResults
}

describe('resolveThemeSetting', () => {
  test('accepts light and dark in any case', () => {
    expect(resolveThemeSetting('light')).toBe('light')
    expect(resolveThemeSetting(' DARK ')).toBe('dark')
  })

  test('falls back to auto for anything else', () => {
    expect(resolveThemeSetting('auto')).toBe('auto')
    expect(resolveThemeSetting('salesforce')).toBe('auto')
    expect(resolveThemeSetting('')).toBe('auto')
    expect(resolveThemeSetting('purple')).toBe('auto')
    expect(resolveThemeSetting(undefined)).toBe('auto')
  })
})

describe('salesforceThemeMode', () => {
  test('reads chartTheme from the dashboard metadata', () => {
    expect(salesforceThemeMode(dashboardWith({ chartTheme: 'dark' }))).toBe(
      'dark'
    )
    expect(salesforceThemeMode(dashboardWith({ chartTheme: 'light' }))).toBe(
      'light'
    )
  })

  test('defaults to light when no theme is set or there is no dashboard', () => {
    expect(salesforceThemeMode(dashboardWith({}))).toBe('light')
    expect(salesforceThemeMode(dashboardWith({ chartTheme: null }))).toBe(
      'light'
    )
    expect(salesforceThemeMode(null)).toBe('light')
  })
})

describe('resolveThemeMode', () => {
  const darkDashboard = dashboardWith({ chartTheme: 'dark' })

  test('follows the dashboard for the auto setting', () => {
    expect(resolveThemeMode('auto', darkDashboard)).toBe('dark')
    expect(resolveThemeMode('auto', null)).toBe('light')
  })

  test('light and dark override the dashboard', () => {
    expect(resolveThemeMode('light', darkDashboard)).toBe('light')
    expect(resolveThemeMode('dark', dashboardWith({}))).toBe('dark')
  })
})

describe('applyThemeMode', () => {
  test('sets data-theme on the document element', () => {
    applyThemeMode('dark')
    expect(document.documentElement.dataset.theme).toBe('dark')
    applyThemeMode('light')
    expect(document.documentElement.dataset.theme).toBe('light')
  })
})
