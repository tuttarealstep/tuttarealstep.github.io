import { setTimeout } from 'node:timers/promises'

const TIMEOUT = 120_000
const RETRY_DELAY = 5_000

export type Fetch = (url: string, options: RequestInit) => Promise<Response>
export type OpenRouter = ReturnType<typeof createOpenRouter>

/** The OpenRouter calls the painting needs. `request` and `retryDelay` are replaceable in tests. */
export function createOpenRouter(apiKey: string | undefined, request: Fetch = fetch, retryDelay = RETRY_DELAY) {
  if (!apiKey?.trim()) throw Error('Missing OPENROUTER_API_KEY')

  async function post(endpoint: string, body: { model: string, [name: string]: unknown }) {
    const send = () => request('https://openrouter.ai/api/v1/' + endpoint, {
      method: 'POST',
      signal: AbortSignal.timeout(TIMEOUT),
      headers: { 'Authorization': 'Bearer ' + apiKey, 'Content-Type': 'application/json' },
      body: JSON.stringify(body),
    })
    let response = await send()
    // Retry only refused requests: one that timed out may still be billed.
    if (response.status === 429 || response.status >= 500) {
      await setTimeout(retryDelay)
      response = await send()
    }
    if (!response.ok) throw Error(`OpenRouter HTTP ${response.status} for ${body.model}`)
    const data = await response.json()
    if (data.error) throw Error('OpenRouter failed for ' + body.model)
    if (Number.isFinite(data.usage?.cost)) console.log(`${body.model}: $${data.usage.cost}`)
    return data
  }

  return {
    /** Asks a chat model, optionally about a WebP image, for a JSON object and returns it as text. */
    async askJson(model: string, prompt: string, image?: Buffer): Promise<string> {
      const content: object[] = [{ type: 'text', text: prompt }]
      if (image) {
        const url = 'data:image/webp;base64,' + image.toString('base64')
        content.push({ type: 'image_url', image_url: { url } })
      }
      const data = await post('chat/completions', {
        model,
        messages: [{ role: 'user', content }],
        response_format: { type: 'json_object' },
        max_tokens: 1200,
      })
      const choice = data.choices?.[0]
      if (choice?.finish_reason !== 'stop' || !choice.message?.content) {
        throw Error('Missing or incomplete answer from ' + model)
      }
      return choice.message.content
    },

    /** Requests one 16:9 image and returns its bytes. */
    async drawImage(model: string, prompt: string) {
      const data = await post('images', {
        model,
        prompt,
        aspect_ratio: '16:9',
        response_format: 'b64_json',
        n: 1,
      })
      const encoded = data.data?.[0]?.b64_json
      if (typeof encoded !== 'string' || !encoded) throw Error('Missing image from ' + model)
      return Buffer.from(encoded, 'base64')
    },
  }
}
