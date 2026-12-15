import { Chart, registerables, type ArcElement, type Plugin } from 'chart.js'
import ChartDataLabels from 'chartjs-plugin-datalabels'
import type { ReportResult } from '../types'
import {
  buildDatalabelsConfig,
  buildDatasetStyle,
  buildLegendConfig,
  buildScalesConfig,
  currentChartPixelRatio,
  extractChartData,
  fitLegendPosition,
  isCircularChart,
  isCompactChart,
  type LegendPosition,
  resetChartContainer,
} from './chart.lib'
import type { ChartKind } from './chart.types'
import { mountEmpty } from './empty'
import { CHART_THEMES, type ChartTheme, type ThemeMode } from './theme'

Chart.register(...registerables, ChartDataLabels)

Chart.defaults.animation = false
Chart.defaults.font.size = 14

// Redraws every chart and gauge at the pixel ratio for the current scale,
// when the screen size, and so the app's scale, changes.
export function rescaleCharts(): void {
  const ratio = currentChartPixelRatio()
  for (const chart of Object.values(Chart.instances)) {
    if (chart.options.devicePixelRatio === ratio) continue
    chart.options.devicePixelRatio = ratio
    chart.resize()
  }
}

function useDocumentFont(): void {
  const family = getComputedStyle(document.body).fontFamily
  if (family) Chart.defaults.font.family = family
}

export type ChartOptions = {
  title: string
  theme: ThemeMode
  showLabels: boolean
  // Draw the grand total in the middle of a donut, as Salesforce does.
  showTotal?: boolean
  // Measured value, e.g. "Record Count".
  valueLabel?: string
  // Grouping, e.g. "Status".
  groupingLabel?: string
  legendPosition?: LegendPosition
}

function centerTotalPlugin(total: number, color: string): Plugin<'doughnut'> {
  return {
    id: 'centerTotal',
    afterDraw(chart) {
      const arc = chart.getDatasetMeta(0).data[0] as ArcElement | undefined
      if (!arc || arc.innerRadius <= 0) return
      const { ctx } = chart
      const text = total.toLocaleString()
      const font = (size: number) => `${size}px ${Chart.defaults.font.family}`
      // Start from 42% of the hole radius, then shrink so the text stays
      // within 80% of the hole's width, however long the number is.
      const maxWidth = arc.innerRadius * 2 * 0.8
      let fontSize = Math.max(14, Math.round(arc.innerRadius * 0.42))
      ctx.save()
      ctx.font = font(fontSize)
      const textWidth = ctx.measureText(text).width
      if (textWidth > maxWidth) {
        fontSize = Math.floor((fontSize * maxWidth) / textWidth)
        ctx.font = font(fontSize)
      }
      if (fontSize < 8) {
        ctx.restore()
        return
      }
      ctx.fillStyle = color
      ctx.textAlign = 'center'
      ctx.textBaseline = 'middle'
      ctx.fillText(text, arc.x, arc.y)
      ctx.restore()
    },
  }
}

function buildPluginOptions(
  chartKind: ChartKind,
  theme: ChartTheme,
  options: ChartOptions,
  compact: boolean
) {
  return {
    title: {
      display: isCircularChart(chartKind) && Boolean(options.valueLabel),
      text: options.valueLabel ?? '',
      color: theme.text,
      font: { size: 14, weight: 'normal' as const },
    },
    legend: buildLegendConfig(
      chartKind,
      theme,
      options.groupingLabel,
      fitLegendPosition(options.legendPosition ?? 'right', compact)
    ),
    datalabels: options.showLabels
      ? buildDatalabelsConfig(chartKind, theme)
      : { display: false },
  }
}

export function mountChart(
  container: HTMLElement,
  componentId: string,
  reportResult: ReportResult,
  chartKind: ChartKind,
  options: ChartOptions
): void {
  const { labels, values, total } = extractChartData(reportResult)

  if (labels.length === 0) {
    mountEmpty(container)
    return
  }

  const theme = CHART_THEMES[options.theme]
  const isHorizontalBar = chartKind === 'horizontalBar'
  // A narrow chart (portrait screen, small card) moves its legend below and
  // drops its axis titles, so category labels keep their room.
  const compact = isCompactChart(container.clientWidth)

  resetChartContainer(container)
  useDocumentFont()

  const canvas = document.createElement('canvas')
  canvas.id = `chart-${componentId}`
  container.appendChild(canvas)

  const plugins =
    chartKind === 'doughnut' && options.showTotal
      ? [centerTotalPlugin(total, theme.text) as Plugin]
      : []

  new Chart(canvas, {
    type: isHorizontalBar ? 'bar' : chartKind,
    data: {
      labels,
      datasets: [
        {
          label: options.valueLabel ?? options.title,
          data: values,
          ...buildDatasetStyle(chartKind, theme),
        },
      ],
    },
    options: {
      indexAxis: isHorizontalBar ? 'y' : 'x',
      responsive: true,
      maintainAspectRatio: false,
      devicePixelRatio: currentChartPixelRatio(),
      // Room for value labels above and beside the outermost points.
      layout: {
        padding: chartKind === 'line' ? { top: 24, right: 32, left: 16 } : 0,
      },
      plugins: buildPluginOptions(chartKind, theme, options, compact),
      scales: buildScalesConfig(
        chartKind,
        theme,
        compact
          ? {}
          : { value: options.valueLabel, category: options.groupingLabel }
      ),
    },
    plugins,
  })
}
