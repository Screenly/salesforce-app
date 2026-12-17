import '@screenly/edge-apps/test'
import { describe, expect, test } from 'bun:test'
import type { DashboardResults } from '../types'
import {
  applyThemeMode,
  DEFAULT_THEME_SETTING,
  readChartTheme,
  resolveThemeMode,
  resolveThemeSetting,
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
    const values = theme.help_text.properties.options.map(
      (option) => option.value
    )
    expect(values).toEqual(['auto', 'light', 'dark'])
    for (const value of values) {
      expect(resolveThemeSetting(value)).toBe(value)
    }
  })
})

describe('resolveThemeMode under auto', () => {
  test('reads chartTheme from the dashboard metadata', () => {
    expect(
      resolveThemeMode('auto', dashboardWith({ chartTheme: 'dark' }))
    ).toBe('dark')
    expect(
      resolveThemeMode('auto', dashboardWith({ chartTheme: 'light' }))
    ).toBe('light')
  })

  test('defaults to light when no theme is set or there is no dashboard', () => {
    expect(resolveThemeMode('auto', dashboardWith({}))).toBe('light')
    expect(resolveThemeMode('auto', dashboardWith({ chartTheme: null }))).toBe(
      'light'
    )
    expect(resolveThemeMode('auto', null)).toBe('light')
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

describe('readChartTheme', () => {
  test('reads the chart colours from the CSS variables', () => {
    const root = document.documentElement
    const colors: Record<string, string> = {
      '--text': '#101010',
      '--text-muted': '#202020',
      '--chart-grid': '#303030',
      '--surface': '#404040',
      '--data-label': '#505050',
      '--data-label-bg': 'transparent',
    }
    for (const [name, value] of Object.entries(colors)) {
      root.style.setProperty(name, value)
    }
    try {
      expect(readChartTheme()).toEqual({
        palette: expect.any(Array),
        text: '#101010',
        mutedText: '#202020',
        grid: '#303030',
        sliceBorder: '#404040',
        dataLabel: '#505050',
        dataLabelBackground: 'transparent',
      })
    } finally {
      for (const name of Object.keys(colors)) root.style.removeProperty(name)
    }
  })

  test('every chart colour is set by both looks in style.css', async () => {
    const css = await Bun.file(
      new URL('../css/style.css', import.meta.url)
    ).text()
    const block = (selector: string) =>
      css.slice(css.indexOf(selector), css.indexOf('}', css.indexOf(selector)))
    for (const selector of [
      ":root[data-theme='light'] {",
      ":root[data-theme='dark'] {",
    ]) {
      for (const name of [
        '--text:',
        '--text-muted:',
        '--chart-grid:',
        '--surface:',
        '--data-label:',
        '--data-label-bg:',
      ]) {
        expect([selector, block(selector).includes(name)]).toEqual([
          selector,
          true,
        ])
      }
    }
  })
})
