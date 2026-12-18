/** SDK configuration */
export type MailEdgeConfig = {
  apiKey: string
  baseUrl?: string
  timeout?: number
  maxRetries?: number
}

/** Successful API response */
export type APIResponse<T> = {
  success: true
  data: T
  meta?: { page?: number; per_page?: number; total?: number }
}

/** Error API response */
export type APIError = {
  success: false
  error: { code: string; message: string; details?: unknown }
}

/** Union API result */
export type APIResult<T> = APIResponse<T> | APIError

/** Paginated response */
export type PaginatedResponse<T> = {
  data: T[]
  meta: { page: number; per_page: number; total: number }
}

/** Email status */
export type EmailStatus = 'queued' | 'sending' | 'delivered' | 'bounced' | 'complained' | 'failed'

/** How the email was sent: Amazon SES, or the SMTP relay used in local development */
export type EmailProvider = 'ses' | 'smtp'

/** Send email payload */
export type SendEmailPayload = {
  from: string
  to: string[]
  subject: string
  html?: string
  text?: string
  reply_to?: string
  tags?: Record<string, string>
}

/** Email record */
export type EmailRecord = {
  id: string
  team_id: string
  from_address: string
  to_addresses: string[]
  subject: string
  status: EmailStatus
  provider: EmailProvider
  message_id: string | null
  created_at: number
  sent_at: number | null
  delivered_at: number | null
  failed_at: number | null
  error_message: string | null
}

/** Email event */
export type EmailEventRecord = {
  id: string
  email_id: string
  type: string
  metadata: string | null
  occurred_at: number
}

/** Domain status */
export type DomainStatus = 'pending' | 'verified' | 'failed'

/** DNS record for domain verification */
export type DNSRecord = { type: 'TXT' | 'CNAME' | 'MX'; name: string; value: string }

/** Domain record */
export type DomainRecord = {
  id: string
  team_id: string
  domain: string
  status: DomainStatus
  spf_verified: boolean
  dkim_verified: boolean
  dmarc_verified: boolean
  verified_at: number | null
  created_at: number
}

/** API key permissions */
export type ApiKeyPermission = 'send' | 'full' | 'readonly'

/** API key record (list view) */
export type ApiKeyRecord = {
  id: string
  name: string
  prefix: string
  permissions: ApiKeyPermission
  last_used_at: number | null
  created_at: number
}

/** API key creation result */
export type ApiKeyCreated = ApiKeyRecord & { key: string }

/** Webhook event types */
export type WebhookEvent = 'delivered' | 'bounced' | 'opened' | 'clicked' | 'complained' | 'failed'

/** Webhook record */
export type WebhookRecord = {
  id: string
  team_id: string
  url: string
  events: WebhookEvent[]
  secret: string
  enabled: boolean
  created_at: number
}

/** Suppression record */
export type SuppressionRecord = {
  email: string
  team_id: string
  reason: string
  created_at: number
}

// ─── Webmail ────────────────────────────────────────────────────────────────

/** Gmail-like system folders */
export type MailFolder = 'inbox' | 'sent' | 'drafts' | 'trash' | 'spam' | 'archive'

/** Direction of a stored mail message */
export type MailDirection = 'inbound' | 'outbound'

/** A mailbox: an address the account can send/receive as */
export type MailboxRecord = {
  id: string
  team_id: string
  address: string
  display_name: string | null
  created_at: number
}

/** A stored mail message (inbound or outbound) */
export type MailMessageRecord = {
  id: string
  team_id: string
  mailbox_id: string
  thread_id: string
  direction: MailDirection
  folder: MailFolder
  from_address: string
  from_name: string | null
  to_addresses: string[]
  cc_addresses: string[]
  bcc_addresses: string[]
  reply_to: string | null
  subject: string
  snippet: string
  text_body: string | null
  html_body: string | null
  message_id_header: string | null
  in_reply_to: string | null
  is_read: boolean
  is_starred: boolean
  has_attachments: boolean
  size_bytes: number
  status: EmailStatus
  received_at: number | null
  sent_at: number | null
  created_at: number
}

/** Payload to compose and send a webmail message */
export type ComposeMailPayload = {
  mailbox_id?: string
  from?: string
  to: string[]
  cc?: string[]
  bcc?: string[]
  subject: string
  text?: string
  html?: string
  reply_to?: string
  in_reply_to?: string
  draft_id?: string
}

/** Payload to create or update a draft */
export type SaveDraftPayload = {
  mailbox_id?: string
  to?: string[]
  cc?: string[]
  bcc?: string[]
  subject?: string
  text?: string
  html?: string
}
