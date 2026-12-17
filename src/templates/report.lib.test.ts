import '@screenly/edge-apps/test'
import { describe, expect, test } from 'bun:test'
import type { ReportResult } from '../types'
import { mapChartType } from './chart.lib'
import { getReportChartType } from './report.lib'

function reportWithChart(chart: unknown): ReportResult {
  return {
    reportMetadata: { chart },
  } as unknown as ReportResult
}

describe('getReportChartType', () => {
  test('reads the chart object Salesforce returns', () => {
    expect(getReportChartType(reportWithChart({ chartType: 'Line' }))).toBe(
      'Line'
    )
  })

  test('reads the first chart with a type when given an array', () => {
    expect(
      getReportChartType(
        reportWithChart([{ chartType: null }, { chartType: 'Donut' }])
      )
    ).toBe('Donut')
  })

  test('is null when the report has no chart', () => {
    expect(getReportChartType(reportWithChart(null))).toBeNull()
    expect(getReportChartType(reportWithChart([]))).toBeNull()
    expect(getReportChartType(reportWithChart({ chartType: ' ' }))).toBeNull()
    expect(getReportChartType({} as ReportResult)).toBeNull()
  })

  test('keeps the report chart type instead of falling back to column', () => {
    for (const chart of [{ chartType: 'Line' }, [{ chartType: 'Line' }]]) {
      const type = getReportChartType(reportWithChart(chart)) ?? 'Column'
      expect(mapChartType(type)).toBe(mapChartType('Line'))
    }
    expect(mapChartType('Line')).not.toBe(mapChartType('Column'))
  })
})

describe('report chart types', () => {
  test('draw each Salesforce report chart family as its own kind', () => {
    const cases: [string, string][] = [
      ['VerticalColumn', 'bar'],
      ['VerticalColumnGrouped', 'bar'],
      ['VerticalColumnStacked', 'bar'],
      ['VerticalColumnStacked100', 'bar'],
      ['VerticalColumnLine', 'bar'],
      ['HorizontalBar', 'horizontalBar'],
      ['HorizontalBarGrouped', 'horizontalBar'],
      ['HorizontalBarStacked', 'horizontalBar'],
      ['HorizontalBarStacked100', 'horizontalBar'],
      ['Line', 'line'],
      ['LineCumulative', 'line'],
      ['LineGrouped', 'line'],
      ['LineGroupedCumulative', 'line'],
      ['Pie', 'pie'],
      ['Donut', 'doughnut'],
    ]
    for (const [chartType, kind] of cases) {
      const type = getReportChartType(reportWithChart({ chartType }))
      expect([chartType, mapChartType(type ?? 'Column')]).toEqual([
        chartType,
        kind,
      ])
    }
  })

  test('keep the dashboard names and draw unknown types as columns', () => {
    expect(mapChartType('Column')).toBe('bar')
    expect(mapChartType('Bar')).toBe('horizontalBar')
    expect(mapChartType(' line ')).toBe('line')
    expect(mapChartType('Funnel')).toBe('bar')
    expect(mapChartType('Scatter')).toBe('bar')
  })
})
