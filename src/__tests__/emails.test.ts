import { HttpClient } from '../http-client.js'
import { EmailsResource } from '../resources/emails.js'
import type { EmailEventRecord, EmailRecord, PaginatedResponse } from '../types.js'

// ---------------------------------------------------------------------------
// Mock HttpClient
// ---------------------------------------------------------------------------

vi.mock('../http-client.js', () => {
  const MockHttpClient = vi.fn()
  MockHttpClient.prototype.request = vi.fn()
  MockHttpClient.prototype.requestPaginated = vi.fn()
  return { HttpClient: MockHttpClient }
})

function getHttp() {
  return new HttpClient({ apiKey: 'test' })
}

// ---------------------------------------------------------------------------
// Fixtures
// ---------------------------------------------------------------------------

const emailRecord: EmailRecord = {
  id: 'email_abc',
  team_id: 'team_1',
  from_address: 'hello@example.com',
  to_addresses: ['user@example.com'],
  subject: 'Welcome',
  status: 'delivered',
  provider: 'ses',
  message_id: 'msg_123',
  created_at: 1700000000,
  sent_at: 1700000010,
  delivered_at: 1700000020,
  failed_at: null,
  error_message: null,
}

const emailEvent: EmailEventRecord = {
  id: 'evt_1',
  email_id: 'email_abc',
  type: 'delivered',
  metadata: null,
  occurred_at: 1700000020,
}

// ---------------------------------------------------------------------------
// Tests
// ---------------------------------------------------------------------------

describe('EmailsResource', () => {
  let http: HttpClient
  let emails: EmailsResource

  beforeEach(() => {
    vi.clearAllMocks()
    http = getHttp()
    emails = new EmailsResource(http)
  })

  it('send() calls POST /v1/emails with the payload', async () => {
    const sendResult = { id: 'email_new', status: 'queued' }
    vi.mocked(http.request).mockResolvedValueOnce(sendResult)

    const payload = {
      from: 'hello@example.com',
      to: ['user@example.com'],
      subject: 'Test',
      html: '<p>Hi</p>',
    }
    const result = await emails.send(payload)

    expect(http.request).toHaveBeenCalledWith('POST', '/v1/emails', payload)
    expect(result).toEqual(sendResult)
  })

  it('get(id) calls GET /v1/emails/{id}', async () => {
    const emailWithEvents = { ...emailRecord, events: [emailEvent] }
    vi.mocked(http.request).mockResolvedValueOnce(emailWithEvents)

    const result = await emails.get('email_abc')

    expect(http.request).toHaveBeenCalledWith('GET', '/v1/emails/email_abc')
    expect(result).toEqual(emailWithEvents)
  })

  it('list() calls GET /v1/emails with no query params', async () => {
    const paginated: PaginatedResponse<EmailRecord> = {
      data: [emailRecord],
      meta: { page: 1, per_page: 20, total: 1 },
    }
    vi.mocked(http.requestPaginated).mockResolvedValueOnce(paginated)

    const result = await emails.list()

    expect(http.requestPaginated).toHaveBeenCalledWith('GET', '/v1/emails')
    expect(result.data).toHaveLength(1)
  })

  it('list({ status, page }) adds query params to the path', async () => {
    const paginated: PaginatedResponse<EmailRecord> = {
      data: [],
      meta: { page: 2, per_page: 20, total: 0 },
    }
    vi.mocked(http.requestPaginated).mockResolvedValueOnce(paginated)

    await emails.list({ status: 'delivered', page: 2 })

    const calledPath = vi.mocked(http.requestPaginated).mock.calls[0][1]
    expect(calledPath).toContain('status=delivered')
    expect(calledPath).toContain('page=2')
    expect(calledPath).toMatch(/^\/v1\/emails\?/)
  })

  it('list({ since }) converts Date to unix timestamp in query string', async () => {
    const paginated: PaginatedResponse<EmailRecord> = {
      data: [],
      meta: { page: 1, per_page: 20, total: 0 },
    }
    vi.mocked(http.requestPaginated).mockResolvedValueOnce(paginated)

    const since = new Date('2024-01-15T00:00:00Z')
    await emails.list({ since })

    const calledPath = vi.mocked(http.requestPaginated).mock.calls[0][1]
    const expectedTs = String(Math.floor(since.getTime() / 1000))
    expect(calledPath).toContain(`since=${expectedTs}`)
  })

  it('list({ until }) converts Date to unix timestamp in query string', async () => {
    const paginated: PaginatedResponse<EmailRecord> = {
      data: [],
      meta: { page: 1, per_page: 20, total: 0 },
    }
    vi.mocked(http.requestPaginated).mockResolvedValueOnce(paginated)

    const until = new Date('2024-06-01T12:00:00Z')
    await emails.list({ until })

    const calledPath = vi.mocked(http.requestPaginated).mock.calls[0][1]
    const expectedTs = String(Math.floor(until.getTime() / 1000))
    expect(calledPath).toContain(`until=${expectedTs}`)
  })

  it('returns correctly typed response from send()', async () => {
    const sendResult = { id: 'email_typed', status: 'queued' }
    vi.mocked(http.request).mockResolvedValueOnce(sendResult)

    const result = await emails.send({
      from: 'a@b.com',
      to: ['c@d.com'],
      subject: 'Typed',
      html: '<p>typed</p>',
    })

    expect(result.id).toBe('email_typed')
    expect(result.status).toBe('queued')
  })
})
