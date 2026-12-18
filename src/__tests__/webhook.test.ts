import { createHmac } from 'node:crypto'
import { verifyWebhookSignature } from '../webhook.js'

// ---------------------------------------------------------------------------
// Helpers
// ---------------------------------------------------------------------------

const SECRET = 'whsec_test_secret_key'
const PAYLOAD = '{"type":"delivered","data":{"email_id":"email_abc"}}'

function generateSignature(
  payload: string,
  secret: string,
  timestampOverride?: number,
): { signature: string; timestamp: number } {
  const timestamp = timestampOverride ?? Math.floor(Date.now() / 1000)
  const sig = createHmac('sha256', secret).update(`${timestamp}.${payload}`).digest('hex')
  return { signature: `t=${timestamp},v1=${sig}`, timestamp }
}

// ---------------------------------------------------------------------------
// Tests
// ---------------------------------------------------------------------------

describe('verifyWebhookSignature', () => {
  it('returns true for a valid signature', () => {
    const { signature } = generateSignature(PAYLOAD, SECRET)

    const result = verifyWebhookSignature({
      payload: PAYLOAD,
      signature,
      secret: SECRET,
    })

    expect(result).toBe(true)
  })

  it('returns false when the payload has been tampered with', () => {
    const { signature } = generateSignature(PAYLOAD, SECRET)

    const result = verifyWebhookSignature({
      payload: `${PAYLOAD}tampered`,
      signature,
      secret: SECRET,
    })

    expect(result).toBe(false)
  })

  it('returns false when the secret is wrong', () => {
    const { signature } = generateSignature(PAYLOAD, SECRET)

    const result = verifyWebhookSignature({
      payload: PAYLOAD,
      signature,
      secret: 'wrong_secret',
    })

    expect(result).toBe(false)
  })

  it('returns false when the timestamp is expired', () => {
    // Generate a signature with a timestamp from 10 minutes ago
    const oldTimestamp = Math.floor(Date.now() / 1000) - 600
    const { signature } = generateSignature(PAYLOAD, SECRET, oldTimestamp)

    const result = verifyWebhookSignature({
      payload: PAYLOAD,
      signature,
      secret: SECRET,
      tolerance: 0, // zero tolerance means any age is too old
    })

    expect(result).toBe(false)
  })

  it('returns false when t= component is missing', () => {
    const sig = createHmac('sha256', SECRET).update(`12345.${PAYLOAD}`).digest('hex')

    const result = verifyWebhookSignature({
      payload: PAYLOAD,
      signature: `v1=${sig}`,
      secret: SECRET,
    })

    expect(result).toBe(false)
  })

  it('returns false when v1= component is missing', () => {
    const timestamp = Math.floor(Date.now() / 1000)

    const result = verifyWebhookSignature({
      payload: PAYLOAD,
      signature: `t=${timestamp}`,
      secret: SECRET,
    })

    expect(result).toBe(false)
  })

  it('respects custom tolerance (large tolerance allows old timestamps)', () => {
    // 1 hour ago
    const oldTimestamp = Math.floor(Date.now() / 1000) - 3600
    const { signature } = generateSignature(PAYLOAD, SECRET, oldTimestamp)

    const result = verifyWebhookSignature({
      payload: PAYLOAD,
      signature,
      secret: SECRET,
      tolerance: 7200, // 2 hours — should accept the 1-hour-old signature
    })

    expect(result).toBe(true)
  })

  it('returns false for completely malformed signature string', () => {
    const result = verifyWebhookSignature({
      payload: PAYLOAD,
      signature: 'garbage-not-a-signature',
      secret: SECRET,
    })

    expect(result).toBe(false)
  })

  it('returns false when timestamp is not a valid number', () => {
    const sig = createHmac('sha256', SECRET).update(`abc.${PAYLOAD}`).digest('hex')

    const result = verifyWebhookSignature({
      payload: PAYLOAD,
      signature: `t=abc,v1=${sig}`,
      secret: SECRET,
    })

    expect(result).toBe(false)
  })
})
