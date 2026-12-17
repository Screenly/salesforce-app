import '@screenly/edge-apps/test'
import { describe, expect, test } from 'bun:test'
import type { ReportResult } from '../types'
import {
  buildLegendConfig,
  chartPixelRatio,
  extractChartData,
  fitLegendPosition,
  getAggregateLabel,
  getGroupingLabel,
  isCompactChart,
  MAX_CHART_PIXEL_RATIO,
  parseLegendPosition,
} from './chart.lib'
import type { ChartTheme } from './theme.types'

const REPORT: ReportResult = {
  factMap: {
    '0!T': { aggregates: [{ label: '3', value: 3 }] },
    '1!T': { aggregates: [{ label: '5', value: 5 }] },
    'T!T': { aggregates: [{ label: '8', value: 8 }] },
  },
  groupingsDown: {
    groupings: [
      { key: '0', label: 'New' },
      { key: '1', label: 'Closed' },
    ],
  },
  reportExtendedMetadata: {
    aggregateColumnInfo: {
      RowCount: { label: 'Record Count', dataType: 'int' },
      's!AMOUNT': { label: 'Sum of Amount', dataType: 'currency' },
    },
    groupingColumnInfo: {
      STATUS: { label: 'Status' },
      OWNER: { label: 'Owner' },
    },
  },
  reportMetadata: {
    aggregates: ['RowCount'],
    groupingsDown: [{ name: 'STATUS' }],
  },
}

describe('extractChartData', () => {
  test('uses the grand total from T!T', () => {
    expect(extractChartData(REPORT)).toEqual({
      labels: ['New', 'Closed'],
      values: [3, 5],
      total: 8,
    })
  })

  test('sums the values when there is no grand total', () => {
    const { 'T!T': _total, ...factMap } = REPORT.factMap
    expect(extractChartData({ ...REPORT, factMap }).total).toBe(8)
  })
})

describe('getGroupingLabel', () => {
  test('prefers the grouping named by the dashboard component', () => {
    expect(getGroupingLabel(REPORT, 'OWNER')).toBe('Owner')
  })

  test('falls back to the report grouping', () => {
    expect(getGroupingLabel(REPORT)).toBe('Status')
  })

  test('is undefined without grouping metadata', () => {
    expect(getGroupingLabel({ factMap: {} })).toBeUndefined()
  })
})

describe('getAggregateLabel', () => {
  test('prefers the aggregate named by the dashboard component', () => {
    expect(getAggregateLabel(REPORT, 's!AMOUNT')).toBe('Sum of Amount')
  })

  test('falls back to the first report aggregate', () => {
    expect(getAggregateLabel(REPORT)).toBe('Record Count')
  })

  test('is undefined without aggregate metadata', () => {
    expect(getAggregateLabel({ factMap: {} })).toBeUndefined()
  })
})

describe('legend position', () => {
  const theme: ChartTheme = {
    palette: ['#3296ED'],
    text: '#181818',
    mutedText: '#5c5c5c',
    grid: '#e5e5e5',
    sliceBorder: '#ffffff',
    dataLabel: '#181818',
    dataLabelBackground: 'transparent',
  }

  test('parses the dashboard legendPosition, defaulting to right', () => {
    expect(parseLegendPosition('bottom')).toBe('bottom')
    expect(parseLegendPosition('none')).toBe('none')
    expect(parseLegendPosition('right')).toBe('right')
    expect(parseLegendPosition(undefined)).toBe('right')
  })

  test('accepts the capitalised values Salesforce sends', () => {
    expect(parseLegendPosition('Bottom')).toBe('bottom')
    expect(parseLegendPosition('None')).toBe('none')
    expect(parseLegendPosition('Right')).toBe('right')
    expect(parseLegendPosition(' BOTTOM ')).toBe('bottom')
  })

  test('falls back to the right for unknown or missing values', () => {
    expect(parseLegendPosition('OnChart')).toBe('right')
    expect(parseLegendPosition('')).toBe('right')
    expect(parseLegendPosition()).toBe('right')
  })

  test('places the donut legend where the dashboard puts it', () => {
    expect(
      buildLegendConfig('doughnut', theme, 'Status', 'bottom')
    ).toMatchObject({ display: true, position: 'bottom' })
    expect(buildLegendConfig('doughnut', theme, 'Status', 'none').display).toBe(
      false
    )
  })

  test('never shows a legend for single-series charts', () => {
    expect(buildLegendConfig('bar', theme, 'Status', 'right').display).toBe(
      false
    )
  })
})

describe('compact charts', () => {
  test('are narrower than the compact width, once laid out', () => {
    expect(isCompactChart(300)).toBe(true)
    expect(isCompactChart(479)).toBe(true)
    expect(isCompactChart(480)).toBe(false)
    expect(isCompactChart(900)).toBe(false)
    expect(isCompactChart(0)).toBe(false)
  })

  test('move a right-hand legend below, and keep the others', () => {
    expect(fitLegendPosition('right', true)).toBe('bottom')
    expect(fitLegendPosition('right', false)).toBe('right')
    expect(fitLegendPosition('bottom', true)).toBe('bottom')
    expect(fitLegendPosition('none', true)).toBe('none')
  })
})

describe('chartPixelRatio', () => {
  test('draws at the pixels the scaled chart covers', () => {
    expect(chartPixelRatio(1, 1)).toBe(1)
    expect(chartPixelRatio(2, 1)).toBe(2)
    expect(chartPixelRatio(2, 1.5)).toBe(3)
  })

  test('does not drop below the device ratio when scaled down', () => {
    expect(chartPixelRatio(0.5, 1)).toBe(1)
    expect(chartPixelRatio(0.5, 2)).toBe(2)
  })

  test('is capped, and treats missing values as 1', () => {
    expect(chartPixelRatio(4, 2)).toBe(MAX_CHART_PIXEL_RATIO)
    expect(chartPixelRatio(0, 0)).toBe(1)
    expect(chartPixelRatio(Number.NaN, 1)).toBe(1)
  })
})
