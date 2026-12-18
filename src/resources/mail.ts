import type { HttpClient } from '../http-client.js'
import type {
  ComposeMailPayload,
  MailboxRecord,
  MailFolder,
  MailMessageRecord,
  PaginatedResponse,
  SaveDraftPayload,
} from '../types.js'

type MessageWithAttachments = MailMessageRecord & {
  attachments: Array<{ id: string; filename: string; content_type: string; size_bytes: number }>
}

type ListMessagesParams = {
  folder?: MailFolder
  q?: string
  page?: number
  per_page?: number
}

/** Resource for the Gmail-like webmail surface (mailboxes, messages, drafts) */
export class MailResource {
  constructor(private readonly http: HttpClient) {}

  /** List the mailboxes this key reads: the team's shared ones (personal ones are their person's) */
  async listMailboxes(): Promise<MailboxRecord[]> {
    return this.http.request<MailboxRecord[]>('GET', '/v1/mailboxes')
  }

  /** Create a mailbox (an address to send/receive as): shared, or for member `owner_user_id` */
  async createMailbox(body: {
    address: string
    display_name?: string
    owner_user_id?: string | null
  }): Promise<MailboxRecord> {
    return this.http.request<MailboxRecord>('POST', '/v1/mailboxes', body)
  }

  /** List messages in a folder, or semantic/text search when `q` is set */
  async listMessages(params?: ListMessagesParams): Promise<PaginatedResponse<MailMessageRecord>> {
    const query = new URLSearchParams()
    if (params?.folder) query.set('folder', params.folder)
    if (params?.q) query.set('q', params.q)
    if (params?.page) query.set('page', String(params.page))
    if (params?.per_page) query.set('per_page', String(params.per_page))
    const qs = query.toString()
    return this.http.requestPaginated<MailMessageRecord>(
      'GET',
      qs ? `/v1/mail/messages?${qs}` : '/v1/mail/messages',
    )
  }

  /** Fetch a single message with its body and attachments */
  async getMessage(id: string): Promise<MessageWithAttachments> {
    return this.http.request<MessageWithAttachments>('GET', `/v1/mail/messages/${id}`)
  }

  /** Update message flags or move it to another folder */
  async updateMessage(
    id: string,
    body: { is_read?: boolean; is_starred?: boolean; folder?: MailFolder },
  ): Promise<MailMessageRecord> {
    return this.http.request<MailMessageRecord>('PATCH', `/v1/mail/messages/${id}`, body)
  }

  /** Trash a message (or permanently delete if already trashed) */
  async deleteMessage(id: string): Promise<{ id: string; deleted?: boolean; folder?: MailFolder }> {
    return this.http.request('DELETE', `/v1/mail/messages/${id}`)
  }

  /** Compose and send a message (set `in_reply_to` to reply within a thread) */
  async send(payload: ComposeMailPayload): Promise<MailMessageRecord> {
    return this.http.request<MailMessageRecord>('POST', '/v1/mail/send', payload)
  }

  /** List drafts */
  async listDrafts(): Promise<MailMessageRecord[]> {
    return this.http.request<MailMessageRecord[]>('GET', '/v1/mail/drafts')
  }

  /** Create a draft */
  async saveDraft(payload: SaveDraftPayload): Promise<MailMessageRecord> {
    return this.http.request<MailMessageRecord>('POST', '/v1/mail/drafts', payload)
  }

  /** Update a draft in place */
  async updateDraft(id: string, payload: SaveDraftPayload): Promise<MailMessageRecord> {
    return this.http.request<MailMessageRecord>('PUT', `/v1/mail/drafts/${id}`, payload)
  }

  /** Delete a draft */
  async deleteDraft(id: string): Promise<{ id: string; deleted: boolean }> {
    return this.http.request('DELETE', `/v1/mail/drafts/${id}`)
  }
}
