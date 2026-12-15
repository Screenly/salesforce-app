import '@screenly/edge-apps/test'
import {
  describe,
  test,
  expect,
  mock,
  beforeEach,
  afterEach,
  spyOn,
} from 'bun:test'
import { setupScreenlyMock, resetScreenlyMock } from '@screenly/edge-apps/test'
import * as utils from '@screenly/edge-apps/utils'

const readEdgeAppCache = spyOn(utils, 'readEdgeAppCache').mockReturnValue(null)
const writeEdgeAppCache = spyOn(utils, 'writeEdgeAppCache').mockImplementation(
  () => {}
)
const reportError = spyOn(utils, 'reportError').mockImplementation(() => {})

const CACHE_NAMESPACE = 'salesforce-edge-app:v1'

const getDashboardResults = mock(async () => ({
  dashboardMetadata: { name: 'Dashboard', id: 'abc', components: [] },
  componentData: [],
}))
const getReportResults = mock(async () => ({ factMap: {} }))
const triggerDashboardRefresh = mock(async () => {})
mock.module('./api', () => ({
  getDashboardResults,
  getReportResults,
  triggerDashboardRefresh,
}))

const renderSalesforceContent = mock(() => {})
mock.module('./templates', () => ({
  renderSalesforceContent,
}))

const ACCESS_TOKEN = 'abc'
const INSTANCE_URL = 'https://na1.salesforce.com'

const refreshToken = mock(async () => {})
const salesforceConnectionState: {
  accessToken: string | null
  instanceUrl: string | null
  credentialError: Error | null
} = {
  accessToken: ACCESS_TOKEN,
  instanceUrl: INSTANCE_URL,
  credentialError: null,
}
mock.module('./credentials', () => ({
  CACHE_NAMESPACE,
  refreshToken,
  salesforceConnectionState,
}))

const { refresh, inferSalesforceContentType, startupThemeMode } =
  await import('./content')

afterEach(() => {
  resetScreenlyMock()
})

describe('inferSalesforceContentType', () => {
  test('returns dashboard for 01Z prefix', () => {
    setupScreenlyMock({}, { content_id: '01Zg5000002iDwTEAU' })
    expect(inferSalesforceContentType()).toBe('dashboard')
  })

  test('returns report for 00O prefix', () => {
    setupScreenlyMock({}, { content_id: '00Og5000004NOlhEAG' })
    expect(inferSalesforceContentType()).toBe('report')
  })

  test('is case-insensitive', () => {
    setupScreenlyMock({}, { content_id: '01zg5000002iDwTEAU' })
    expect(inferSalesforceContentType()).toBe('dashboard')
  })

  test('throws for unsupported prefix', () => {
    setupScreenlyMock({}, { content_id: 'ABC123' })
    expect(() => inferSalesforceContentType()).toThrow()
  })
})

const CONTENT_ID = '01Zg5000002iDwTEAU'
const CONTENT_TYPE = 'dashboard'

beforeEach(() => {
  setupScreenlyMock({}, { content_id: CONTENT_ID })
  readEdgeAppCache.mockClear()
  readEdgeAppCache.mockReturnValue(null)
  writeEdgeAppCache.mockClear()
  getDashboardResults.mockClear()
  getReportResults.mockClear()
  triggerDashboardRefresh.mockClear()
  renderSalesforceContent.mockClear()
  reportError.mockClear()
  refreshToken.mockClear()
  salesforceConnectionState.accessToken = ACCESS_TOKEN
  salesforceConnectionState.instanceUrl = INSTANCE_URL
  salesforceConnectionState.credentialError = null
})

describe('render success', () => {
  test('renders live content and writes it to cache on success', async () => {
    await refresh()

    expect(writeEdgeAppCache).toHaveBeenCalledWith(
      CACHE_NAMESPACE,
      `content:${CONTENT_TYPE}:${CONTENT_ID}`,
      expect.objectContaining({ dashboardMetadata: expect.anything() })
    )
    expect(renderSalesforceContent).toHaveBeenCalledWith(
      expect.objectContaining({ contentType: 'dashboard' })
    )
  })
})

describe('render content failover', () => {
  test('throws an error when there is no cache hit', async () => {
    getDashboardResults.mockImplementationOnce(async () => {
      throw new Error('down')
    })
    readEdgeAppCache.mockReturnValue(null)

    await expect(refresh()).rejects.toThrow('No cached content found.')

    expect(renderSalesforceContent).not.toHaveBeenCalled()
    expect(reportError).toHaveBeenCalledWith(
      new Error('down'),
      expect.objectContaining({
        source: 'salesforce-content',
        contentId: CONTENT_ID,
        contentType: CONTENT_TYPE,
      })
    )
  })

  test('shows the error instead of using the cache when display_errors is on', async () => {
    setupScreenlyMock({}, { content_id: CONTENT_ID, display_errors: 'true' })
    getDashboardResults.mockImplementationOnce(async () => {
      throw new Error('down')
    })
    readEdgeAppCache.mockReturnValue({
      dashboardMetadata: { name: 'Cached', id: 'abc', components: [] },
      componentData: [],
    })

    await expect(refresh()).rejects.toThrow('down')

    expect(readEdgeAppCache).not.toHaveBeenCalled()
  })

  test('renders from cache on an error when display_errors is off', async () => {
    getDashboardResults.mockImplementationOnce(async () => {
      throw new Error('some unrelated failure')
    })
    readEdgeAppCache.mockReturnValue({
      dashboardMetadata: { name: 'Cached', id: 'abc', components: [] },
      componentData: [],
    })

    await refresh()

    expect(renderSalesforceContent).toHaveBeenCalledWith(
      expect.objectContaining({ contentType: 'dashboard' })
    )
  })
})

describe('startupThemeMode', () => {
  const darkDashboard = {
    dashboardMetadata: {
      name: 'Dashboard',
      id: CONTENT_ID,
      chartTheme: 'dark',
      components: [],
    },
    componentData: [],
  }

  test('uses the Theme setting when it is light or dark', () => {
    setupScreenlyMock({}, { content_id: CONTENT_ID, theme: 'dark' })
    expect(startupThemeMode()).toBe('dark')
    expect(readEdgeAppCache).not.toHaveBeenCalled()
  })

  test('under auto, uses the cached dashboard look', () => {
    readEdgeAppCache.mockReturnValue(darkDashboard as never)
    expect(startupThemeMode()).toBe('dark')
    expect(readEdgeAppCache).toHaveBeenCalledWith(
      CACHE_NAMESPACE,
      `content:${CONTENT_TYPE}:${CONTENT_ID}`
    )
  })

  test('under auto, starts light with nothing cached or for a report', () => {
    expect(startupThemeMode()).toBe('light')
    setupScreenlyMock({}, { content_id: '00Og5000004NOlhEAG' })
    expect(startupThemeMode()).toBe('light')
  })

  test('under auto, prefers the look last shown for this dashboard', () => {
    const scope = globalThis as { localStorage?: unknown }
    const previous = scope.localStorage
    scope.localStorage = {
      getItem: (key: string) =>
        key === `salesforce-edge-app:v1:theme:${CONTENT_ID}` ? 'dark' : null,
    }
    try {
      expect(startupThemeMode()).toBe('dark')
      expect(readEdgeAppCache).not.toHaveBeenCalled()
    } finally {
      scope.localStorage = previous
    }
  })

  test('starts light when the content ID is not supported', () => {
    setupScreenlyMock({}, { content_id: 'ABC123' })
    expect(startupThemeMode()).toBe('light')
  })
})
