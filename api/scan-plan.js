import { FieldValue } from 'firebase-admin/firestore'
import { adminAuth, adminDb } from './_lib/admin.js'

// Reads a photo of a timetable with Gemini and returns the lessons as JSON.
// Open to every signed-in account (small circle of friends); the daily limit keeps it cheap.
// Google retires model names often, so the list is asked for instead of hard-coded: the "latest"
// aliases first, then the newest stable Flash models; the next one takes over when one fails.
const ALIASES = ['gemini-flash-latest', 'gemini-flash-lite-latest']
const version = (name) => name.match(/gemini-(\d+(?:\.\d+)?)/)?.[1] || '0'
let known = { at: 0, names: [] }

async function candidates() {
  if (Date.now() - known.at > 3_600_000) {
    try {
      const r = await fetch('https://generativelanguage.googleapis.com/v1beta/models?pageSize=200', { headers: { 'x-goog-api-key': process.env.GEMINI_API_KEY } })
      const list = r.ok ? (await r.json()).models || [] : []
      const names = list
        .filter((m) => (m.supportedGenerationMethods || []).includes('generateContent'))
        .map((m) => m.name.replace('models/', ''))
        .filter((n) => /^gemini-[\d.]+-flash(-lite)?$/.test(n))
        .sort((a, b) => Number(version(b)) - Number(version(a)) || a.length - b.length)
      known = { at: Date.now(), names }
    } catch {
      // keep whatever was known
    }
  }
  return [...new Set([...ALIASES, ...known.names])]
}
// Limits (free Gemini tier: the main Flash model allows 5 requests/minute and 20/day for the whole
// project, Flash-Lite roughly 15/minute and 500/day). We stay clearly below that.
const PER_USER_DAY = 3 // scans per account, day = Berlin midnight
const PER_USER_PAUSE = 30 // seconds between two scans of one account
const ALL_SCANS_DAY = 30 // scans over all accounts, Berlin day
const FLASH_DAY = 15 // requests to the main model, Google's day (Pacific time)
const FLASH_MINUTE = 4
const LITE_DAY = 300
const MAX_TRIES = 3
const dayIn = (zone) => new Date().toLocaleDateString('en-CA', { timeZone: zone })
const isLite = (model) => model.includes('lite')
const MAX_BASE64 = 3_000_000 // Vercel allows 4.5 MB bodies

const SCHEMA = {
  type: 'OBJECT',
  properties: {
    lessons: {
      type: 'ARRAY',
      items: {
        type: 'OBJECT',
        properties: {
          day: { type: 'STRING', enum: ['Mo', 'Di', 'Mi', 'Do', 'Fr'] },
          period: { type: 'INTEGER' },
          subject: { type: 'STRING' },
          room: { type: 'STRING' },
          unsure: { type: 'BOOLEAN' },
        },
        required: ['day', 'period', 'subject', 'unsure'],
      },
    },
    subjectColors: {
      type: 'ARRAY',
      items: { type: 'OBJECT', properties: { subject: { type: 'STRING' }, hex: { type: 'STRING' } }, required: ['subject', 'hex'] },
    },
    schoolStart: { type: 'STRING' },
    note: { type: 'STRING' },
  },
  required: ['lessons'],
}

const PROMPT = `Das Bild zeigt einen Schul-Stundenplan (Montag bis Freitag). Lies jede belegte Zelle aus.
- day: Mo, Di, Mi, Do oder Fr
- period: Nummer der Stunde (1, 2, 3, ...) laut Zeile; zählt eine Spalte "Zeit" statt Nummern, nummeriere die Zeilen von oben nach unten ohne Pausen
- subject: Fach, möglichst ausgeschrieben wie im Plan (z. B. "Mathe", "Deutsch")
- room: Raum, sonst leerer Text
- unsure: true, wenn du dir bei Fach oder Position nicht sicher bist
- subjectColors: Ist der Plan farbig, gib für jedes Fach die Hintergrundfarbe seiner Zellen als Hex an (z. B. "#4ade80"), mit dem Fachnamen genau wie in lessons. Ist der Plan schwarz-weiß, lass die Liste leer.
- schoolStart: Beginn der 1. Stunde als "HH:MM", falls auf dem Plan eine Uhrzeit steht, sonst leerer Text.
Lass leere Zellen und Pausen weg. Erfinde nichts. Namen von Personen (Lehrer, Schüler) gehören nicht ins Ergebnis. Schreibe in "note" kurz auf Deutsch, was unklar war.`

