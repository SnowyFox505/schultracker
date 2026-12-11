import { useEffect, useRef, useState } from 'react'
import { createPortal } from 'react-dom'

// One-time introduction to "Anpassen": it lights up one thing after the other and waits for
// a tap. Steps without `tap` are only explanations and move on with "Weiter". After a tap,
// `pause` leaves the page visible for that long so the change can be seen.
const STEPS = [
  { target: '[data-tour="customize"]', tap: true, pause: 1200, title: 'Neu: deine Startseite', text: 'Du kannst sie jetzt anders einrichten. Tippe auf „Anpassen“.' },
  { target: '[data-tour="preset-new"]', tap: true, pause: 2200, title: 'Die neue Ansicht', text: 'Tippe auf „Neu“ und schau, was sich ändert.' },
  { target: '[data-tour="preset-custom"]', tap: true, pause: 2200, title: 'Dein eigenes Layout', text: 'Tippe jetzt auf „Eigenes“.' },
  { target: '[data-widget]', title: 'Alles verschiebbar', text: 'Am Titel ziehst du ein Feld woandershin. Mit × nimmst du es weg.' },
  { target: '[data-tour="add-widget"]', title: 'Noch mehr Felder', text: 'Hier holst du neue dazu, zum Beispiel Uhr oder Countdown.' },
  { target: '[data-tour="editbar"]', tap: '[data-tour="done"]', title: 'Du entscheidest', text: 'Wähle oben Original, Neu oder Eigenes. Dann tippe hier auf „Fertig“.' },
]

const PAD = 8
const CARD_WIDTH = 320
const CARD_HEIGHT = 210

export default function HomeTour({ onFinish, onSkip }) {
  const [index, setIndex] = useState(0)
  const [box, setBox] = useState(null)
  const [pausing, setPausing] = useState(false)
  const finish = useRef(onFinish)
  const step = STEPS[index]

  useEffect(() => {
    finish.current = onFinish
  })

  // other notices (UpdateBanner) step aside so they don't cover what is being explained
  useEffect(() => {
    document.body.dataset.homeTour = ''
    return () => delete document.body.dataset.homeTour
  }, [])

  // follow the target: the page animates, scrolls and rearranges under the tour
  useEffect(() => {
    let frame
    let scrolled = false
    let last = ''
    const follow = () => {
      const node = document.querySelector(step.target)
      if (node) {
        if (!scrolled) {
          node.scrollIntoView({ block: 'nearest' })
          scrolled = true
        }
        const r = node.getBoundingClientRect()
        const next = { top: r.top - PAD, left: r.left - PAD, width: r.width + 2 * PAD, height: r.height + 2 * PAD, vw: window.innerWidth, vh: window.innerHeight }
        const key = Object.values(next).map(Math.round).join()
        if (key !== last) {
          last = key
          setBox(next)
        }
      }
      frame = requestAnimationFrame(follow)
    }
    follow()
    return () => cancelAnimationFrame(frame)
  }, [step])

  useEffect(() => {
    if (!step.tap) return
    const selector = step.tap === true ? step.target : step.tap
    const onClick = (e) => {
      if (!e.target.closest?.(selector)) return
      // let the tapped button do its work first (no cleanup: the tap itself may re-render the tour)
      setTimeout(() => {
        if (index === STEPS.length - 1) {
          finish.current()
          return
        }
        setPausing(true)
        setTimeout(() => {
          setPausing(false)
          setIndex(index + 1)
        }, step.pause)
      }, 100)
    }
    document.addEventListener('click', onClick, true)
    return () => document.removeEventListener('click', onClick, true)
  }, [step, index])

  if (!box) return null

  // nothing dimmed, taps held back, until the next step appears
  if (pausing) return createPortal(<div className="fixed inset-0 z-[70]" />, document.body)

  const last = index === STEPS.length - 1

  const below = box.top + box.height + 12 + CARD_HEIGHT <= box.vh
  const cardTop = below ? box.top + box.height + 12 : Math.max(12, box.top - CARD_HEIGHT - 12)
  const cardLeft = Math.min(Math.max(12, box.left + box.width / 2 - CARD_WIDTH / 2), box.vw - CARD_WIDTH - 12)
  const bottom = box.top + box.height
  const right = box.left + box.width

  return createPortal(
    <div role="dialog" aria-label="Einführung" aria-live="polite">
      {/* catch taps everywhere except on the lit area */}
      {[
        { top: 0, left: 0, right: 0, height: Math.max(0, box.top) },
        { top: bottom, left: 0, right: 0, bottom: 0 },
        { top: box.top, left: 0, width: Math.max(0, box.left), height: box.height },
        { top: box.top, left: right, right: 0, height: box.height },
      ].map((style, i) => (
        <div key={i} className="fixed z-[70]" style={style} />
      ))}
      {/* explanations are only for looking at: the lit area takes no taps either */}
      {!step.tap && !last && <div className="fixed z-[70]" style={{ top: box.top, left: box.left, width: box.width, height: box.height }} />}
      <div
        aria-hidden="true"
        className="pointer-events-none fixed z-[70] rounded-3xl border-2 border-[var(--color-accent)] transition-all duration-300"
        style={{ top: box.top, left: box.left, width: box.width, height: box.height, boxShadow: '0 0 0 200vmax rgb(0 0 0 / 0.68)' }}
      />
      <div className="fixed z-[71] flex flex-col items-center gap-2 transition-all duration-300" style={{ top: cardTop, left: cardLeft, width: CARD_WIDTH }}>
        <div className="w-full rounded-3xl border border-[var(--color-accent)] bg-[var(--color-surface-2)] p-4 shadow-2xl">
          <p className="mb-1 text-[17px] font-bold">{step.title}</p>
          <p className="text-sm text-[var(--color-ink-dim)]">{step.text}</p>
          <div className="mt-3 flex min-h-10 items-center justify-between gap-3">
            <span aria-label={`Schritt ${index + 1} von ${STEPS.length}`} className="flex gap-1.5">
              {STEPS.map((s, i) => (
                <span key={s.title} className={`h-1.5 rounded-full ${i === index ? 'w-4 bg-[var(--color-accent)]' : 'w-1.5 bg-[var(--color-ink-faint)]'}`} />
              ))}
            </span>
            {/* always in the same corner of the card, also for the final "Fertig" */}
            {(last || !step.tap) && (
              <button
                type="button"
                onClick={() => (last ? onFinish() : setIndex(index + 1))}
                className="min-h-10 rounded-full bg-[var(--color-accent)] px-5 text-sm font-bold text-black"
              >
                {last ? 'Fertig' : 'Weiter'}
              </button>
            )}
          </div>
        </div>
        <button type="button" onClick={onSkip} className="min-h-10 rounded-full bg-black/60 px-4 text-sm font-semibold text-[#fff]">
          Überspringen
        </button>
      </div>
    </div>,
    document.body
  )
}
