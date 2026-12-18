import { HttpClient } from '../http-client.js'
import { DomainsResource } from '../resources/domains.js'
import type { DNSRecord, DomainRecord } from '../types.js'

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

const dnsRecords: DNSRecord[] = [
  { type: 'TXT', name: '_mailedge.example.com', value: 'mailedge-verify=abc123' },
  { type: 'CNAME', name: 'me._domainkey.example.com', value: 'dkim.mailedge.app' },
]

const domainRecord: DomainRecord = {
  id: 'dom_1',
  team_id: 'team_1',
  domain: 'example.com',
  status: 'pending',
  spf_verified: false,
  dkim_verified: false,
  dmarc_verified: false,
  verified_at: null,
  created_at: 1700000000,
}

const domainWithDns = { ...domainRecord, dns_records: dnsRecords }

// ---------------------------------------------------------------------------
// Tests
// ---------------------------------------------------------------------------

describe('DomainsResource', () => {
  let http: HttpClient
  let domains: DomainsResource

  beforeEach(() => {
    vi.clearAllMocks()
    http = getHttp()
    domains = new DomainsResource(http)
  })

  it('add(domain) calls POST /v1/domains with { domain }', async () => {
    vi.mocked(http.request).mockResolvedValueOnce(domainWithDns)

    const result = await domains.add('example.com')

    expect(http.request).toHaveBeenCalledWith('POST', '/v1/domains', { domain: 'example.com' })
    expect(result).toEqual(domainWithDns)
  })

  it('add() returns domain record with dns_records', async () => {
    vi.mocked(http.request).mockResolvedValueOnce(domainWithDns)

    const result = await domains.add('example.com')

    expect(result.dns_records).toBeDefined()
    expect(result.dns_records).toHaveLength(2)
    expect(result.dns_records[0].type).toBe('TXT')
    expect(result.dns_records[1].type).toBe('CNAME')
  })

  it('verify(id) calls POST /v1/domains/{id}/verify', async () => {
    const verifiedDomain = { ...domainWithDns, status: 'verified' as const }
    vi.mocked(http.request).mockResolvedValueOnce(verifiedDomain)

    const result = await domains.verify('dom_1')

    expect(http.request).toHaveBeenCalledWith('POST', '/v1/domains/dom_1/verify')
    expect(result.status).toBe('verified')
  })

  it('list() calls GET /v1/domains', async () => {
    vi.mocked(http.request).mockResolvedValueOnce([domainRecord])

    const result = await domains.list()

    expect(http.request).toHaveBeenCalledWith('GET', '/v1/domains')
    expect(result).toEqual([domainRecord])
  })

  it('remove(id) calls DELETE /v1/domains/{id}', async () => {
    vi.mocked(http.request).mockResolvedValueOnce(undefined)

    await domains.remove('dom_1')

    expect(http.request).toHaveBeenCalledWith('DELETE', '/v1/domains/dom_1')
  })

  it('remove() resolves to void', async () => {
    vi.mocked(http.request).mockResolvedValueOnce(undefined)

    const result = await domains.remove('dom_1')
    expect(result).toBeUndefined()
  })
})
