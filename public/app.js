const $ = selector => document.querySelector(selector)
const log = $('#log'), input = $('textarea'), alertBox = $('[role=alert]')
const key = localStorage.incident ||= crypto.randomUUID()
let current, handoff

function add(parent, tag, text) {
  const el = document.createElement(tag)
  el.textContent = text
  parent.append(el)
  return el
}

function render({ notes, brief, demo }) {
  $('#mode').textContent = demo ? 'Local demo · rules' : 'Workers AI · Llama 3.3'
  $('#count').textContent = '  /  ' + notes.length + (notes.length === 1 ? ' update' : ' updates')
  log.replaceChildren()
  if (!notes.length) {
    const intro = add(log, 'div', 'Start with an observation or try a sample incident.')
    intro.id = 'welcome'
    for (const [label, sample] of [
      ['↗  Regional checkout errors', '14:05 UTC · Checkout 5xx rose from 0.2% to 8% in Frankfurt after a rollout. London is steady.'],
      ['↗  Login latency spike', '09:30 UTC · Login p99 doubled to 1.8 s in Lisbon. Error rates are unchanged.']
    ]) add(intro, 'button', label).onclick = () => { input.value = sample; input.focus() }
  }
  for (const note of notes) {
    if (note.answering) add(log, 'p', note.answering)
    const item = add(log, 'article', '')
    item.id = 'note-' + note.id
    item.tabIndex = -1
    add(item, 'small', '#' + note.id + '   ·   ' + new Date(note.at).toISOString().slice(11,19) + ' UTC')
    add(item, 'p', note.text)
  }
  if (brief) {
    add(log, 'b', demo ? 'Demo assistant' : 'Shiftlog')
    add(log, 'p', brief.question)
  }
  log.scrollTop = log.scrollHeight
  const panel = $('#brief')
  panel.replaceChildren()
  for (const [title, value] of [
    ['Current impact', brief?.impact ?? 'Waiting for the first report.'],
    ['Next check', brief?.next ?? 'A suggested verification will appear here.'],
    ['Open question', brief?.question ?? 'What do we still need to learn?']
  ]) {
    add(panel, 'h3', title)
    add(panel, 'p', value)
  }
  if (brief) {
    add(panel, 'h3', 'Impact sources')
    for (const id of brief.sources) add(panel, 'a', '#' + id).href = '#note-' + id
    handoff = (demo ? 'DEMO · ' : '') + panel.innerText + '\n\n' +
      notes.filter(n => brief.sources.includes(n.id)).map(n => '#' + n.id + ' ' + n.text).join('\n')
  }
}

async function sync(method = 'GET') {
  alertBox.textContent = ''
  input.disabled = $('#send').disabled = $('#clear').disabled = $('#copy').disabled = true
  $('#send').textContent = 'Working…'
  try {
    const res = await fetch('/api/incident', {
      method, headers: { 'X-Incident': key, 'If-Match': current?.version ?? 'empty', 'Content-Type': 'application/json' },
      body: method === 'POST' ? JSON.stringify({ text: input.value }) : undefined
    })
    const data = await res.json()
    if (!res.ok) {
      if (res.status === 409) {
        const refresh = await fetch('/api/incident', { headers: { 'X-Incident': key } })
        if (refresh.ok) render(current = await refresh.json())
      }
      throw Error(data.error)
    }
    current = data
    render(data)
    if (method === 'POST') input.value = ''
  } catch (error) {
    alertBox.textContent = error.message || 'Connection failed. Reload to reconnect.'
  } finally {
    $('#send').textContent = 'Send ↑'
    input.disabled = $('#send').disabled = !current
    $('#clear').disabled = $('#copy').disabled = !current?.brief
    if (method === 'POST') input.focus()
  }
}

$('form').onsubmit = event => { event.preventDefault(); sync('POST') }
input.onkeydown = event => {
  if (event.key === 'Enter' && !event.shiftKey && !event.isComposing) {
    event.preventDefault()
    $('form').requestSubmit()
  }
}
$('#clear').onclick = () => {
  if (confirm('Delete all saved notes and the brief for this incident?')) sync('DELETE')
}
$('#copy').onclick = async () => {
  try {
    await navigator.clipboard.writeText(handoff)
    $('#copy').textContent = 'Copied'
    setTimeout(() => $('#copy').textContent = 'Copy brief', 1600)
  } catch { alertBox.textContent = 'Clipboard unavailable. Select the brief to copy it.' }
}
sync()
