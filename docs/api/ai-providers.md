# AI Providers API Reference

> Multi-provider BYOK (Bring Your Own Key) AI abstraction with
> AES-256-GCM key encryption at rest, key rotation tracking,
> and unified text generation routing.

**Source files:**

| Module           | Path                                     |
| ---------------- | ---------------------------------------- |
| Provider Service | `apps/web/services/aiProviderService.ts` |
| Provider Configs | `packages/ai-core/src/providers.ts`      |
| Key Encryption   | `apps/web/services/cryptoService.ts`     |

---

## Providers

Four cloud AI providers are supported. Users bring their own API keys
(BYOK model -- no server-side key management).

| Provider      | ID          | Text, JSON, deep dive | Photo diagnosis | Strain images |
| ------------- | ----------- | --------------------- | --------------- | ------------- |
| Google Gemini | `gemini`    | yes                   | yes             | yes           |
| OpenAI        | `openai`    | yes                   | no              | no            |
| xAI (Grok)    | `xai`       | yes                   | no              | no            |
| Anthropic     | `anthropic` | yes                   | no              | no            |

`packages/ai-core/src/providers.ts` is the only file that names cloud models, with
their prices, the vendor pages they were checked against and the date of that check.
To change a model, edit it there; do not repeat ids in services, tests or docs.

A request goes to the selected provider or to none. If that provider has no `photo`
or `image` model, the call rejects with `CloudTaskUnsupportedError`
(`services/ai/cloudTaskSupport.ts`); the photo dialog then offers the on-device diagnosis.

---

## PROVIDER_CONFIGS

```typescript
import { PROVIDER_CONFIGS } from '@cannaguide/ai-core'
```

```typescript
type AiProvider = 'gemini' | 'openai' | 'xai' | 'anthropic'

interface AiProviderConfig {
    id: AiProvider
    label: string
    keyPattern: RegExp // Regex for key format validation
    placeholder: string // UI placeholder (e.g. "AQ.... / AIza...")
    keyStorageKey: string // IndexedDB encryption key name
    getKeyUrl: string // URL to obtain an API key
    // A missing `photo` or `image` means the app cannot do it with this provider.
    models: Record<'text' | 'json' | 'deepDive', CloudModelUse> &
        Partial<Record<'photo' | 'image', CloudModelUse>>
}

interface CloudModelUse {
    model: string
    effort?: 'low' | 'medium' // how much the model thinks; omitted: its own default
}
```

### Key Patterns

| Provider  | Pattern                                                   | Example               |
| --------- | --------------------------------------------------------- | --------------------- |
| Gemini    | `/^(?:AIza[0-9A-Za-z_-]{20,}\|AQ\.[0-9A-Za-z_.-]{20,})$/` | `AQ....` or `AIza...` |
| OpenAI    | `/^sk-[A-Za-z0-9_-]{20,}$/`                               | `sk-...`              |
| xAI       | `/^xai-[A-Za-z0-9_-]{20,}$/`                              | `xai-...`             |
| Anthropic | `/^sk-ant-[A-Za-z0-9_-]{20,}$/`                           | `sk-ant-...`          |

### Pricing

`getCloudModelPrice(model)` returns USD per 1M input and output tokens, or `undefined`
for an unknown model. Thinking counts as output, at its own price where the vendor has one.

---

## aiProviderService

### Provider Selection

```typescript
getActiveProviderId(): AiProvider
setActiveProviderId(provider: AiProvider): void
getActiveProviderConfig(): AiProviderConfig
getAllProviders(): AiProviderConfig[]
getProviderConfig(id: AiProvider): AiProviderConfig
```

Active provider is stored in `localStorage` under key
`'cg.ai.activeProvider'`. Defaults to `'gemini'`.

### Key Management

```typescript
async getProviderApiKey(provider: AiProvider): Promise<string | null>
async setProviderApiKey(provider: AiProvider, apiKey: string): Promise<void>
async clearProviderApiKey(provider: AiProvider): Promise<void>
async clearAllProviderApiKeys(): Promise<void>
async getMaskedProviderApiKey(provider: AiProvider): Promise<string | null>
```

Keys are encrypted with AES-256-GCM via `cryptoService` before
storage. `getMaskedProviderApiKey()` returns a masked representation
(e.g. `AIza...XYZ`) without exposing the full key.

### Key Validation

```typescript
isValidProviderKeyFormat(provider: AiProvider, apiKey: string): boolean
```

Validates against the provider's `keyPattern` regex. Does not make
network calls -- format check only.

### Key Rotation

```typescript
getProviderKeyMetadata(provider: AiProvider): AiProviderKeyMetadata | null
isProviderKeyRotationDue(provider: AiProvider): boolean
```

```typescript
interface AiProviderKeyMetadata {
    updatedAt: number // Timestamp of last key update
}

const KEY_ROTATION_WINDOW_MS = 90 * 24 * 60 * 60 * 1000 // 90 days
```

`isProviderKeyRotationDue()` returns `true` when the key has not been
updated within the rotation window.
It drives a warning in the settings only: a due key keeps working and is never
deleted by the app. A stored Gemini key is overwritten only after the new one has
passed the live test; the other providers are checked for format.

### Text Generation

```typescript
async generateTextWithProvider(
    provider: AiProvider,
    systemPrompt: string,
    userPrompt: string,
    task: 'text' | 'json' | 'deepDive',
    maxTokens: number,
    reservation: MonthlyBudgetReservation,
): Promise<string>
```

Routes to provider-specific API:

- **Gemini:** Uses `geminiService` directly (Google AI SDK)
- **OpenAI / xAI:** OpenAI-compatible chat completions endpoint
  (`/v1/chat/completions`). xAI shares the same format at
  `api.x.ai/v1`.
- **Anthropic:** Uses the Messages API (`/v1/messages`) with
  system prompt in dedicated field.

The `json` and `deepDive` tasks set `response_format: { type: 'json_object' }` for
OpenAI-compatible providers. `maxTokens` is the length of the answer; the request adds
`THINKING_TOKEN_ALLOWANCE`, because thinking counts against the same limit.

Gemini and OpenAI requests carry `store: false`, so they stay out of the project's
request logs. The vendors' own retention rules still apply.

**Rate limit handling:** Reads `Retry-After` header on 429 responses.
Falls back to 60s default.

---

## Integration Points

### AI Facade

Components never call `aiProviderService` directly. The
`aiFacade.aiService` routes all AI requests through the active
provider:

```typescript
import { aiService } from '@/services/aiFacade'

// This internally calls aiProviderService.generateTextWithProvider()
const result = await aiService.getPlantAdvice(plant, question)
```

### Rate Limiter

`aiRateLimiter.ts` enforces a 10 req/min sliding window across all
providers. Provider-specific rate limits (429 Retry-After) are handled
within `aiProviderService`.

### Cost Tracking

`aiRateLimiter.ts` also tracks token usage via `reportActualUsage()`
for monthly budget monitoring.

---

## Security

- API keys encrypted at rest with AES-256-GCM (`cryptoService.ts`)
- Keys never logged or sent to telemetry
- `isLocalOnlyMode()` guard prevents all outbound API calls when enabled
- Input sanitized with DOMPurify before AI transmission
- 30+ regex patterns block prompt injection attempts
