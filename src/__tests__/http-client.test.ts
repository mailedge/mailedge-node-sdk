import { AuthError, ValidationError } from '../errors.js'
import { SDK_VERSION } from '../version.js'
import { API_KEY, client, failure, json, mockFetch, ok, sentHeaders } from './fetch-mock.js'

describe('HttpClient', () => {
  afterEach(() => {
    vi.useRealTimers()
    vi.unstubAllGlobals()
  })

  it('sends the API key, the SDK version and JSON', async () => {
    const fetchMock = mockFetch(() => ok({ id: '1' }))
    const body = { from: 'a@b.com', to: ['c@d.com'], subject: 'Hi', html: '<p>Hi</p>' }

    await client().request('POST', '/v1/emails', body)

    const headers = sentHeaders(fetchMock)
    expect(headers.get('authorization')).toBe(`Bearer ${API_KEY}`)
    expect(headers.get('x-mailedge-sdk')).toBe(`node/${SDK_VERSION}`)
    expect(headers.get('content-type')).toBe('application/json')
    expect(fetchMock.mock.calls[0]?.[1].method).toBe('POST')
    expect(fetchMock.mock.calls[0]?.[1].body).toBe(JSON.stringify(body))
  })

  it("resolves to the response's data", async () => {
    mockFetch(() => ok({ id: 'email_123', status: 'queued' }))

    await expect(client().request('GET', '/v1/emails/email_123')).resolves.toEqual({
      id: 'email_123',
      status: 'queued',
    })
  })

  it('joins a base URL with a trailing slash to the path', async () => {
    const fetchMock = mockFetch(() => ok(null))

    await client({ baseUrl: 'https://custom.api.dev/' }).request('GET', '/v1/ping')

    expect(String(fetchMock.mock.calls[0]?.[0])).toBe('https://custom.api.dev/v1/ping')
  })

  it('throws AuthError on a 401, without retrying', async () => {
    const fetchMock = mockFetch(() => failure(401, 'INVALID_API_KEY', 'Unauthorized'))

    await expect(client({ maxRetries: 3 }).request('GET', '/v1/emails')).rejects.toThrow(AuthError)
    expect(fetchMock).toHaveBeenCalledTimes(1)
  })

  it('throws ValidationError on a 422', async () => {
    mockFetch(() => failure(422, 'VALIDATION_ERROR', 'Invalid', [{ path: ['to'], message: 'x' }]))

    await expect(client().request('POST', '/v1/emails', {})).rejects.toThrow(ValidationError)
  })

  it('throws an HTTP_ERROR when the error body is not the API’s', async () => {
    mockFetch(() => new Response('Bad gateway', { status: 502 }))

    await expect(client().request('GET', '/v1/emails')).rejects.toMatchObject({
      code: 'HTTP_ERROR',
      status: 502,
    })
  })

  it('throws when a 200 reports a failure', async () => {
    mockFetch(() => failure(200, 'SOMETHING', 'Went wrong'))

    await expect(client().request('GET', '/v1/emails')).rejects.toMatchObject({
      code: 'SOMETHING',
    })
  })

  it('returns data and meta from a list', async () => {
    mockFetch(() =>
      json(200, { success: true, data: [{ id: '1' }], meta: { page: 1, per_page: 20, total: 1 } }),
    )

    const result = await client().requestPaginated('GET', '/v1/emails')

    expect(result).toEqual({ data: [{ id: '1' }], meta: { page: 1, per_page: 20, total: 1 } })
  })
})
