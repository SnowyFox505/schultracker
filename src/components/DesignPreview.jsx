import { useLayoutEffect, useRef, useState } from 'react'
import { ClockIcon, GridIcon, TaskIcon } from './navIcons'

const WIDTH = 360
const HEIGHT = 545

const STATS = [
  { icon: TaskIcon, label: 'Hausaufgaben', value: '3', color: 'var(--color-accent)' },
  { icon: ClockIcon, label: 'Nächster Test', value: 'in 4 T.', color: '#60c7ff' },
  { icon: GridIcon, label: 'Diese Woche', value: '5', color: '#5be0a0' },
]

// A tiny, non-interactive Home screen drawn with the given design's own colours.
export default function DesignPreview({ design, name }) {
  const box = useRef(null)
  const [scale, setScale] = useState(0.45)

  useLayoutEffect(() => {
    const el = box.current
    const update = () => setScale(el.clientWidth / WIDTH)
    update()
    const ro = new ResizeObserver(update)
    ro.observe(el)
    return () => ro.disconnect()
  }, [])

  return (
    <div
      ref={box}
      data-design={design}
      aria-hidden="true"
      className="gradient-warm pointer-events-none relative w-full overflow-hidden rounded-[22px] border border-white/10 text-[var(--color-ink)]"
      style={{ height: HEIGHT * scale }}
    >
      <div className="absolute left-0 top-0 origin-top-left px-5 pt-6" style={{ width: WIDTH, height: HEIGHT, transform: `scale(${scale})` }}>
        <p className="text-[16px] font-semibold text-[var(--color-ink-dim)]">Guten Morgen</p>
        <p className="mb-5 truncate text-4xl font-extrabold leading-tight">{name || 'Du'}</p>

        <div
          className="mb-2.5 rounded-[28px] border border-white/[0.09] p-5"
          style={{ background: 'linear-gradient(145deg, #ff7c3a40, #ff7c3a12 55%, var(--color-surface))' }}
        >
          <div className="flex items-center justify-between">
            <p className="text-sm font-semibold" style={{ color: '#ff7c3a' }}>
              Nächste Stunde · 8:35
            </p>
            <span className="h-9 w-9 rounded-xl" style={{ background: '#ff7c3a' }} />
          </div>
          <p className="mt-3 text-[34px] font-extrabold leading-tight tracking-tight">Mathe</p>
        </div>

        <div className="mb-6 grid grid-cols-3 gap-2.5">
          {STATS.map(({ icon: Icon, label, value, color }) => (
            <div key={label} style={{ '--c': color }} className="stat-tile flex flex-col p-3">
              <span className="stat-icon">
                <Icon />
              </span>
              <span className="stat-num mt-3 whitespace-nowrap text-[22px] font-extrabold leading-none">{value}</span>
              <span className="mt-1.5 text-[11px] leading-tight text-[var(--color-ink-faint)]">{label}</span>
            </div>
          ))}
        </div>

        <p className="mb-3 text-lg font-bold">Steht an</p>
        <div className="grid grid-cols-2 gap-2.5">
          <UpTile color="var(--color-accent)" title="Aufgaben Seite 112" sub="Mathe" due="Morgen" wide />
          <UpTile color="#60c7ff" title="Vokabeltest" sub="Englisch" due="in 4 T." />
          <UpTile color="#5be0a0" title="Referat" sub="Bio" due="in 6 T." />
        </div>
      </div>
    </div>
  )
}

function UpTile({ color, title, sub, due, wide }) {
  return (
    <div style={{ '--c': color }} className={`up-tile flex flex-col py-3.5 pl-[1.15rem] pr-3.5 ${wide ? 'col-span-2' : ''}`}>
      <div className="flex items-start justify-between">
        <span className="h-9 w-9 rounded-xl" style={{ background: 'color-mix(in srgb, var(--c) 22%, transparent)' }} />
        <span
          className="rounded-full px-2 py-1 text-xs font-semibold"
          style={{ background: 'color-mix(in srgb, var(--c) 20%, transparent)', color }}
        >
          {due}
        </span>
      </div>
      <p className="mt-3 text-[15px] font-semibold leading-snug">{title}</p>
      <p className="mt-0.5 text-xs text-[var(--color-ink-faint)]">{sub}</p>
    </div>
  )
}
