/** Base error class for all MailEdge SDK errors */
export class MailEdgeError extends Error {
  readonly code: string
  readonly status: number
  readonly details?: unknown

  constructor(code: string, message: string, status: number, details?: unknown) {
    super(message)
    this.name = 'MailEdgeError'
    this.code = code
    this.status = status
    this.details = details
  }
}

/** Thrown when the API returns 429 (rate limited) */
export class RateLimitError extends MailEdgeError {
  readonly retryAfter: number

  constructor(message: string, retryAfter: number) {
    super('RATE_LIMITED', message, 429)
    this.name = 'RateLimitError'
    this.retryAfter = retryAfter
  }
}

/** Thrown when the API returns 401 (invalid API key) */
export class AuthError extends MailEdgeError {
  constructor(message: string) {
    super('INVALID_API_KEY', message, 401)
    this.name = 'AuthError'
  }
}

/** Thrown when the API returns 422 (validation failure) */
export class ValidationError extends MailEdgeError {
  readonly fields: Record<string, string[]>

  constructor(message: string, details?: unknown) {
    super('VALIDATION_ERROR', message, 422, details)
    this.name = 'ValidationError'
    this.fields = extractFields(details)
  }
}

/** Thrown when the API returns 429 with QUOTA_EXCEEDED code */
export class QuotaExceededError extends MailEdgeError {
  constructor(message: string) {
    super('QUOTA_EXCEEDED', message, 429)
    this.name = 'QuotaExceededError'
  }
}

/** Map an API error response to the correct error class */
export function createErrorFromResponse(
  status: number,
  code: string,
  message: string,
  details?: unknown,
  retryAfter?: number,
): MailEdgeError {
  if (status === 401) return new AuthError(message)
  if (status === 422) return new ValidationError(message, details)
  if (code === 'QUOTA_EXCEEDED') return new QuotaExceededError(message)
  if (status === 429) return new RateLimitError(message, retryAfter ?? 1)
  return new MailEdgeError(code, message, status, details)
}

function extractFields(details: unknown): Record<string, string[]> {
  if (!Array.isArray(details)) return {}
  const fields: Record<string, string[]> = {}
  for (const issue of details) {
    const path = (issue as { path?: string[] }).path?.join('.') ?? 'unknown'
    const msg = (issue as { message?: string }).message ?? 'Invalid'
    if (!fields[path]) fields[path] = []
    fields[path]?.push(msg)
  }
  return fields
}
