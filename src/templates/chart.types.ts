export type ChartKind = 'bar' | 'horizontalBar' | 'line' | 'pie' | 'doughnut'

export type ChartData = {
  labels: string[]
  values: number[]
  total: number
}

export type LegendPosition = 'right' | 'bottom' | 'none'

export type AxisTitles = {
  value?: string
  category?: string
}

export type ChartOptions = {
  title: string
  showLabels: boolean
  showTotal?: boolean
  valueLabel?: string
  groupingLabel?: string
  legendPosition?: LegendPosition
}
