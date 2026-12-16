import type { DashboardResults, ReportResult } from '../types'
import type { ThemeSetting } from './theme.types'

export type RenderOptions = {
  showLabels: boolean
  locale: string
  timeZone: string
}

export type RenderableSalesforceContent = RenderOptions & {
  contentId: string
  themeSetting: ThemeSetting
} & (
    | { contentType: 'dashboard'; results: DashboardResults }
    | { contentType: 'report'; results: ReportResult }
  )
