import '@screenly/edge-apps/test'
import { describe, expect, test } from 'bun:test'
import type { DashboardResults } from '../types'
import {
  applyThemeMode,
  DEFAULT_THEME_SETTING,
  resolveThemeMode,
  resolveThemeSetting,
  salesforceThemeMode,
  THEME_SETTINGS,
  THEME_STORAGE_PREFIX,
  themeStorageKey,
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
  test('accepts each value of the setting, in any case', () => {
    expect(resolveThemeSetting('auto')).toBe('auto')
    expect(resolveThemeSetting('light')).toBe('light')
    expect(resolveThemeSetting(' DARK ')).toBe('dark')
  })

  test('uses the default, auto, when the setting is unset or unrecognised', () => {
    expect(DEFAULT_THEME_SETTING).toBe('auto')
    expect(resolveThemeSetting(undefined)).toBe('auto')
    expect(resolveThemeSetting('')).toBe('auto')
    expect(resolveThemeSetting('purple')).toBe('auto')
  })

  test('matches the options and default in screenly.yml', async () => {
    const manifest = Bun.YAML.parse(
      await Bun.file(new URL('../../screenly.yml', import.meta.url)).text()
    ) as {
      settings: {
        theme: {
          default_value: string
          help_text: { properties: { options: { value: string }[] } }
        }
      }
    }
    const theme = manifest.settings.theme
    expect(theme.default_value).toBe(DEFAULT_THEME_SETTING)
    expect(
      theme.help_text.properties.options.map((option) => option.value)
    ).toEqual([...THEME_SETTINGS])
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

  test('stores the look per dashboard or report for the next start', () => {
    const stored = new Map<string, string>()
    const storage = {
      getItem: (key: string) => stored.get(key) ?? null,
      setItem: (key: string, value: string) => void stored.set(key, value),
    }
    const scope = globalThis as { localStorage?: unknown }
    const previous = scope.localStorage
    scope.localStorage = storage
    try {
      applyThemeMode('dark', ' 01Z000000000001AAA ')
      applyThemeMode('light', '00O000000000001AAA')
      applyThemeMode('dark')
      expect(stored.get(themeStorageKey('01Z000000000001AAA'))).toBe('dark')
      expect(
        stored.get('salesforce-edge-app:v1:theme:00O000000000001AAA')
      ).toBe('light')
      expect(stored.size).toBe(2)
    } finally {
      scope.localStorage = previous
    }
  })

  test('still sets the look when storage is unavailable', () => {
    const scope = globalThis as { localStorage?: unknown }
    const previous = scope.localStorage
    scope.localStorage = undefined
    try {
      applyThemeMode('dark', '01Z000000000001AAA')
      expect(document.documentElement.dataset.theme).toBe('dark')
    } finally {
      scope.localStorage = previous
    }
  })

  test('index.html reads the same storage key before the first paint', async () => {
    const html = await Bun.file(
      new URL('../../index.html', import.meta.url)
    ).text()
    expect(html).toContain(`'${THEME_STORAGE_PREFIX}' + contentId`)
  })
})
