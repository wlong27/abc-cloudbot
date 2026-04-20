import OpenAI from 'openai'

interface VectorPoint {
  id: string
  vector: number[]
  payload: Record<string, unknown>
}

// Module-level store persists across API route calls within the same Node.js process
const store: VectorPoint[] = []

function cosineSimilarity(a: number[], b: number[]): number {
  let dot = 0, normA = 0, normB = 0
  for (let i = 0; i < a.length; i++) {
    dot += a[i] * b[i]
    normA += a[i] * a[i]
    normB += b[i] * b[i]
  }
  return dot / (Math.sqrt(normA) * Math.sqrt(normB))
}

async function embedText(text: string, apiKey: string): Promise<number[]> {
  const openai = new OpenAI({ apiKey })
  const res = await openai.embeddings.create({
    model: 'text-embedding-3-small',
    input: text.slice(0, 8000),
  })
  return res.data[0].embedding
}

export async function embedDocuments(
  items: Record<string, unknown>[],
  keyField: string,
  metadata: Record<string, unknown> = {},
  apiKey: string
): Promise<number> {
  const points = await Promise.all(
    items.map(async (item) => {
      const text = String(item[keyField] ?? JSON.stringify(item))
      const vector = await embedText(text, apiKey)
      return {
        id: crypto.randomUUID(),
        vector,
        payload: { ...item, ...metadata },
      }
    })
  )
  store.push(...points)
  return points.length
}

export async function retrieveContext(
  query: string,
  apiKey: string,
  limit = 5
): Promise<Record<string, unknown>[]> {
  if (store.length === 0) return []
  const queryVec = await embedText(query, apiKey)
  const scored = store.map(p => ({
    payload: p.payload,
    score: cosineSimilarity(queryVec, p.vector),
  }))
  scored.sort((a, b) => b.score - a.score)
  return scored.slice(0, limit).map(s => s.payload)
}

export function getEmbeddedCount(): number {
  return store.length
}

export function clearStore(): void {
  store.length = 0
}
