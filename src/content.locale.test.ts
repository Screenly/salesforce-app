import '@screenly/edge-apps/test'
import { expect, mock, spyOn, test } from 'bun:test'
import { setupScreenlyMock } from '@screenly/edge-apps/test'
import * as utils from '@screenly/edge-apps/utils'

// The locale context is resolved once per page, so its fallback is tested
// on its own, with the time zone lookup failing. The browser's own zone is
// set to one other than UTC, so following it would fail the test.
process.env.TZ = 'America/New_York'
spyOn(utils, 'readEdgeAppCache').mockReturnValue(null)
spyOn(utils, 'writeEdgeAppCache').mockImplementation(() => {})
spyOn(utils, 'reportError').mockImplementation(() => {})
spyOn(utils, 'getLocale').mockResolvedValue('de-CH')
spyOn(utils, 'getTimeZone').mockRejectedValue(new Error('no zone'))

mock.module('./api', () => ({
  getDashboardResults: mock(async () => ({
    dashboardMetadata: { name: 'Dashboard', id: 'abc', components: [] },
    componentData: [],
  })),
  getReportResults: mock(async () => ({ factMap: {} })),
  triggerDashboardRefresh: mock(async () => {}),
}))

const renderSalesforceContent = mock(() => {})
mock.module('./templates', () => ({ renderSalesforceContent }))

mock.module('./credentials', () => ({
  CACHE_NAMESPACE: 'salesforce-edge-app:v1',
  refreshToken: mock(async () => {}),
  salesforceConnectionState: {
    accessToken: 'abc',
    instanceUrl: 'https://na1.salesforce.com',
    credentialError: null,
  },
}))

const { refresh } = await import('./content')

test('falls back to UTC for the zone and keeps the screen locale', async () => {
  setupScreenlyMock({}, { content_id: '01Zg5000002iDwTEAU' })
  await refresh()
  expect(renderSalesforceContent).toHaveBeenCalledWith(
    expect.objectContaining({ locale: 'de-CH', timeZone: 'UTC' })
  )
})
