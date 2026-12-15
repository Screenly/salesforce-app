import { Chart, registerables, type ChartConfiguration } from 'chart.js'
import type {
  DashboardMetadataComponent,
  GaugeVisualizationProperties,
  ReportResult,
} from '../types'
import { buildNeedlePlugin } from './gauge.lib'
import { currentChartPixelRatio, resetChartContainer } from './chart.lib'
import { mountEmpty } from './empty'
import { CHART_THEMES, type ThemeMode } from './theme'

Chart.register(...registerables)

export function mountGauge(
  container: HTMLElement,
  componentId: string,
  reportResult: ReportResult,
  meta: DashboardMetadataComponent,
  showLabels: boolean = false,
  theme: ThemeMode = 'light'
): void {
  const value = Number(
    reportResult.factMap?.['T!T']?.aggregates?.[0]?.value ?? 0
  )
  const vizProps = meta.properties.visualizationProperties as
    GaugeVisualizationProperties | undefined
  const breaks = vizProps?.breakPoints?.[0]?.breaks ?? []

  if (breaks.length === 0) {
    mountEmpty(container)
    return
  }

  const min = breaks[0].lowerBound
  const max = breaks[breaks.length - 1].upperBound
  const percent = Math.max(0, Math.min(1, (value - min) / (max - min)))

  resetChartContainer(container)

  const canvas = document.createElement('canvas')
  canvas.id = `chart-${componentId}`
  container.appendChild(canvas)

  const needlePlugin = buildNeedlePlugin(
    componentId,
    min,
    max,
    breaks,
    percent,
    showLabels,
    CHART_THEMES[theme].gaugeNeedle
  )

  const gaugeConfig: ChartConfiguration<'doughnut'> = {
    type: 'doughnut',
    data: {
      datasets: [
        {
          data: breaks.map(
            (gaugeBreak) => gaugeBreak.upperBound - gaugeBreak.lowerBound
          ),
          backgroundColor: breaks.map((gaugeBreak) => `#${gaugeBreak.color}`),
          borderWidth: 0,
        },
      ],
    },
    options: {
      circumference: 180,
      rotation: -90,
      responsive: true,
      maintainAspectRatio: false,
      devicePixelRatio: currentChartPixelRatio(),
      cutout: '65%',
      plugins: {
        legend: { display: false },
        tooltip: { enabled: false },
        datalabels: { display: false },
      },
    },
    plugins: [needlePlugin],
  }
  new Chart(canvas, gaugeConfig)
}
