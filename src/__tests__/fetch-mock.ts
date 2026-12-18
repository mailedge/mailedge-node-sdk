/** Helpers for the HttpClient tests: API replies and a fetch that serves them. */
import { HttpClient } from '../http-client.js'

export const API_KEY = 'me_live_test123'

export const json = (status: number, body: unknown, headers: Record<string, string> = {}) =>
  new Response(JSON.stringify(body), {
    status,
    headers: { 'content-type': 'application/json', ...headers },
  })
export const ok = <T>(data: T) => json(200, { success: true, data })
export const failure = (status: number, code: string, message: string, details?: unknown) =>
  json(status, { success: false, error: { code, message, details } })
export const rateLimited = (retryAfter: string) =>
  json(
    429,
    { success: false, error: { code: 'RATE_LIMITED', message: 'Slow' } },
    {
      'Retry-After': retryAfter,
    },
  )

/** fetch answering with each reply in turn, the last one from then on. */
export function mockFetch(...replies: Array<() => Response>) {
  const fetchMock = vi.fn((_url: string, _init: RequestInit) => {
    const reply = replies[Math.min(fetchMock.mock.calls.length - 1, replies.length - 1)]
    return Promise.resolve(reply?.() ?? ok(null))
  })
  vi.stubGlobal('fetch', fetchMock)
  return fetchMock
}

export const sentHeaders = (fetchMock: ReturnType<typeof mockFetch>) =>
  new Headers(fetchMock.mock.calls[0]?.[1].headers)

export const client = (options: { maxRetries?: number; timeout?: number; baseUrl?: string } = {}) =>
  new HttpClient({ apiKey: API_KEY, maxRetries: 0, ...options })
