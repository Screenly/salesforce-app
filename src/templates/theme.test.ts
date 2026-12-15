import '@screenly/edge-apps/test'
import { describe, expect, test } from 'bun:test'
import type { DashboardResults } from '../types'
import {
  applyThemeMode,
  rememberAutoThemeMode,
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

  test('only sets the look; nothing is stored', () => {
    withStorage((stored) => {
      applyThemeMode('dark')
      expect(document.documentElement.dataset.theme).toBe('dark')
      expect(stored.size).toBe(0)
    })
  })
})

// A Map-backed localStorage for the duration of fn.
function withStorage(fn: (stored: Map<string, string>) => void): void {
  const stored = new Map<string, string>()
  const scope = globalThis as { localStorage?: unknown }
  const previous = scope.localStorage
  scope.localStorage = {
    getItem: (key: string) => stored.get(key) ?? null,
    setItem: (key: string, value: string) => void stored.set(key, value),
  }
  try {
    fn(stored)
  } finally {
    scope.localStorage = previous
  }
}

describe('rememberAutoThemeMode', () => {
  test('keeps the Auto look per dashboard', () => {
    withStorage((stored) => {
      rememberAutoThemeMode(' 01Z000000000001AAA ', 'dark')
      rememberAutoThemeMode('01Z000000000002AAA', 'light')
      rememberAutoThemeMode('  ', 'dark')
      expect(stored.get(themeStorageKey('01Z000000000001AAA'))).toBe('dark')
      expect(
        stored.get('salesforce-edge-app:v1:theme:01Z000000000002AAA')
      ).toBe('light')
      expect(stored.size).toBe(2)
    })
  })

  test('does nothing when storage is unavailable', () => {
    const scope = globalThis as { localStorage?: unknown }
    const previous = scope.localStorage
    scope.localStorage = undefined
    try {
      expect(() =>
        rememberAutoThemeMode('01Z000000000001AAA', 'dark')
      ).not.toThrow()
    } finally {
      scope.localStorage = previous
    }
  })
})

// Runs the inline script from index.html, as the browser does before the
// first paint, and returns the look it set.
async function inlineStartTheme(
  settings: Record<string, string>,
  stored: Record<string, string>
): Promise<string | undefined> {
  const html = await Bun.file(
    new URL('../../index.html', import.meta.url)
  ).text()
  const script = html.match(/<script>([\s\S]*?)<\/script>/)?.[1]
  expect(script).toBeDefined()
  // The script reads window.screenly and the global screenly; the test DOM
  // keeps window apart from globalThis, so both are set.
  const scope = globalThis as { screenly?: unknown; localStorage?: unknown }
  const win = window as unknown as { screenly?: unknown }
  const previous = [scope.screenly, win.screenly, scope.localStorage] as const
  scope.screenly = win.screenly = { settings }
  scope.localStorage = { getItem: (key: string) => stored[key] ?? null }
  document.documentElement.dataset.theme = 'light'
  try {
    new Function(script ?? '')()
    return document.documentElement.dataset.theme
  } finally {
    ;[scope.screenly, win.screenly, scope.localStorage] = previous
  }
}

describe('index.html start-up script', () => {
  const DASH = '01Z000000000001AAA'
  const REPORT = '00O000000000001AAA'
  const darkStored = { [`${THEME_STORAGE_PREFIX}${DASH}`]: 'dark' }

  test('uses the Theme setting when it is Light or Dark', async () => {
    expect(
      await inlineStartTheme({ theme: 'dark', content_id: REPORT }, {})
    ).toBe('dark')
    expect(
      await inlineStartTheme({ theme: ' Light ', content_id: DASH }, darkStored)
    ).toBe('light')
  })

  test('under Auto, uses the look stored for this dashboard', async () => {
    expect(
      await inlineStartTheme({ theme: 'auto', content_id: DASH }, darkStored)
    ).toBe('dark')
    expect(await inlineStartTheme({ content_id: DASH }, darkStored)).toBe(
      'dark'
    )
  })

  test('under Auto, starts a report light whatever is stored', async () => {
    const stored = { [`${THEME_STORAGE_PREFIX}${REPORT}`]: 'dark' }
    expect(
      await inlineStartTheme({ theme: 'auto', content_id: REPORT }, stored)
    ).toBe('light')
  })

  test('under Auto, keeps the default for a dashboard never shown', async () => {
    expect(
      await inlineStartTheme(
        { theme: 'auto', content_id: '01Z000000000002AAA' },
        darkStored
      )
    ).toBe('light')
  })
})
