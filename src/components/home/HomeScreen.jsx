import { useEffect, useState } from 'react'
import { Link, useSearchParams } from 'react-router-dom'
import { HeroCard, StatChip, UpcomingTile, Section, EmptyNote, shortDue } from './pieces'
import WidgetGrid from './WidgetGrid'
import HomeTour from './HomeTour'
import { PhoneEditor, PhoneWidgets } from './PhoneHome'
import { WIDGETS } from './widgets'
import { WidgetSettings } from './gradeWidgets'
import WidgetPreview from './WidgetPreview'
import PageTransition from '../PageTransition'
import ActionToast from '../ActionToast'
import Sheet from '../Sheet'
import { TaskIcon, ClockIcon, GridIcon, NoteIcon, ProjectIcon } from '../navIcons'
import { useAuth } from '../../context/AuthContext'
import { useFeedback } from '../../lib/useFeedback'
import { useMediaQuery } from '../../lib/useMediaQuery'
import { GAP, PRESETS, newInstanceId, arrange, columnsFor, setCustom, setPreset, startFrom, useHomeLayout, setPhoneItems, usePhoneLayout } from '../../lib/homeLayout'
import { daysUntil } from '../../lib/projects'
import { subjectColor } from '../../lib/constants'
import { TILE, PRESS } from '../../lib/tile'

const PRESET_NAMES = [
  ['original', 'Original'],
  ['new', 'Neu'],
  ['custom', 'Eigenes'],
]

