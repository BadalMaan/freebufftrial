import { useEffect, useMemo, useState } from 'react'
import { rankedBoard, type Range, type RankedRow } from '../leaderboardData'

const RANGES: { id: Range; label: string }[] = [
  { id: 'today', label: 'Today' },
  { id: 'week', label: 'This week' },
  { id: 'month', label: 'This month' },
  { id: 'all', label: 'All time' },
]
const initials = (name: string) =>
  name
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map(part => part[0]!.toUpperCase())
    .join('') || '?'
const MEDAL = ['🥇', '🥈', '🥉']
/* the global board always shows ten places; a class shows just its own players */
function RaceLines({ rows, places = 10, sub = true }: { rows: RankedRow[]; places?: number; sub?: boolean }) {
  const top = Math.max(1, ...rows.map(row => row.points))
  const [shown, setShown] = useState(false)
  useEffect(() => {
    setShown(false)
    const t = window.setTimeout(() => setShown(true), 40)
    return () => window.clearTimeout(t)
  }, [rows])
  const slots = Array.from({ length: Math.max(places, rows.length) }, (_, i) => rows[i])
  return (
    <ol className="tb-lines">
      {slots.map((row, index) => {
        const place = index + 1
        const delay = { animationDelay: `${index * 55}ms` }
        if (!row)
          return (
            <li className={`tb-line tb-line-${place} is-empty`} key={`empty-${place}`} style={delay}>
              <span className="tb-rank"><em>{place}</em></span>
              <span className="tb-who">
                <span className="tb-avatar">?</span>
                <span className="tb-who-text"><b>Open place</b><small>waiting for a star</small></span>
              </span>
              <span className="tb-track" aria-hidden="true" />
              <span className="tb-score"><strong>–</strong></span>
            </li>
          )
        const share = row.points > 0 ? Math.max(4, (row.points / top) * 100) : 0
        return (
          <li className={`tb-line tb-line-${place}${place <= 3 ? ' is-medal' : ''}`} key={row.id} style={delay}>
            <span className="tb-rank">
              <em>{place}</em>
              {place <= 3 && <i aria-hidden="true">{MEDAL[index]}</i>}
            </span>
            <span className="tb-who">
              <span className="tb-avatar">{initials(row.name)}</span>
              <span className="tb-who-text">
                <b>{row.name}</b>
                {sub && <small>{row.klass}</small>}
              </span>
            </span>
            <span className="tb-track" aria-hidden="true">
              <span className="tb-fill" style={{ width: shown ? `${share}%` : '0%' }}>
                <span className="tb-shine" />
                {share > 0 && <span className="tb-knob" />}
              </span>
            </span>
            <span className="tb-score">
              <strong>{row.points.toLocaleString()}</strong>
              {sub && (row.today > 0 ? <span className="tb-today">+{row.today} today</span> : <span className="tb-today is-zero">pts</span>)}
            </span>
          </li>
        )
      })}
    </ol>
  )
}

export function ClassBoard({ version, klassId }: { version: number; klassId: string }) {
  // every player of the class: their total, or what they got today, this week or this month
  const [range, setRange] = useState<Range>('all')
  const rows = useMemo(() => {
    const list = rankedBoard(range, 1000, klassId)
    return range === 'all' ? list : list.filter(row => row.points > 0)
  }, [range, version, klassId])
  return (
    <div className="tb">
      <div className="tb-ranges" role="tablist" aria-label="Time range">
        {RANGES.map(r => (
          <button key={r.id} role="tab" aria-selected={range === r.id} className={range === r.id ? 'is-on' : ''} onClick={() => setRange(r.id)}>
            {r.label}
          </button>
        ))}
      </div>
      <RaceLines rows={rows} places={0} sub={false} />
      {!rows.length && <p className="tb-note">–</p>}
    </div>
  )
}

export default function TopBoard({ version, note, klassId }: { version: number; note?: string; klassId?: string }) {
  // a class board shows today, this week and this month; the global board also all time
  const ranges = RANGES
  const [range, setRange] = useState<Range>('all')
  const rows = useMemo(() => rankedBoard(range, 10, klassId).filter(row => row.points > 0), [range, version, klassId])
  return (
    <div className="tb">
      <div className="tb-ranges" role="tablist" aria-label="Time range">
        {ranges.map(r => (
          <button key={r.id} role="tab" aria-selected={range === r.id} className={range === r.id ? 'is-on' : ''} onClick={() => setRange(r.id)}>
            {r.label}
          </button>
        ))}
      </div>
      <RaceLines rows={rows} places={0} />
      {!rows.length && <p className="tb-note">–</p>}
      {note && <p className="tb-note">{note}</p>}
    </div>
  )
}
