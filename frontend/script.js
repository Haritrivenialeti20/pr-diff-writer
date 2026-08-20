const diffInput = document.getElementById('diffInput')
const generateBtn = document.getElementById('generateBtn')
const sampleBtn = document.getElementById('sampleBtn')
const copyBtn = document.getElementById('copyBtn')
const output = document.getElementById('output')
const charCount = document.getElementById('charCount')

const sampleDiff = `diff --git a/src/components/TaskCard.jsx b/src/components/TaskCard.jsx
index 1a2b3c..4d5e6f 100644
--- a/src/components/TaskCard.jsx
+++ b/src/components/TaskCard.jsx
@@ -12,8 +12,14 @@ export function TaskCard({ task, onComplete }) {
-  return <button onClick={() => onComplete(task.id)}>Complete</button>
+  const [isSaving, setIsSaving] = useState(false)
+  async function handleComplete() {
+    setIsSaving(true)
+    await onComplete(task.id)
+    setIsSaving(false)
+  }
+  return <button disabled={isSaving} onClick={handleComplete}>
+    {isSaving ? 'Saving…' : 'Complete'}
+  </button>
 }`

function updateCount() {
  charCount.textContent = `${diffInput.value.length.toLocaleString()} / 50,000`
}

function showOutput(markdown, demo) {
  output.className = 'output rendered'
  output.innerHTML = `<div class="result-badge">${demo ? 'DEMO MODE' : 'GENERATED'}</div><pre></pre>`
  output.querySelector('pre').textContent = markdown
  copyBtn.disabled = false
  copyBtn.dataset.markdown = markdown
}

function showError(message) {
  output.className = 'output error-state'
  output.innerHTML = `<span class="output-mark">!</span><p>${message}</p><small>Nothing was sent until you clicked “Write my PR”.</small>`
  copyBtn.disabled = true
}

async function generateDescription() {
  generateBtn.disabled = true
  generateBtn.innerHTML = 'Writing… <span class="spinner"></span>'
  output.className = 'output loading'
  output.innerHTML = '<span class="output-mark">✦</span><p>Reading the diff…</p><small>Turning implementation details into review context.</small>'
  try {
    const response = await fetch('/api/generate', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ diff: diffInput.value }),
    })
    const data = await response.json()
    if (!response.ok) throw new Error(data.error || 'Could not generate a description.')
    showOutput(data.description, data.demo)
  } catch (error) {
    showError(error.message)
  } finally {
    generateBtn.disabled = false
    generateBtn.innerHTML = 'Write my PR <span>↗</span>'
  }
}

diffInput.addEventListener('input', updateCount)
sampleBtn.addEventListener('click', () => { diffInput.value = sampleDiff; updateCount(); diffInput.focus() })
generateBtn.addEventListener('click', generateDescription)
copyBtn.addEventListener('click', async () => {
  await navigator.clipboard.writeText(copyBtn.dataset.markdown || '')
  copyBtn.textContent = 'Copied ✓'
  setTimeout(() => { copyBtn.textContent = 'Copy markdown' }, 1400)
})
