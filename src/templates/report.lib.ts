import { createRef } from 'lit-html/directives/ref.js'
import type { DashboardMetadataComponent, ReportResult } from '../types'
import type { Card } from './card.types'
import { mountChart } from './chart'
import { getAggregateLabel, getGroupingLabel, mapChartType } from './chart.lib'
import type { ChartKind } from './chart.types'
import { mountEmpty } from './empty'
import type { RenderOptions } from './index.types'
import { mountStat } from './stat'
import { mountTable } from './table'

function hasReportDetailRows(reportResult: ReportResult): boolean {
  const rows = Object.values(reportResult.factMap ?? {}).flatMap(
    (entry) => entry.rows ?? []
  )
  const detailColumns = reportResult.reportMetadata?.detailColumns ?? []

  return (
    (reportResult.hasDetailRows ?? true) &&
    rows.length > 0 &&
    detailColumns.length > 0
  )
}

function hasGroupedReportData(reportResult: ReportResult): boolean {
  const groupings = reportResult.groupingsDown?.groupings ?? []
  const keys = Object.keys(reportResult.factMap ?? {})

  return groupings.length > 0 && keys.some((key) => key !== 'T!T')
}

// The chart type set on the report in Salesforce, or null when it has none.
// Reads the chart object Salesforce documents, or the first entry with a type
// when the chart comes as an array.
export function getReportChartType(reportResult: ReportResult): string | null {
  const chart = reportResult.reportMetadata?.chart
  const charts = Array.isArray(chart) ? chart : [chart]
  const chartType = charts.find((entry) => entry?.chartType?.trim())?.chartType

  return chartType?.trim() || null
}

export function reportChartCard(
  contentId: string,
  reportResult: ReportResult,
  reportName: string,
  chartKind: ChartKind,
  options: RenderOptions
): Card | null {
  if (!hasGroupedReportData(reportResult)) return null

  return {
    title: reportName,
    cardClassName: 'report-chart-card',
    containerClassName: 'report-chart-container',
    gridStyle: 'grid-column: 1 / span 12',
    contentRef: createRef<HTMLDivElement>(),
    draw: (container) =>
      mountChart(container, contentId, reportResult, chartKind, {
        title: reportName,
        theme: options.theme,
        showLabels: options.showLabels,
        showTotal: true,
        valueLabel: getAggregateLabel(reportResult),
        groupingLabel: getGroupingLabel(reportResult),
      }),
  }
}

export function reportTableCard(
  contentId: string,
  reportResult: ReportResult,
  reportName: string
): Card | null {
  if (!hasReportDetailRows(reportResult)) return null

  const meta: DashboardMetadataComponent = {
    id: contentId,
    header: reportName,
    title: reportName,
    reportId: contentId,
    type: 'Report',
    properties: {
      visualizationType: 'FlexTable',
      visualizationProperties: {},
      aggregates: [],
      groupings: null,
    },
  }

  return {
    title: `${reportName} Details`,
    cardClassName: 'report-table-card',
    gridStyle: 'grid-column: 1 / span 12',
    contentRef: createRef<HTMLDivElement>(),
    draw: (container) => mountTable(container, meta, reportResult),
  }
}

export function reportFallbackCard(
  reportName: string,
  aggregateLabel: string,
  aggregateValue: number | null
): Card {
  if (aggregateValue !== null) {
    return {
      title: reportName,
      cardClassName: 'report-stat-card',
      gridStyle: 'grid-column: 1 / span 12',
      contentRef: createRef<HTMLDivElement>(),
      draw: (container) =>
        mountStat(container, aggregateLabel, String(aggregateValue)),
    }
  }

  return {
    title: reportName,
    gridStyle: 'grid-column: 1 / span 12',
    contentRef: createRef<HTMLDivElement>(),
    draw: (container) => mountEmpty(container),
  }
}

export function buildReportCards(
  contentId: string,
  reportResult: ReportResult,
  reportName: string,
  options: RenderOptions
): Card[] {
  const cards = [
    reportChartCard(
      contentId,
      reportResult,
      reportName,
      mapChartType(getReportChartType(reportResult) ?? 'Column'),
      options
    ),
    reportTableCard(contentId, reportResult, reportName),
  ].filter((card): card is Card => card !== null)

  if (cards.length > 0) return cards

  const aggregateLabel =
    reportResult.factMap?.['T!T']?.aggregates?.[0]?.label ??
    reportResult.reportMetadata?.aggregates?.[0] ??
    'Value'
  const aggregateValue =
    reportResult.factMap?.['T!T']?.aggregates?.[0]?.value ?? null

  return [reportFallbackCard(reportName, aggregateLabel, aggregateValue)]
}
