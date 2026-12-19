import { createHmac } from 'node:crypto'

function serviceUrl() {
  if (process.env.VERCEL_ENV === 'production') {
    return 'https://savena-petcare.vercel.app/api/genai'
  }
  if (process.env.GENAI_URL) return new URL('/api/genai', process.env.GENAI_URL)
}

// Sign just this question. Neither the portal token nor visitor headers leave Express.
export async function askReceptionist(message, fallback) {
  const url = serviceUrl()
  const secret = process.env.JWT_SECRET
  if (!url || !secret) return fallback(message)
  const time = String(Date.now())
  const signature = createHmac('sha256', secret).update(`savena-chat-v1:${time}:${message}`).digest('hex')
  try {
    const response = await fetch(url, {
      method: 'POST',
      redirect: 'error',
      headers: { 'Content-Type': 'application/json', 'X-Chat-Time': time, 'X-Chat-Signature': signature },
      body: JSON.stringify({ message }),
      signal: AbortSignal.timeout(49000),
    })
    if (!response.ok) throw new Error(`HTTP ${response.status}`)
    const { answer, status, provider } = await response.json()
    if (typeof answer !== 'string' || !answer.trim() || status === 'llm_error') return fallback(message)
    let kind
    if (['medical', 'output_medical_violation'].includes(status)) kind = 'doctor'
    else if (['knowledge_not_found', 'pricing', 'output_price_violation'].includes(status)) kind = 'contact'
    else if (status === 'success' && /alamat|lokasi|peta|maps/i.test(message)) kind = 'map'
    const model = provider?.startsWith('gemini-') ? provider : undefined
    return { message: answer, kind, status, provider: model ? 'gemini' : provider, model }
  } catch (error) {
    console.warn('Layanan AI tidak tersedia', error.name, error.message.match(/^HTTP \d+$/)?.[0] || '')
    return fallback(message)
  }
}
