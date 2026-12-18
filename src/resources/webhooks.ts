import type { HttpClient } from '../http-client.js'
import type { WebhookEvent, WebhookRecord } from '../types.js'

/** Resource for managing webhook endpoints */
export class WebhooksResource {
  constructor(private readonly http: HttpClient) {}

  /** Register a new webhook endpoint */
  async register(params: { url: string; events: WebhookEvent[] }): Promise<WebhookRecord> {
    return this.http.request<WebhookRecord>('POST', '/v1/webhooks', params)
  }

  /** List all webhooks for the team */
  async list(): Promise<WebhookRecord[]> {
    return this.http.request<WebhookRecord[]>('GET', '/v1/webhooks')
  }

  /** Delete a webhook */
  async delete(id: string): Promise<void> {
    await this.http.request<unknown>('DELETE', `/v1/webhooks/${id}`)
  }
}
