import { MailEdgeError, RateLimitError } from '../errors.js'
import { client, failure, mockFetch, ok, rateLimited } from './fetch-mock.js'

describe('HttpClient retries, timeouts and the circuit breaker', () => {
  afterEach(() => {
    vi.useRealTimers()
    vi.unstubAllGlobals()
  })

  it('waits for Retry-After on a 429, then retries', async () => {
    vi.useFakeTimers({ toFake: ['setTimeout', 'clearTimeout'] })
    const fetchMock = mockFetch(
      () => rateLimited('2'),
      () => ok({ id: '1' }),
    )

    const promise = client({ maxRetries: 1 }).request('GET', '/v1/emails')
    await vi.advanceTimersByTimeAsync(1_900)
    expect(fetchMock).toHaveBeenCalledTimes(1)
    await vi.advanceTimersByTimeAsync(200)

    await expect(promise).resolves.toEqual({ id: '1' })
    expect(fetchMock).toHaveBeenCalledTimes(2)
  })

  it('retries a GET after a 500, up to maxRetries', async () => {
    vi.useFakeTimers({ toFake: ['setTimeout', 'clearTimeout'] })
    const fetchMock = mockFetch(() => failure(500, 'INTERNAL_ERROR', 'Server error'))

    const promise = client({ maxRetries: 2 })
      .request('GET', '/v1/emails')
      .catch((e: unknown) => e)
    await vi.advanceTimersByTimeAsync(10_000)

    expect(await promise).toMatchObject({ code: 'INTERNAL_ERROR', status: 500 })
    expect(fetchMock).toHaveBeenCalledTimes(3)
  })

  it('never retries a POST, so a send cannot go out twice', async () => {
    const fetchMock = mockFetch(() => failure(503, 'UNAVAILABLE', 'Down'))

    await expect(client({ maxRetries: 3 }).request('POST', '/v1/mail/send', {})).rejects.toThrow(
      MailEdgeError,
    )
    expect(fetchMock).toHaveBeenCalledTimes(1)
  })

  it('reports the rate limit with its Retry-After once retries run out', async () => {
    mockFetch(() => rateLimited('7'))

    const error = await client()
      .request('GET', '/v1/emails')
      .catch((e: unknown) => e)

    expect(error).toBeInstanceOf(RateLimitError)
    expect((error as RateLimitError).retryAfter).toBe(7)
  })

  it('throws TIMEOUT when the API does not answer in time', async () => {
    vi.stubGlobal(
      'fetch',
      vi.fn(
        (_url: string, init: RequestInit) =>
          new Promise((_resolve, reject) => {
            init.signal?.addEventListener('abort', () => reject(init.signal?.reason))
          }),
      ),
    )

    await expect(client({ timeout: 20 }).request('GET', '/v1/emails')).rejects.toMatchObject({
      code: 'TIMEOUT',
    })
  })

  it('stops calling a failing API for a while: CIRCUIT_OPEN, nothing sent', async () => {
    const fetchMock = mockFetch(() => failure(500, 'INTERNAL_ERROR', 'Server error'))
    const http = client()
    for (let i = 0; i < 5; i++) await http.request('GET', '/v1/emails').catch(() => undefined)

    await expect(http.request('GET', '/v1/emails')).rejects.toMatchObject({ code: 'CIRCUIT_OPEN' })
    expect(fetchMock).toHaveBeenCalledTimes(5)
  })
})
