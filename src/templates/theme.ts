import type { DashboardResults } from '../types'

// The values of the Theme setting in screenly.yml, and its default.
export const THEME_SETTINGS = ['auto', 'light', 'dark'] as const
export type ThemeSetting = (typeof THEME_SETTINGS)[number]
export const DEFAULT_THEME_SETTING: ThemeSetting = 'auto'
export type ThemeMode = 'light' | 'dark'

export type ChartTheme = {
  palette: string[]
  text: string
  mutedText: string
  grid: string
  sliceBorder: string
  dataLabel: string
  dataLabelBackground?: string
  gaugeNeedle: string
}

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

export const CHART_THEMES: Record<ThemeMode, ChartTheme> = {
  light: {
    palette: SALESFORCE_PALETTE,
    text: '#181818',
    mutedText: '#444444',
    grid: '#e5e5e5',
    sliceBorder: '#ffffff',
    dataLabel: '#181818',
    gaugeNeedle: '#181818',
  },
  dark: {
    palette: SALESFORCE_PALETTE,
    text: '#f2f2f3',
    mutedText: '#c9c9cb',
    grid: '#ffffff22',
    sliceBorder: '#1a1a1a',
    dataLabel: '#ffffff',
    dataLabelBackground: 'rgba(0,0,0,0.55)',
    gaugeNeedle: '#ffffff',
  },
}

function isThemeSetting(value: string): value is ThemeSetting {
  return (THEME_SETTINGS as readonly string[]).includes(value)
}

// Accepts the setting's own values only. An unset or unrecognised value uses
// the default, as the manifest does for a setting nobody has changed.
export function resolveThemeSetting(value: unknown): ThemeSetting {
  const normalized = typeof value === 'string' ? value.trim().toLowerCase() : ''
  return isThemeSetting(normalized) ? normalized : DEFAULT_THEME_SETTING
}

// The light or dark look the customer designed the dashboard with, which the
// Reports and Dashboards REST API returns as dashboardMetadata.chartTheme.
// Reports have no theme and Salesforce shows them light, as it does a
// dashboard without one.
export function salesforceThemeMode(
  results: DashboardResults | null | undefined
): ThemeMode {
  const chartTheme = results?.dashboardMetadata?.chartTheme
  return typeof chartTheme === 'string' && chartTheme.toLowerCase() === 'dark'
    ? 'dark'
    : 'light'
}

export function resolveThemeMode(
  setting: ThemeSetting,
  results?: DashboardResults | null
): ThemeMode {
  return setting === 'auto' ? salesforceThemeMode(results) : setting
}

// Under Auto, a dashboard's designed look is kept under this prefix and its
// content ID, so the inline script in index.html can set it before the first
// paint on the next start. Only the Auto look is kept, never a forced Light or
// Dark, and only for dashboards (reports always start light), so a screen
// switched back to Auto starts in the dashboard's own look. Keep the prefix
// in step with index.html.
export const THEME_STORAGE_PREFIX = 'salesforce-edge-app:v1:theme:'

export function themeStorageKey(contentId: string): string {
  return `${THEME_STORAGE_PREFIX}${contentId.trim()}`
}

// The look last shown for this content, if this screen stored one.
export function storedThemeMode(contentId: string): ThemeMode | undefined {
  if (!contentId.trim()) return undefined
  try {
    const stored = localStorage.getItem(themeStorageKey(contentId))
    return stored === 'light' || stored === 'dark' ? stored : undefined
  } catch {
    return undefined
  }
}

// Keeps the look Auto shows for this dashboard, for the next start.
export function rememberAutoThemeMode(
  contentId: string,
  theme: ThemeMode
): void {
  if (!contentId.trim()) return
  try {
    localStorage.setItem(themeStorageKey(contentId), theme)
  } catch {
    // Storage can be unavailable; the look is then set once the app runs.
  }
}

export function applyThemeMode(theme: ThemeMode): void {
  document.documentElement.dataset.theme = theme
}
