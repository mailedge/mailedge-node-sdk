import {
  CircuitOpenError,
  createHttp,
  type HttpClient as FastHttpClient,
  HttpError,
  type HttpMethod,
} from 'fast-http-client'
import { createErrorFromResponse, MailEdgeError } from './errors.js'
import type { APIResult } from './types.js'
import { SDK_VERSION } from './version.js'

const DEFAULT_BASE_URL = 'https://api.mailedge.app'
const DEFAULT_TIMEOUT = 30_000
const DEFAULT_MAX_RETRIES = 3

type HttpClientConfig = {
  apiKey: string
  baseUrl?: string | undefined
  timeout?: number | undefined
  maxRetries?: number | undefined
}

type Success<T> = Extract<APIResult<T>, { success: true }>

/**
 * The SDK's transport, on fast-http-client: JSON, a timeout per attempt, retries with backoff
 * that honour Retry-After, and a circuit breaker. Only idempotent methods are retried (GET,
 * PUT, DELETE): a POST such as a send is never repeated, so it can't go out twice.
 */
export class HttpClient {
  private readonly http: FastHttpClient

  constructor(config: HttpClientConfig) {
    this.http = createHttp({
      baseUrl: (config.baseUrl ?? DEFAULT_BASE_URL).replace(/\/$/, ''),
      headers: {
        Authorization: `Bearer ${config.apiKey}`,
        Accept: 'application/json',
        'X-MailEdge-SDK': `node/${SDK_VERSION}`,
      },
      timeoutMs: config.timeout ?? DEFAULT_TIMEOUT,
      retry: {
        attempts: (config.maxRetries ?? DEFAULT_MAX_RETRIES) + 1,
        baseDelayMs: 1_000,
        maxDelayMs: 30_000,
      },
    })
  }

  /** An authenticated request; resolves to the response's `data`. */
  async request<T>(method: HttpMethod, path: string, body?: unknown): Promise<T> {
    return (await this.send<T>(method, path, body)).data
  }

  /** A list request; resolves to its `data` and paging `meta`. */
  async requestPaginated<T>(
    method: HttpMethod,
    path: string,
  ): Promise<{ data: T[]; meta: { page: number; per_page: number; total: number } }> {
    const result = await this.send<T[]>(method, path)
    return {
      data: result.data,
      meta: result.meta as { page: number; per_page: number; total: number },
    }
  }

  private async send<T>(method: HttpMethod, path: string, body?: unknown): Promise<Success<T>> {
    let response: Awaited<ReturnType<FastHttpClient['request']>>
    try {
      response = await this.http.request<APIResult<T>>({ url: path, method, body })
    } catch (err) {
      throw toMailEdgeError(err)
    }
    const result = response.data as APIResult<T>
    if (!result.success) {
      const { code, message, details } = result.error
      throw createErrorFromResponse(response.status, code, message, details)
    }
    return result
  }
}

/** The SDK's own error for what the transport threw; a cancel or network failure stays as is. */
function toMailEdgeError(err: unknown): unknown {
  if (err instanceof HttpError) return fromHttpError(err)
  if (err instanceof CircuitOpenError) {
    const after = err.retryAt === undefined ? '' : ` after ${new Date(err.retryAt).toISOString()}`
    return new MailEdgeError('CIRCUIT_OPEN', `The API keeps failing; trying again${after}`, 0)
  }
  if (err instanceof Error && err.name === 'TimeoutError') {
    return new MailEdgeError('TIMEOUT', 'Request timed out', 0)
  }
  return err
}

function fromHttpError(err: HttpError): MailEdgeError {
  const body = err.data as Partial<Extract<APIResult<unknown>, { success: false }>> | undefined
  if (body?.error) {
    const retryAfter = Number.parseInt(err.headers.get('Retry-After') ?? '1', 10)
    const { code, message, details } = body.error
    return createErrorFromResponse(err.status, code, message, details, retryAfter)
  }
  return new MailEdgeError('HTTP_ERROR', `HTTP ${err.status}`, err.status)
}
