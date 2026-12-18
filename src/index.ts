import { HttpClient } from './http-client.js'
import { ApiKeysResource } from './resources/api-keys.js'
import { DomainsResource } from './resources/domains.js'
import { EmailsResource } from './resources/emails.js'
import { MailResource } from './resources/mail.js'
import { SuppressionsResource } from './resources/suppressions.js'
import { WebhooksResource } from './resources/webhooks.js'
import type { MailEdgeConfig } from './types.js'

/**
 * MailEdge SDK client.
 * Initialize with your API key to interact with the MailEdge transactional email API.
 *
 * @example
 * ```typescript
 * import { MailEdge } from '@mailedge/node'
 *
 * const mailedge = new MailEdge({ apiKey: 'me_live_...' })
 * const { id } = await mailedge.emails.send({
 *   from: 'hello@yourdomain.com',
 *   to: ['user@example.com'],
 *   subject: 'Welcome!',
 *   html: '<h1>Hello!</h1>',
 * })
 * ```
 */
export class MailEdge {
  readonly emails: EmailsResource
  readonly domains: DomainsResource
  readonly apiKeys: ApiKeysResource
  readonly webhooks: WebhooksResource
  readonly suppressions: SuppressionsResource
  readonly mail: MailResource

  constructor(config: MailEdgeConfig) {
    if (!config.apiKey) {
      throw new Error('MailEdge: apiKey is required')
    }

    const http = new HttpClient({
      apiKey: config.apiKey,
      baseUrl: config.baseUrl,
      timeout: config.timeout,
      maxRetries: config.maxRetries,
    })

    this.emails = new EmailsResource(http)
    this.domains = new DomainsResource(http)
    this.apiKeys = new ApiKeysResource(http)
    this.webhooks = new WebhooksResource(http)
    this.suppressions = new SuppressionsResource(http)
    this.mail = new MailResource(http)
  }
}

export {
  AuthError,
  MailEdgeError,
  QuotaExceededError,
  RateLimitError,
  ValidationError,
} from './errors.js'
export type {
  APIError,
  APIResponse,
  APIResult,
  ApiKeyCreated,
  ApiKeyPermission,
  ApiKeyRecord,
  ComposeMailPayload,
  DNSRecord,
  DomainRecord,
  DomainStatus,
  EmailEventRecord,
  EmailProvider,
  EmailRecord,
  EmailStatus,
  MailboxRecord,
  MailDirection,
  MailEdgeConfig,
  MailFolder,
  MailMessageRecord,
  PaginatedResponse,
  SaveDraftPayload,
  SendEmailPayload,
  SuppressionRecord,
  WebhookEvent,
  WebhookRecord,
} from './types.js'

export { verifyWebhookSignature } from './webhook.js'
