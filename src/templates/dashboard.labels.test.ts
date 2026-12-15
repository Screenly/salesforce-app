import '@screenly/edge-apps/test'
import { beforeEach, describe, expect, mock, test } from 'bun:test'
import type { DashboardResults } from '../types'
import type { RenderOptions } from './index.types'

const mountChart = mock(() => {})
mock.module('./chart', () => ({ mountChart }))

const { buildDashboardCards } = await import('./dashboard.lib')

function donutDashboard(
  visualizationProperties: Record<string, unknown>
): DashboardResults {
  return {
    dashboardMetadata: {
      name: 'Dashboard',
      id: '01Z',
      components: [
        {
          id: 'comp-1',
          header: 'Pipeline Mix',
          title: null,
          reportId: '00O000000000001',
          type: 'Report',
          properties: {
            visualizationType: 'Donut',
            aggregates: [{ name: 's!AMOUNT' }],
            groupings: [{ name: 'STAGE_NAME' }],
            visualizationProperties,
          },
        },
      ],
    },
    componentData: [
      {
        componentId: 'comp-1',
        reportResult: { factMap: {} },
        status: { componentDataStatus: 'DATA', refreshStatus: 'IDLE' },
      },
    ],
  }
}

function drawnChartOptions(
  results: DashboardResults,
  showLabels: boolean
): Record<string, unknown> {
  const options: RenderOptions = {
    showLabels,
    theme: 'light',
    locale: 'en-US',
    timeZone: 'UTC',
  }
  const [card] = buildDashboardCards(results, options)
  card.draw(document.createElement('div'))
  const calls = mountChart.mock.calls as unknown as unknown[][]
  return calls[0][4] as Record<string, unknown>
}

beforeEach(() => mountChart.mockClear())

describe('value labels on dashboard charts', () => {
  test('stay off when Show Labels is off, even if Salesforce shows values', () => {
    const options = drawnChartOptions(
      donutDashboard({ showValues: true }),
      false
    )
    expect(options.showLabels).toBe(false)
  })

  test('are on when Show Labels is on', () => {
    const options = drawnChartOptions(
      donutDashboard({ showValues: false }),
      true
    )
    expect(options.showLabels).toBe(true)
  })

  test('take the legend position Salesforce sends, capitalised', () => {
    const options = drawnChartOptions(
      donutDashboard({ legendPosition: 'Bottom' }),
      false
    )
    expect(options.legendPosition).toBe('bottom')
  })
})
