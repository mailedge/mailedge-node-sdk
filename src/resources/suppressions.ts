import type { HttpClient } from '../http-client.js'
import type { PaginatedResponse, SuppressionRecord } from '../types.js'

/** Resource for managing the email suppression list */
export class SuppressionsResource {
  constructor(private readonly http: HttpClient) {}

  /** Add an email to the suppression list */
  async add(email: string, reason: string = 'manual'): Promise<void> {
    await this.http.request<unknown>('POST', '/v1/suppressions', { email, reason })
  }

  /** Remove an email from the suppression list */
  async remove(email: string): Promise<void> {
    await this.http.request<unknown>('DELETE', `/v1/suppressions/${encodeURIComponent(email)}`)
  }

  /** List suppressed emails with pagination */
  async list(params?: {
    page?: number
    per_page?: number
  }): Promise<PaginatedResponse<SuppressionRecord>> {
    const query = new URLSearchParams()
    if (params?.page) query.set('page', String(params.page))
    if (params?.per_page) query.set('per_page', String(params.per_page))

    const qs = query.toString()
    const path = qs ? `/v1/suppressions?${qs}` : '/v1/suppressions'
    return this.http.requestPaginated<SuppressionRecord>('GET', path)
  }

  /** Check if an email is on the suppression list */
  async check(email: string): Promise<boolean> {
    try {
      const result = await this.list({ per_page: 1 })
      return result.data.some((s) => s.email === email)
    } catch {
      return false
    }
  }
}
