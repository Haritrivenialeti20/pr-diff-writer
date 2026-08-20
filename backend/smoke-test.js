const assert = require('assert')
const http = require('http')
const { app, validateDiff, demoDescription, buildPrompt } = require('./server')

assert.match(validateDiff('short'), /20 characters/)
assert.strictEqual(validateDiff('diff --git a/a.js b/a.js\n+const shipped = true'), null)
assert.match(demoDescription('diff --git a/src/a.js b/src/a.js\n+const shipped = true'), /src\/a.js/)
assert.match(buildPrompt('diff --git a/a.js b/a.js'), /exactly these headings/)

process.env.DEMO_MODE = 'true'
const server = app.listen(0, async () => {
  const { port } = server.address()
  const request = (path, options = {}) => new Promise((resolve, reject) => {
    const req = http.request({ hostname: '127.0.0.1', port, path, method: options.method || 'GET', headers: options.body ? { 'Content-Type': 'application/json' } : {} }, (res) => {
      let body = ''
      res.on('data', (chunk) => { body += chunk })
      res.on('end', () => resolve({ status: res.statusCode, body }))
    })
    req.on('error', reject)
    if (options.body) req.write(JSON.stringify(options.body))
    req.end()
  })

  try {
    const health = await request('/health')
    assert.strictEqual(health.status, 200)
    assert.strictEqual(JSON.parse(health.body).status, 'ok')

    const frontend = await request('/')
    assert.strictEqual(frontend.status, 200)
    assert.match(frontend.body, /PR Diff Writer/)

    const invalid = await request('/api/generate', { method: 'POST', body: { diff: 'no' } })
    assert.strictEqual(invalid.status, 400)

    const generated = await request('/api/generate', { method: 'POST', body: { diff: 'diff --git a/src/a.js b/src/a.js\n+const shipped = true' } })
    assert.strictEqual(generated.status, 200)
    assert.strictEqual(JSON.parse(generated.body).demo, true)

    console.log('Smoke test passed: validation, health, frontend hosting, demo generation, and error handling.')
  } finally {
    server.close()
  }
})
