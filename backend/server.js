const path = require('path')
const express = require('express')
const cors = require('cors')
const dotenv = require('dotenv')
const fetch = require('node-fetch')

dotenv.config()

const app = express()
const PORT = Number.parseInt(process.env.PORT || '3000', 10)
const MODEL = process.env.OPENROUTER_MODEL || 'openai/gpt-4o-mini'
const OPENROUTER_URL = 'https://openrouter.ai/api/v1/chat/completions'

app.use(cors())
app.use(express.json({ limit: '150kb' }))
app.use(express.static(path.join(__dirname, '../frontend')))

app.get('/health', (req, res) => {
  res.json({ status: 'ok', model: MODEL, demoMode: process.env.DEMO_MODE === 'true' })
})

function validateDiff(diff) {
  if (typeof diff !== 'string' || diff.trim().length < 20) return 'Paste a git diff with at least 20 characters.'
  if (diff.length > 50000) return 'Keep the diff under 50,000 characters.'
  return null
}

function demoDescription(diff) {
  const files = [...diff.matchAll(/^diff --git a\/(.+?) b\/(.+)$/gm)].map((match) => match[1])
  const fileSummary = files.length ? files.join(', ') : 'the changed files'
  return `## Summary\n- Updated ${fileSummary}.\n- Captured the implementation changes in a reviewer-friendly format.\n\n## Why\nThis change addresses the requested product work while keeping the patch focused and easy to review.\n\n## Review notes\n- Verify the changed behavior and edge cases.\n- Confirm tests cover the new path.\n\n## Testing\n- Manual verification recommended for the affected flow.`
}

function buildPrompt(diff) {
  return `You are a senior engineer writing a concise, accurate pull request description. Analyze the git diff below. Return Markdown with exactly these headings: ## Summary, ## Why, ## Review notes, ## Testing. Mention concrete files and behavior from the diff. Never invent tests, metrics, or requirements that are not supported by the diff.\n\nGIT DIFF:\n${diff}`
}

app.post('/api/generate', async (req, res) => {
  const { diff } = req.body || {}
  const validationError = validateDiff(diff)
  if (validationError) return res.status(400).json({ error: validationError })

  if (process.env.DEMO_MODE === 'true') return res.json({ description: demoDescription(diff), demo: true })
  if (!process.env.OPENROUTER_API_KEY) {
    return res.status(503).json({ error: 'AI is not configured. Add OPENROUTER_API_KEY to the backend environment.' })
  }

  try {
    const providerResponse = await fetch(OPENROUTER_URL, {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${process.env.OPENROUTER_API_KEY}`,
        'Content-Type': 'application/json',
        'HTTP-Referer': process.env.APP_URL || 'http://localhost:3000',
        'X-Title': 'PR Diff Writer',
      },
      body: JSON.stringify({ model: MODEL, temperature: 0.2, messages: [{ role: 'user', content: buildPrompt(diff) }] }),
    })
    const data = await providerResponse.json()
    if (!providerResponse.ok) {
      console.error('OpenRouter error:', providerResponse.status, data)
      return res.status(502).json({ error: 'The AI provider could not complete this description.' })
    }
    const description = data?.choices?.[0]?.message?.content
    if (!description) return res.status(502).json({ error: 'The AI provider returned an empty description.' })
    return res.json({ description, model: MODEL })
  } catch (error) {
    console.error('Provider request failed:', error.message)
    return res.status(502).json({ error: 'Unable to reach the AI provider.' })
  }
})

if (require.main === module) app.listen(PORT, () => console.log(`PR Diff Writer listening on ${PORT}`))

module.exports = { app, validateDiff, demoDescription, buildPrompt }