export default function HomeScreen({ data }) {
  // phones have their own one-column layout; the presets are for iPad and computer
  const wide = useMediaQuery('(width >= 48rem)')
  const { preset, custom } = useHomeLayout()
  const phone = usePhoneLayout()
  // "Aussehen" in the settings links here with ?anpassen=1
  const [params, setParams] = useSearchParams()
  const [editingWanted, setEditing] = useState(() => params.has('anpassen'))
  useEffect(() => {
    if (params.has('anpassen')) setParams({}, { replace: true })
  }, [params, setParams])
  const [adding, setAdding] = useState(false)
  const [configFor, setConfigFor] = useState(null)
  const [preview, setPreview] = useState(null)
  const [width, setWidth] = useState(0)
  const { toast, removeWithUndo } = useFeedback()

  const { profile, justOnboarded, updateUserProfile } = useAuth()
  // the introduction to "Anpassen": null, { before: preset } while it runs, or 'done'
  const [tour, setTour] = useState(null)
  const tourDue = wide && profile && !profile.homeTourSeen && !justOnboarded && !editingWanted

  // once per account, not per device: noted as seen as soon as it appears
  if (tourDue && !tour) setTour({ before: preset })
  const touring = Boolean(tour && tour !== 'done')
  useEffect(() => {
    if (touring) updateUserProfile({ homeTourSeen: true }).catch(() => {})
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [touring])

  function endTour(skipped) {
    // skipping puts the page back the way it was
    if (skipped) setPreset(tour.before)
    setEditing(false)
    setAdding(false)
    setTour('done')
  }

  const editing = wide && editingWanted
  const phoneEditing = !wide && editingWanted
  const classic = preset === 'original'
  const layout = preset === 'custom' ? custom : PRESETS.new
  const canEdit = editing && preset === 'custom'

  const widgetData = {
    ...data,
    onCheckOff: (item) => removeWithUndo('Abgehakt', () => data.checkOff(item), () => data.uncheck(item)),
  }

  function replaceWith(from, name) {
    const before = custom
    removeWithUndo(
      `Mit „${name}“ neu begonnen`,
      () => startFrom(from),
      () => setCustom(before)
    )
  }

  // `ready`: set up in the preview (id and size), so no settings window afterwards
  function add(base, ready) {
    // widgets that can come several times get an id of their own
    const id = ready?.id || (WIDGETS[base].multi ? newInstanceId(base) : base)
    // goes to the end of the column that is shortest right now
    const cols = columnsFor(width, custom.cols)
    const nodes = [...document.querySelectorAll('[data-widget]')]
    const heights = Object.fromEntries(nodes.map((n) => [n.dataset.widget, n.offsetHeight]))
    const { bottoms } = arrange(custom.items, cols, heights, GAP)
    const x = bottoms.indexOf(Math.min(...bottoms))
    setCustom({ ...custom, items: [...custom.items, { id, x, w: 1, size: ready?.size || 'm' }] })
    setAdding(false)
    if (!ready && WIDGETS[base].fields) setConfigFor(id)
    setTimeout(() => document.querySelector(`[data-widget="${id}"]`)?.scrollIntoView({ behavior: 'smooth', block: 'nearest' }), 350)
  }

  function removeFromPhone(id) {
    const before = phone.items
    removeWithUndo(
      'Entfernt',
      () => setPhoneItems(before.filter((x) => x !== id)),
      () => setPhoneItems(before)
    )
  }

  const missing = custom ? Object.keys(WIDGETS).filter((id) => WIDGETS[id].multi || !custom.items.some((i) => i.id === id)) : []

  return (
    <>
      <PageTransition>
        <div className="flex items-start justify-between gap-4">
          <div className="min-w-0">
            <p className="pr-24 text-[16px] font-semibold text-[var(--color-ink-dim)] md:pr-0 md:text-lg">{greeting()}</p>
            <h1 className="mb-6 break-words pr-24 font-[var(--font-display)] md:pr-0 text-4xl font-extrabold leading-tight md:mb-8 md:text-5xl">
              {data.name}
            </h1>
          </div>
          {wide && !editing && (
            <button type="button" data-tour="customize" onClick={() => setEditing(true)} className={`mt-1 flex min-h-11 shrink-0 items-center gap-2 px-4 text-sm font-semibold ${TILE} ${PRESS}`}>
              <GridIcon />
              Anpassen
            </button>
          )}
        </div>

        {editing && (
          <div data-tour="editbar" className="glass-bar sticky top-[calc(env(safe-area-inset-top)+0.5rem)] z-30 mb-5 flex flex-wrap items-center gap-2 rounded-3xl p-2">
            <Segments label="Layout" tour="preset" value={preset} options={PRESET_NAMES} onChange={setPreset} />
            {canEdit ? (
              <>
                {/* only a big screen has a choice; smaller ones fit two columns or one anyway */}
                {width >= 1000 && (
                  <Segments label="Spalten" value={custom.cols} options={[[2, '2 Spalten'], [3, '3 Spalten']]} onChange={(cols) => setCustom({ ...custom, cols })} />
                )}
                <button type="button" data-tour="add-widget" onClick={() => !touring && setAdding(true)} className="min-h-10 rounded-full bg-[var(--color-surface-2)] px-4 text-sm font-semibold">
                  + Widget
                </button>
              </>
            ) : (
              <p className="px-2 text-sm text-[var(--color-ink-dim)]">Zum Verschieben und Ändern „Eigenes“ wählen.</p>
            )}
            <button
              type="button"
              data-tour="done"
              onClick={() => {
                setEditing(false)
                setAdding(false)
              }}
              className="ml-auto min-h-10 rounded-full bg-[var(--color-accent)] px-5 text-sm font-bold text-black"
            >
              Fertig
            </button>
            {canEdit && (
              <p className="flex w-full flex-wrap items-center gap-x-3 px-2 text-xs text-[var(--color-ink-faint)]">
                Am Titel ziehen zum Verschieben. Neu anfangen mit:
                <button type="button" onClick={() => replaceWith('original', 'Original')} className="min-h-8 font-semibold text-[var(--color-accent)]">
                  Original
                </button>
                <button type="button" onClick={() => replaceWith('new', 'Neu')} className="min-h-8 font-semibold text-[var(--color-accent)]">
                  Neu
                </button>
              </p>
            )}
          </div>
        )}

        {phoneEditing && <PhoneEditor preset={phone.preset} items={phone.items} sizes={phone.sizes} data={widgetData} onDone={() => setEditing(false)} onRemove={removeFromPhone} onConfigure={setConfigFor} />}

        {!wide ? (
          !phoneEditing && (
            <>
              {phone.preset === 'custom' ? <PhoneWidgets items={phone.items} sizes={phone.sizes} data={widgetData} /> : <Classic data={data} />}
              <button
                type="button"
                onClick={() => {
                  setEditing(true)
                  document.querySelector('h1')?.scrollIntoView({ block: 'end' })
                }}
                className={`mt-5 flex min-h-12 w-full items-center justify-center gap-2 text-sm font-semibold text-[var(--color-ink-dim)] ${TILE} ${PRESS}`}
              >
                <GridIcon />
                Startseite anpassen
              </button>
            </>
          )
        ) : classic ? (
          <Classic data={data} />
        ) : (
          <>
            <WidgetGrid key={preset} layout={layout} data={widgetData} editing={canEdit} onChange={setCustom} onWidth={setWidth} onConfigure={setConfigFor} />
            {layout.items.length === 0 && (
              <div className={`p-8 text-center ${TILE}`}>
                <p className="mb-3 text-[var(--color-ink-dim)]">Hier ist noch nichts drauf.</p>
                <button
                  type="button"
                  onClick={() => {
                    setEditing(true)
                    setAdding(true)
                  }}
                  className="min-h-11 font-semibold text-[var(--color-accent)]"
                >
                  + Widget hinzufügen
                </button>
              </div>
            )}
          </>
        )}
      </PageTransition>

      <ActionToast toast={toast} />
      <WidgetSettings id={configFor} onClose={() => setConfigFor(null)} />

      {wide && touring && <HomeTour onFinish={() => endTour(false)} onSkip={() => endTour(true)} />}

      <Sheet open={adding && canEdit} onClose={() => setAdding(false)} title="Widget hinzufügen">
        {missing.length === 0 && <p className="text-sm text-[var(--color-ink-dim)]">Alle Widgets sind schon drauf.</p>}
        <div className="flex flex-col gap-2">
          {missing.map((id) => (
            <div key={id} className="flex min-h-14 items-center rounded-2xl bg-[var(--color-surface-2)]">
              <button type="button" onClick={() => add(id)} className="flex min-h-14 min-w-0 flex-1 items-center justify-between gap-3 py-2.5 pl-4 text-left">
                <span className="min-w-0">
                  <span className="block font-semibold">{WIDGETS[id].name}</span>
                  <span className="block text-xs text-[var(--color-ink-faint)]">{WIDGETS[id].hint}</span>
                </span>
                <span aria-hidden="true" className="text-2xl text-[var(--color-accent)]">+</span>
              </button>
              <button
                type="button"
                aria-label={`${WIDGETS[id].name} ansehen`}
                onClick={() => {
                  setAdding(false)
                  setPreview({ base: id, id: WIDGETS[id].multi ? newInstanceId(id) : id, size: 'm' })
                }}
                className="flex h-14 w-14 shrink-0 items-center justify-center text-[var(--color-ink-dim)]"
              >
                <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                  <path d="M2 12s3.6-7 10-7 10 7 10 7-3.6 7-10 7S2 12 2 12z" />
                  <circle cx="12" cy="12" r="3" />
                </svg>
              </button>
            </div>
          ))}
        </div>
      </Sheet>

      <WidgetPreview preview={preview} setPreview={setPreview} defs={WIDGETS} data={widgetData} hasTasks={Boolean(custom?.items.some((i) => i.id === 'tasks'))} onAdd={(p) => add(p.base, p)} />
    </>
  )
}

function Segments({ label, tour, value, options, onChange }) {
  return (
    <div role="group" aria-label={label} className="flex gap-1 rounded-full bg-[var(--color-surface-2)] p-1">
      {options.map(([key, text]) => (
        <button
          key={key}
          type="button"
          aria-pressed={value === key}
          data-tour={tour && `${tour}-${key}`}
          onClick={() => onChange(key)}
          className={`min-h-8 rounded-full px-3.5 text-sm font-semibold transition-colors ${
            value === key ? 'bg-[var(--color-accent)] text-black' : 'text-[var(--color-ink-faint)]'
          }`}
        >
          {text}
        </button>
      ))}
    </div>
  )
}

// The page as it was before there were layouts.
function Classic({ data }) {
  const { hero, periodRange, customColors, subjects, upcoming, openHomework, nextTest } = data
  return (
    <div className="md:grid md:grid-cols-[1.1fr_1fr] md:items-start md:gap-6">
      <div>
        <HeroCard
          hero={hero}
          periodRange={periodRange}
          hasPlan={Object.keys(data.lessons).length > 0}
          notOverYet={data.notOverYet}
          todayEnd={data.todayEnd}
          customColors={customColors}
          loading={data.scheduleLoading}
        />

        <div className="mb-7 grid grid-cols-3 gap-2.5 md:mb-0">
          <StatChip to="/hausaufgaben" i={0} color="var(--color-accent)" icon={TaskIcon} label="Hausaufgaben" value={String(openHomework.length)} />
          <StatChip
            to="/pruefungen"
            i={1}
            color="#60c7ff"
            icon={ClockIcon}
            label="Nächster Test"
            value={nextTest ? shortDue(daysUntil(nextTest.date)) : '—'}
          />
          <StatChip i={2} color="#5be0a0" icon={GridIcon} label="Diese Woche" value={String(data.weekCount)} />
        </div>
      </div>

      <div>
        <Section title="Steht an">
          {upcoming.length === 0 ? (
            <EmptyNote text="Nichts Dringendes in Sicht." />
          ) : (
            <div className="grid grid-cols-2 gap-2.5">
              {upcoming.slice(0, 8).map((item, i, shown) => (
                <UpcomingTile
                  key={item.id}
                  item={item}
                  i={i}
                  // the most urgent one is wide; a leftover single tile fills its row too
                  wide={i === 0 || (i === shown.length - 1 && shown.length % 2 === 0)}
                  color={subjectColor(item.subjectName, subjects, customColors)}
                />
              ))}
            </div>
          )}
        </Section>

        <Link to="/notizen" className={`mt-2.5 flex items-center gap-3 p-3.5 text-[15px] font-semibold md:hidden ${TILE} ${PRESS}`}>
          <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-[#6ee7a126] text-[#6ee7a1]">
            <NoteIcon />
          </span>
          <span className="flex-1">Notizen</span>
          <span aria-hidden="true" className="text-[var(--color-ink-faint)]">›</span>
        </Link>

        {/* mobile has no Projekte tab, so this is the way in */}
        <Link to="/projekte" className={`mt-2.5 flex items-center gap-3 p-3.5 text-[15px] font-semibold md:hidden ${TILE} ${PRESS}`}>
          <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-[#a78bfa26] text-[#a78bfa]">
            <ProjectIcon />
          </span>
          <span className="flex-1">Projekte</span>
          <span aria-hidden="true" className="text-[var(--color-ink-faint)]">›</span>
        </Link>
      </div>
    </div>
  )
}

function greeting() {
  const h = new Date().getHours()
  if (h < 11) return 'Guten Morgen'
  if (h < 17) return 'Hey'
  return 'Guten Abend'
}
