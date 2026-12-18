# @mailedge/node

Official TypeScript SDK for the MailEdge transactional email API.

[![npm version](https://img.shields.io/npm/v/@mailedge/node)](https://www.npmjs.com/package/@mailedge/node)
[![license](https://img.shields.io/npm/l/@mailedge/node)](./LICENSE)

## Installation

```bash
npm install @mailedge/node
# or
pnpm add @mailedge/node
# or
yarn add @mailedge/node
```

## Quick Start

```typescript
import { MailEdge } from '@mailedge/node'

const mailedge = new MailEdge({ apiKey: process.env.MAILEDGE_API_KEY! })

const { id } = await mailedge.emails.send({
  from: 'hello@yourdomain.com',
  to: ['user@example.com'],
  subject: 'Welcome aboard!',
  html: '<h1>Welcome!</h1><p>Thanks for signing up.</p>',
})

console.log(`Email queued: ${id}`)
```

## Configuration

```typescript
const mailedge = new MailEdge({
  apiKey: 'me_live_...', // Required
  baseUrl: 'https://api.mailedge.app', // Optional (default shown)
  timeout: 30000, // Optional, milliseconds (default: 30000)
  maxRetries: 3, // Optional (default: 3)
})
```

Reads (`GET`), updates (`PUT`) and deletes are retried on timeouts, network errors and 408, 425, 429, 500, 502, 503 and 504, with exponential backoff that respects the `Retry-After` header. Creates and sends (`POST`, `PATCH`) are never retried, so an email can't go out twice. After five failures in a row the client stops calling the API for 30 seconds and throws a `MailEdgeError` with the code `CIRCUIT_OPEN`.

## Emails

### Send an email

```typescript
const { id, status } = await mailedge.emails.send({
  from: 'hello@yourdomain.com',
  to: ['user@example.com'],
  subject: 'Order confirmation',
  html: '<h1>Order confirmed</h1>',
  text: 'Order confirmed', // optional plain-text fallback
  reply_to: 'support@yourdomain.com', // optional
  tags: { category: 'order' }, // optional metadata
})
```

### Get email status

```typescript
const email = await mailedge.emails.get('email_id')

console.log(email.status) // 'queued' | 'sending' | 'delivered' | 'bounced' | 'complained' | 'failed'
console.log(email.events) // delivery timeline events
```

### List emails

```typescript
const { data, meta } = await mailedge.emails.list({
  page: 1,
  per_page: 25,
  status: 'delivered',
  from: 'hello@yourdomain.com',
  to: 'user@example.com',
  since: new Date('2025-01-01'),
  until: new Date('2025-12-31'),
})
```

## Domains

### Add a domain

```typescript
const domain = await mailedge.domains.add('yourdomain.com')

// domain.dns_records contains the DNS records you need to configure:
for (const record of domain.dns_records) {
  console.log(`${record.type} ${record.name} -> ${record.value}`)
}
```

### Verify a domain

```typescript
const verified = await mailedge.domains.verify('domain_id')

console.log(verified.spf_verified)
console.log(verified.dkim_verified)
console.log(verified.dmarc_verified)
```

### List all domains

```typescript
const domains = await mailedge.domains.list()
```

### Remove a domain

```typescript
await mailedge.domains.remove('domain_id')
```

## API Keys

### Create an API key

```typescript
const key = await mailedge.apiKeys.create({
  name: 'Production Send Key',
  permissions: 'send', // 'send' | 'full' | 'readonly'
})

// key.key is only returned once -- store it securely
console.log(key.key)
```

### List API keys

```typescript
const keys = await mailedge.apiKeys.list()
// Returns prefix only, never the full key
```

### Revoke an API key

```typescript
await mailedge.apiKeys.revoke('key_id')
```

## Webhooks

### Register a webhook

```typescript
const webhook = await mailedge.webhooks.register({
  url: 'https://yourapp.com/webhooks/mailedge',
  events: ['delivered', 'bounced', 'complained'],
})

// Store webhook.secret for signature verification
```

### List webhooks

```typescript
const webhooks = await mailedge.webhooks.list()
```

### Delete a webhook

```typescript
await mailedge.webhooks.delete('webhook_id')
```

## Suppressions

### Add to suppression list

```typescript
await mailedge.suppressions.add('bounce@example.com', 'hard_bounce')
```

### Remove from suppression list

```typescript
await mailedge.suppressions.remove('bounce@example.com')
```

### List suppressed emails

```typescript
const { data, meta } = await mailedge.suppressions.list({
  page: 1,
  per_page: 50,
})
```

### Check if an email is suppressed

```typescript
const isSuppressed = await mailedge.suppressions.check('bounce@example.com')
```

## Webhook Verification

The SDK includes a standalone webhook signature verifier. Import it from `@mailedge/node/webhook` for minimal bundle size, or from the main entry point.

### Express

```typescript
import express from 'express'
import { verifyWebhookSignature } from '@mailedge/node/webhook'

const app = express()

app.post('/webhooks/mailedge', express.raw({ type: 'application/json' }), (req, res) => {
  const isValid = verifyWebhookSignature({
    payload: req.body.toString(),
    signature: req.headers['x-mailedge-signature'] as string,
    secret: process.env.MAILEDGE_WEBHOOK_SECRET!,
  })

  if (!isValid) {
    return res.status(401).send('Invalid signature')
  }

  const event = JSON.parse(req.body.toString())
  // Handle the event...

  res.status(200).send('OK')
})
```

### Next.js App Router

```typescript
import { verifyWebhookSignature } from '@mailedge/node/webhook'

export async function POST(request: Request) {
  const payload = await request.text()
  const signature = request.headers.get('x-mailedge-signature')!

  const isValid = verifyWebhookSignature({
    payload,
    signature,
    secret: process.env.MAILEDGE_WEBHOOK_SECRET!,
  })

  if (!isValid) {
    return new Response('Invalid signature', { status: 401 })
  }

  const event = JSON.parse(payload)
  // Handle the event...

  return new Response('OK', { status: 200 })
}
```

The signature format is `t=<timestamp>,v1=<hmac-sha256>`. Signatures older than 5 minutes (300 seconds) are rejected by default. You can adjust this with the `tolerance` parameter:

```typescript
verifyWebhookSignature({
  payload,
  signature,
  secret,
  tolerance: 600, // accept signatures up to 10 minutes old
})
```

## Error Handling

The SDK throws typed errors for different failure modes:

```typescript
import {
  MailEdge,
  MailEdgeError,
  AuthError,
  ValidationError,
  RateLimitError,
  QuotaExceededError,
} from '@mailedge/node'

try {
  await mailedge.emails.send({
    /* ... */
  })
} catch (err) {
  if (err instanceof AuthError) {
    // Invalid or revoked API key (HTTP 401)
    console.error('Authentication failed:', err.message)
  }

  if (err instanceof ValidationError) {
    // Invalid request payload (HTTP 422)
    console.error('Validation errors:', err.fields)
    // err.fields is Record<string, string[]>, e.g. { "to": ["Required"] }
  }

  if (err instanceof RateLimitError) {
    // Too many requests (HTTP 429)
    console.error(`Rate limited. Retry after ${err.retryAfter} seconds`)
  }

  if (err instanceof QuotaExceededError) {
    // Monthly send quota exceeded (HTTP 429)
    console.error('Quota exceeded:', err.message)
  }

  if (err instanceof MailEdgeError) {
    // Any other API error
    console.error(err.code, err.status, err.message)
  }
}
```

## Requirements

- **Node.js 24+** (uses the built-in `fetch` API, through [fast-http-client](https://sajanv88.github.io/create-http/))
- Also works in Edge runtimes (anything with global `fetch`): Vercel Edge Functions, Deno, Bun

## Development

You need Node.js 26 (see `.nvmrc`) and pnpm 12.

```bash
pnpm install
pnpm lint && pnpm typecheck && pnpm test && pnpm build
```

Issues and pull requests are welcome. To release, bump `version` in `package.json` and
`SDK_VERSION` in `src/version.ts`, merge to `main`, then push a tag:
`git tag vX.Y.Z && git push origin vX.Y.Z`. The release workflow publishes to npm with
provenance and creates the GitHub Release.

## License

[MIT](./LICENSE). The SDK is open source; the MailEdge server it talks to is free to
self-host under the [MailEdge License](https://docs.mailedge.app/docs/license).
