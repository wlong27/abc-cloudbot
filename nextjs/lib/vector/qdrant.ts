import OpenAI from 'openai'

interface VectorPoint {
  id: string
  vector: number[]
  payload: Record<string, unknown>
}

// Module-level store persists across API route calls within the same Node.js process
const store: VectorPoint[] = []

const BATCH_SIZE = 100 // OpenAI embeddings API max per request
const MAX_TEXT_CHARS = 8000

function cosineSimilarity(a: number[], b: number[]): number {
  let dot = 0, normA = 0, normB = 0
  for (let i = 0; i < a.length; i++) {
    dot += a[i] * b[i]
    normA += a[i] * a[i]
    normB += b[i] * b[i]
  }
  const denom = Math.sqrt(normA) * Math.sqrt(normB)
  return denom === 0 ? 0 : dot / denom
}

async function embedBatch(texts: string[], apiKey: string): Promise<number[][]> {
  const openai = new OpenAI({ apiKey })
  const res = await openai.embeddings.create({
    model: 'text-embedding-3-small',
    input: texts,
  })
  // Results are returned in order
  return res.data.map(d => d.embedding)
}

export async function embedDocuments(
  items: Record<string, unknown>[],
  keyField: string,
  metadata: Record<string, unknown> = {},
  apiKey: string
): Promise<number> {
  if (items.length === 0) return 0

  const texts = items.map(item =>
    String(item[keyField] ?? JSON.stringify(item)).slice(0, MAX_TEXT_CHARS)
  )

  const allVectors: number[][] = []
  for (let i = 0; i < texts.length; i += BATCH_SIZE) {
    const batch = texts.slice(i, i + BATCH_SIZE)
    const vectors = await embedBatch(batch, apiKey)
    allVectors.push(...vectors)
  }

  const points: VectorPoint[] = items.map((item, i) => ({
    id: crypto.randomUUID(),
    vector: allVectors[i],
    payload: { ...item, ...metadata },
  }))

  store.push(...points)
  return points.length
}

export async function retrieveContext(
  query: string,
  apiKey: string,
  limit = 5
): Promise<Record<string, unknown>[]> {
  if (store.length === 0) return []
  const [queryVec] = await embedBatch([query.slice(0, MAX_TEXT_CHARS)], apiKey)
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

export function getStoreStats(): { total: number; bySource: Record<string, number> } {
  const bySource: Record<string, number> = {}
  for (const p of store) {
    const src = String(p.payload.url ?? 'unknown')
    bySource[src] = (bySource[src] ?? 0) + 1
  }
  return { total: store.length, bySource }
}

export function clearStore(): void {
  store.length = 0
}
