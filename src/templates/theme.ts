import type { DashboardResults } from '../types'
import type { ChartTheme, ThemeMode, ThemeSetting } from './theme.types'

// The values of the Theme setting in screenly.yml, and its default.
export const THEME_SETTINGS: readonly ThemeSetting[] = ['auto', 'light', 'dark']
export const DEFAULT_THEME_SETTING: ThemeSetting = 'auto'

// Default Salesforce Lightning dashboard chart palette.
const SALESFORCE_PALETTE = [
  '#3296ED',
  '#77B9F2',
  '#9D53F2',
  '#C398F5',
  '#26ABA4',
  '#4ED4CD',
  '#E3A51B',
  '#F4C55D',
  '#E1621C',
  '#F49756',
  '#D62E55',
  '#F27D9A',
]

export function resolveThemeSetting(value: string): ThemeSetting {
  const normalized = value.trim().toLowerCase()
  return (
    THEME_SETTINGS.find((setting) => setting === normalized) ??
    DEFAULT_THEME_SETTING
  )
}

export function salesforceThemeMode(
  results: DashboardResults | null | undefined
): ThemeMode {
  return results?.dashboardMetadata.chartTheme?.toLowerCase() === 'dark'
    ? 'dark'
    : 'light'
}

export function resolveThemeMode(
  setting: ThemeSetting,
  results?: DashboardResults | null
): ThemeMode {
  return setting === 'auto' ? salesforceThemeMode(results) : setting
}

export function applyThemeMode(theme: ThemeMode): void {
  document.documentElement.dataset.theme = theme
}

// Chart colours come from the CSS variables of the look applyThemeMode set,
// so canvases and the rest of the page share one definition in style.css.
export function readChartTheme(): ChartTheme {
  const style = getComputedStyle(document.documentElement)
  const color = (name: string) => style.getPropertyValue(name).trim()
  return {
    palette: SALESFORCE_PALETTE,
    text: color('--text'),
    mutedText: color('--text-muted'),
    grid: color('--chart-grid'),
    sliceBorder: color('--surface'),
    dataLabel: color('--data-label'),
    dataLabelBackground: color('--data-label-bg'),
  }
}
