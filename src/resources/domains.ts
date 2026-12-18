import type { HttpClient } from '../http-client.js'
import type { DNSRecord, DomainRecord } from '../types.js'

type DomainWithDns = DomainRecord & { dns_records: DNSRecord[] }

/** Resource for managing email sending domains */
export class DomainsResource {
  constructor(private readonly http: HttpClient) {}

  /** Register a new domain for verification */
  async add(domain: string): Promise<DomainWithDns> {
    return this.http.request<DomainWithDns>('POST', '/v1/domains', { domain })
  }

  /** Trigger DNS verification for a domain */
  async verify(id: string): Promise<DomainWithDns> {
    return this.http.request<DomainWithDns>('POST', `/v1/domains/${id}/verify`)
  }

  /** List all domains for the team */
  async list(): Promise<DomainRecord[]> {
    return this.http.request<DomainRecord[]>('GET', '/v1/domains')
  }

  /** Remove a domain */
  async remove(id: string): Promise<void> {
    await this.http.request<unknown>('DELETE', `/v1/domains/${id}`)
  }
}
