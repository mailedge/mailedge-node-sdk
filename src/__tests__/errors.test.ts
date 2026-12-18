import {
  AuthError,
  createErrorFromResponse,
  MailEdgeError,
  QuotaExceededError,
  RateLimitError,
  ValidationError,
} from '../errors.js'

describe('MailEdgeError', () => {
  it('stores code, status, message, and details', () => {
    const err = new MailEdgeError('SOME_CODE', 'something broke', 500, { extra: true })
    expect(err).toBeInstanceOf(Error)
    expect(err.name).toBe('MailEdgeError')
    expect(err.code).toBe('SOME_CODE')
    expect(err.message).toBe('something broke')
    expect(err.status).toBe(500)
    expect(err.details).toEqual({ extra: true })
  })

  it('defaults details to undefined when omitted', () => {
    const err = new MailEdgeError('CODE', 'msg', 400)
    expect(err.details).toBeUndefined()
  })
})

describe('RateLimitError', () => {
  it('has status 429, code RATE_LIMITED, and retryAfter', () => {
    const err = new RateLimitError('Too many requests', 30)
    expect(err).toBeInstanceOf(MailEdgeError)
    expect(err.name).toBe('RateLimitError')
    expect(err.code).toBe('RATE_LIMITED')
    expect(err.status).toBe(429)
    expect(err.retryAfter).toBe(30)
  })
})

describe('AuthError', () => {
  it('has status 401 and code INVALID_API_KEY', () => {
    const err = new AuthError('Invalid API key')
    expect(err).toBeInstanceOf(MailEdgeError)
    expect(err.name).toBe('AuthError')
    expect(err.code).toBe('INVALID_API_KEY')
    expect(err.status).toBe(401)
    expect(err.message).toBe('Invalid API key')
  })
})

describe('ValidationError', () => {
  it('extracts fields from Zod-like details array', () => {
    const details = [
      { path: ['to', '0'], message: 'Invalid email address' },
      { path: ['subject'], message: 'Required' },
      { path: ['to', '0'], message: 'Must end with valid TLD' },
    ]
    const err = new ValidationError('Validation failed', details)
    expect(err).toBeInstanceOf(MailEdgeError)
    expect(err.name).toBe('ValidationError')
    expect(err.code).toBe('VALIDATION_ERROR')
    expect(err.status).toBe(422)
    expect(err.details).toBe(details)
    expect(err.fields).toEqual({
      'to.0': ['Invalid email address', 'Must end with valid TLD'],
      subject: ['Required'],
    })
  })

  it('returns empty fields when details is not an array', () => {
    const err = new ValidationError('Validation failed', 'not-an-array')
    expect(err.fields).toEqual({})
  })

  it('handles missing path or message in detail entries', () => {
    const details = [{ foo: 'bar' }]
    const err = new ValidationError('Validation failed', details)
    expect(err.fields).toEqual({ unknown: ['Invalid'] })
  })
})

describe('QuotaExceededError', () => {
  it('has code QUOTA_EXCEEDED and status 429', () => {
    const err = new QuotaExceededError('Monthly quota exceeded')
    expect(err).toBeInstanceOf(MailEdgeError)
    expect(err.name).toBe('QuotaExceededError')
    expect(err.code).toBe('QUOTA_EXCEEDED')
    expect(err.status).toBe(429)
    expect(err.message).toBe('Monthly quota exceeded')
  })
})

describe('createErrorFromResponse', () => {
  it('returns AuthError for status 401', () => {
    const err = createErrorFromResponse(401, 'INVALID_API_KEY', 'Bad key')
    expect(err).toBeInstanceOf(AuthError)
    expect(err.status).toBe(401)
  })

  it('returns ValidationError for status 422', () => {
    const details = [{ path: ['from'], message: 'Required' }]
    const err = createErrorFromResponse(422, 'VALIDATION_ERROR', 'Invalid', details)
    expect(err).toBeInstanceOf(ValidationError)
    expect((err as ValidationError).fields).toEqual({ from: ['Required'] })
  })

  it('returns QuotaExceededError when code is QUOTA_EXCEEDED regardless of status', () => {
    const err = createErrorFromResponse(429, 'QUOTA_EXCEEDED', 'Over limit')
    expect(err).toBeInstanceOf(QuotaExceededError)
    expect(err.code).toBe('QUOTA_EXCEEDED')
  })

  it('returns RateLimitError for status 429 when code is not QUOTA_EXCEEDED', () => {
    const err = createErrorFromResponse(429, 'RATE_LIMITED', 'Slow down', undefined, 60)
    expect(err).toBeInstanceOf(RateLimitError)
    expect((err as RateLimitError).retryAfter).toBe(60)
  })

  it('defaults retryAfter to 1 when not provided on 429', () => {
    const err = createErrorFromResponse(429, 'RATE_LIMITED', 'Slow down')
    expect((err as RateLimitError).retryAfter).toBe(1)
  })

  it('returns generic MailEdgeError for other status codes', () => {
    const err = createErrorFromResponse(500, 'INTERNAL_ERROR', 'Oops')
    expect(err).toBeInstanceOf(MailEdgeError)
    expect(err).not.toBeInstanceOf(AuthError)
    expect(err).not.toBeInstanceOf(ValidationError)
    expect(err).not.toBeInstanceOf(RateLimitError)
    expect(err.code).toBe('INTERNAL_ERROR')
    expect(err.status).toBe(500)
  })
})
