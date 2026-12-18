import type { HttpClient } from '../http-client.js'
import type {
  EmailEventRecord,
  EmailRecord,
  EmailStatus,
  PaginatedResponse,
  SendEmailPayload,
} from '../types.js'

type EmailWithEvents = EmailRecord & { events: EmailEventRecord[] }

type ListEmailsParams = {
  page?: number
  per_page?: number
  status?: EmailStatus
  from?: string
  to?: string
  since?: Date
  until?: Date
}

/** Resource for managing emails */
export class EmailsResource {
  constructor(private readonly http: HttpClient) {}

  /** Send a transactional email */
  async send(payload: SendEmailPayload): Promise<{ id: string; status: string }> {
    return this.http.request<{ id: string; status: string }>('POST', '/v1/emails', payload)
  }

  /** Get delivery status and timeline for an email */
  async get(id: string): Promise<EmailWithEvents> {
    return this.http.request<EmailWithEvents>('GET', `/v1/emails/${id}`)
  }

  /** List emails with optional filters */
  async list(params?: ListEmailsParams): Promise<PaginatedResponse<EmailRecord>> {
    const query = new URLSearchParams()
    if (params?.page) query.set('page', String(params.page))
    if (params?.per_page) query.set('per_page', String(params.per_page))
    if (params?.status) query.set('status', params.status)
    if (params?.from) query.set('from', params.from)
    if (params?.to) query.set('to', params.to)
    if (params?.since) query.set('since', String(Math.floor(params.since.getTime() / 1000)))
    if (params?.until) query.set('until', String(Math.floor(params.until.getTime() / 1000)))

    const qs = query.toString()
    const path = qs ? `/v1/emails?${qs}` : '/v1/emails'
    return this.http.requestPaginated<EmailRecord>('GET', path)
  }
}
