import { NextRequest } from 'next/server'
import { retrieveContext } from '@/lib/vector/qdrant'
import OpenAI from 'openai'
import type { ChatMessage, RetrievedDoc } from '@/types'

export async function POST(req: NextRequest) {
  const { message, history, apiKey: clientKey } = await req.json() as {
    message: string
    history: ChatMessage[]
    apiKey?: string
  }

  const apiKey = clientKey || process.env.OPENAI_API_KEY
  if (!apiKey) {
    return new Response(JSON.stringify({ error: 'Missing OpenAI API key' }), { status: 400 })
  }

  const docs: RetrievedDoc[] = await retrieveContext(message, apiKey)

  let context = ''
  for (const doc of docs) {
    const name = doc.url ? String(doc.url) : 'UNKNOWN'
    let passage: string
    if (doc.content) {
      passage = String(doc.content)
    } else {
      const { url: _url, ...rest } = doc
      passage = Object.entries(rest).map(([k, v]) => `${k}: ${v}`).join(' | ')
    }
    context += `\n<NAME> ${name} </NAME>\n<PASSAGE> ${passage} </PASSAGE>\n`
  }

  const systemPrompt = `You are a helpful cloud security assistant.
Use the AWS resource information in <PASSAGE> tags and chat history to answer the user's question.
Each passage has a <NAME> which is the source. After your answer, leave a blank line and list sources as:
SOURCES: source1, source2
If there are no passages, answer to the best of your ability. Do not make up answers.`

  const openai = new OpenAI({ apiKey })

  const stream = await openai.chat.completions.create({
    model: 'gpt-4o-mini',
    stream: true,
    temperature: 0.7,
    messages: [
      { role: 'system', content: systemPrompt },
      ...history.map(m => ({ role: m.role as 'user' | 'assistant', content: m.content })),
      {
        role: 'user',
        content: `Context:\n${context || 'No context available.'}\n\nQuestion: ${message}`,
      },
    ],
  })

  const encoder = new TextEncoder()
  const readable = new ReadableStream({
    async start(controller) {
      for await (const chunk of stream) {
        const text = chunk.choices[0]?.delta?.content ?? ''
        if (text) controller.enqueue(encoder.encode(text))
      }
      controller.close()
    },
  })

  return new Response(readable, {
    headers: { 'Content-Type': 'text/plain; charset=utf-8' },
  })
}