export default async function handler(req, res) {
  if (req.method !== 'POST') return res.status(405).json({ error: 'method' })
  let uid
  try {
    const token = (req.headers.authorization || '').replace('Bearer ', '')
    const decoded = await adminAuth.verifyIdToken(token)
    uid = decoded.uid
  } catch {
    return res.status(401).json({ error: 'unauthorized' })
  }
  if (!process.env.GEMINI_API_KEY) return res.status(500).json({ error: 'no-key' })

  const image = String(req.body?.image || '')
  const match = image.match(/^data:(image\/(?:jpeg|png|webp));base64,(.+)$/)
  if (!match || match[2].length > MAX_BASE64) return res.status(400).json({ error: 'bad-image' })

  // Limits, kept in server-only documents (clients cannot read them: no security rule matches).
  const berlin = dayIn('Europe/Berlin')
  const pacific = dayIn('America/Los_Angeles')
  const minute = new Date().toISOString().slice(0, 16)
  const nowMs = Date.now()
  const userRef = adminDb.collection('aiUsage').doc(uid)
  const allRef = adminDb.collection('aiUsage').doc('_all')
  const gate = await adminDb.runTransaction(async (tx) => {
    const [u, a] = await Promise.all([tx.get(userRef), tx.get(allRef)])
    const user = u.exists ? u.data() : {}
    const all = a.exists ? a.data() : {}
    const mine = user.day === berlin ? user.count || 0 : 0
    if (mine >= PER_USER_DAY) return { error: 'limit' }
    const wait = Math.ceil(((user.last || 0) + PER_USER_PAUSE * 1000 - nowMs) / 1000)
    if (wait > 0) return { error: 'cooldown', wait }
    if ((all.berlin === berlin ? all.scans || 0 : 0) >= ALL_SCANS_DAY) return { error: 'busy' }
    const flash = all.pacific === pacific ? all.flash || 0 : 0
    const lite = all.pacific === pacific ? all.lite || 0 : 0
    const perMinute = all.minute === minute ? all.minuteFlash || 0 : 0
    const useFlash = flash < FLASH_DAY && perMinute < FLASH_MINUTE
    if (!useFlash && lite >= LITE_DAY) return { error: 'busy' }
    tx.set(userRef, { day: berlin, count: mine + 1, last: nowMs })
    tx.set(allRef, { ...all, berlin, scans: (all.berlin === berlin ? all.scans || 0 : 0) + 1, pacific, flash, lite, minute, minuteFlash: perMinute }, { merge: true })
    return { useFlash }
  })
  if (gate.error) return res.status(429).json({ error: gate.error, wait: gate.wait })

  // order of the models: main one while its allowance lasts, then Lite
  const all = await candidates()
  const others = all.filter((m) => !ALIASES.includes(m))
  const order = gate.useFlash ? [ALIASES[0], ALIASES[1], others[0]] : [ALIASES[1], others.find(isLite)]
  const tries = [...new Set(order.filter(Boolean))].slice(0, MAX_TRIES)

  const body = JSON.stringify({
    contents: [{ parts: [{ text: PROMPT }, { inline_data: { mime_type: match[1], data: match[2] } }] }],
    generationConfig: { responseMimeType: 'application/json', responseSchema: SCHEMA, temperature: 0.1 },
  })
  let data = null
  let fail = { status: 0, detail: '' }
  let used = null
  for (const model of tries) {
    try {
      const r = await fetch(`https://generativelanguage.googleapis.com/v1beta/models/${model}:generateContent`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', 'x-goog-api-key': process.env.GEMINI_API_KEY },
        body,
      })
      if (r.ok) {
        data = await r.json()
        used = model
        break
      }
      const err = await r.json().catch(() => ({}))
      // the first failure is the telling one (later models often just do not exist)
      if (!fail.detail) fail = { status: r.status, detail: `${model}: ${String(err.error?.message || '').slice(0, 160)}` }
      console.error('scan-plan', model, fail.status, fail.detail)
      // a bad key or request will not get better with another model
      if (r.status === 401 || r.status === 403) break
    } catch (e) {
      fail = { status: 0, detail: String(e.message || e).slice(0, 200) }
      console.error('scan-plan', model, fail.detail)
    }
  }
  if (!data) {
    // a scan that did not happen should not use up the day's allowance
    await Promise.all([
      userRef.update({ count: FieldValue.increment(-1), last: 0 }),
      allRef.update({ scans: FieldValue.increment(-1) }),
    ]).catch(() => {})
    return res.status(502).json({ error: 'ai-failed', status: fail.status, detail: fail.detail })
  }

  // count the request against the model that answered
  await allRef
    .update(isLite(used) ? { lite: FieldValue.increment(1) } : { flash: FieldValue.increment(1), minuteFlash: FieldValue.increment(1) })
    .catch(() => {})

  try {
    const text = data.candidates?.[0]?.content?.parts?.[0]?.text
    const parsed = JSON.parse(text)
    const lessons = (parsed.lessons || [])
      .filter((l) => l && ['Mo', 'Di', 'Mi', 'Do', 'Fr'].includes(l.day) && Number.isInteger(l.period) && l.period >= 1 && l.period <= 8 && String(l.subject || '').trim())
      .map((l) => ({ day: l.day, period: l.period, subject: String(l.subject).trim().slice(0, 40), room: String(l.room || '').trim().slice(0, 20), unsure: !!l.unsure }))
    const subjectColors = (parsed.subjectColors || [])
      .filter((c) => c && /^#[0-9a-fA-F]{6}$/.test(String(c.hex || '')) && String(c.subject || '').trim())
      .map((c) => ({ subject: String(c.subject).trim().slice(0, 40), hex: c.hex.toLowerCase() }))
    const start = String(parsed.schoolStart || '')
    const schoolStart = /^([01]\d|2[0-3]):[0-5]\d$/.test(start) ? start : ''
    res.status(200).json({ lessons, subjectColors, schoolStart, note: String(parsed.note || '').slice(0, 300) })
  } catch {
    res.status(502).json({ error: 'ai-failed' })
  }
}
