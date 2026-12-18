import type { HttpClient } from '../http-client.js'
import type { ApiKeyCreated, ApiKeyPermission, ApiKeyRecord } from '../types.js'

/** Resource for managing API keys */
export class ApiKeysResource {
  constructor(private readonly http: HttpClient) {}

  /** Create a new API key. The full key is returned only once. */
  async create(params: { name: string; permissions?: ApiKeyPermission }): Promise<ApiKeyCreated> {
    return this.http.request<ApiKeyCreated>('POST', '/v1/api-keys', {
      name: params.name,
      permissions: params.permissions ?? 'send',
    })
  }

  /** List all active API keys (prefix only, never the full key) */
  async list(): Promise<ApiKeyRecord[]> {
    return this.http.request<ApiKeyRecord[]>('GET', '/v1/api-keys')
  }

  /** Revoke an API key immediately */
  async revoke(id: string): Promise<void> {
    await this.http.request<unknown>('DELETE', `/v1/api-keys/${id}`)
  }
}
