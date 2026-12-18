import { createHmac, timingSafeEqual } from 'node:crypto'

type VerifyParams = {
  payload: string
  signature: string
  secret: string
  tolerance?: number
}

/**
 * Verify the signature of an incoming MailEdge webhook payload.
 * Use this in your webhook endpoint to ensure the request is from MailEdge.
 *
 * @param params.payload - Raw request body as string
 * @param params.signature - X-MailEdge-Signature header value
 * @param params.secret - Webhook signing secret from dashboard
 * @param params.tolerance - Max age in seconds (default: 300)
 * @returns true if valid, false if invalid or expired
 */
export function verifyWebhookSignature(params: VerifyParams): boolean {
  const { payload, signature, secret, tolerance = 300 } = params

  const parts = parseSignature(signature)
  if (!parts) return false

  const { timestamp, v1 } = parts

  const now = Math.floor(Date.now() / 1000)
  if (Math.abs(now - timestamp) > tolerance) return false

  const signedPayload = `${timestamp}.${payload}`
  const expectedSig = createHmac('sha256', secret).update(signedPayload).digest('hex')

  try {
    return timingSafeEqual(Buffer.from(v1), Buffer.from(expectedSig))
  } catch {
    return false
  }
}

function parseSignature(header: string): { timestamp: number; v1: string } | null {
  const pairs: Record<string, string> = {}
  for (const part of header.split(',')) {
    const [key, value] = part.split('=', 2)
    if (key && value) pairs[key] = value
  }

  const t = pairs.t
  const v1 = pairs.v1

  if (!t || !v1) return null

  const timestamp = parseInt(t, 10)
  if (Number.isNaN(timestamp)) return null

  return { timestamp, v1 }
}
