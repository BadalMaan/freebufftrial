import {
  useEffect,
  useRef,
  useState,
  type ChangeEvent,
  type FormEvent,
  type PointerEvent as ReactPointerEvent,
} from 'react'
import {
  ArrowLeft,
  ArrowRight,
  BookOpen,
  Check,
  Gamepad2,
  Home,
  KeyRound,
  Lock,
  Mic,
  Pencil,
  PenLine,
  Play,
  Plus,
  Sparkles,
  Trash2,
  Trophy,
  Unlock,
  UserPlus,
  X,
} from 'lucide-react'
import { supabase } from './supabase'
import TopBoard from './components/TopBoard'
import {
  addPoints,
  addStudent as addStudentToClass,
  classes as loadClasses,
  createClass,
  globalBoard,
  removeClass,
  removeStudent,
  renameClass,
  renameStudent,
  saveClassCode,
  setStudentPoints,
  studentTotal,
  exportAll,
  importAll,
  onBoardChange,
  savedDay,
  savedDays,
  startBoardSync,
  syncState,
  unlockClass,
  type BoardRow,
  type Klass,
  type Student,
} from './leaderboardData'

type Page = 'dashboard' | 'games' | 'education' | 'ages' | 'skill' | 'leaderboard' | 'game'
type SkillId = 'speaking' | 'reading' | 'writing'
type Game = { id: string; title: string; img: string; src: string; tag: string }
type Band = { id: string; label: string; games: Game[] }
type Skill = { id: SkillId; title: string; tone: string; Icon: typeof Mic; bands: Band[] }

const SUPERHERO: Game = {
  id: 'superhero',
  title: 'Superhero Fight',
  img: '/images/games/superhero-fight.jpg',
  src: '/arena.html',
  tag: 'Fun',
}
const SKY_BRIDGE: Game = { id: 'sky-bridge', title: 'Sky Bridge', img: '/images/games/sky-bridge.jpg', src: '/sky-bridge.html', tag: 'Fun' }
const HIDE_SHOOT: Game = {
  id: 'hide-and-shoot',
  title: 'Hide and Shoot',
  img: '/images/hide-and-shoot-poster.png',
  src: '/hide-and-shoot.html',
  tag: 'Fun',
}
const LUDO: Game = { id: 'ludo', title: 'Ludo', img: '/images/games/ludo.jpg', src: '/ludo.html', tag: 'Fun' }
const HERO_MAZE: Game = {
  id: 'hero-maze',
  title: 'Hero Maze',
  img: '/images/maze-runner-poster.jpg',
  src: '/maze-3d.html',
  tag: 'Speaking',
}
const MAZE: Game = { id: 'maze', title: 'Maze', img: '/images/maze-escape-poster.jpg', src: '/maze-3d.html', tag: 'Speaking' }
const SAY_IT: Game = { id: 'say-it', title: 'Say It', img: '/images/games/say-it.jpg', src: '/say-it.html', tag: 'Speaking' }
const FILL_LEARN: Game = {
  id: 'fill-and-learn',
  title: 'Fill & Learn',
  img: '/images/games/fill-and-learn.svg',
  src: '/fill-and-learn.html',
  tag: 'Speaking',
}
const TUG: Game = { id: 'tug-of-war', title: 'Tug of War', img: '/images/games/tug-of-war.jpg', src: '/tug-of-war.html', tag: 'Reading · Writing' }
const SNAKES: Game = {
  id: 'snakes',
  title: 'Snakes and Ladders',
  img: '/images/games/snakes-ladders.jpg',
  src: '/snakes-ladders.html',
  tag: 'Reading',
}
const WORD_HUNT: Game = {
  id: 'word-hunt',
  title: 'Punjabi Word Hunt',
  img: '/images/games/word-hunt.jpg',
  src: '/word-hunt.html',
  tag: 'Writing',
}
const WORD_WARRIORS: Game = {
  id: 'word-warriors',
  title: 'Punjabi Word Warriors',
  img: '/images/word-warriors-hero.jpg',
  src: '/word-warriors/index.html',
  tag: 'Writing',
}

const GUESS_GAMES: Game = { id: 'guess-games', title: 'Guess Games', img: '/images/games/guess-games.jpg?v=2', src: '/guess-games.html', tag: 'Fun' }
const ARROW_BATTLE: Game = { id: 'arrow-battle', title: 'Arrow Battle', img: '/images/games/arrow-battle.jpg', src: '/arrow-battle.html', tag: 'Fun' }
const SNIPER_ISLAND: Game = { id: 'sniper-island', title: 'Sniper Island', img: '/images/games/sniper-island.jpg', src: '/sniper-island.html', tag: 'Fun' }
const GULLI_DANDA: Game = { id: 'gulli-danda', title: 'Gulli Danda', img: '/images/games/gulli-danda.jpg', src: '/gulli-danda/index.html', tag: 'Fun' }
const IMPOSTER: Game = { id: 'imposter', title: 'Imposter', img: '/images/games/imposter.jpg', src: '/imposter.html', tag: 'Fun' }
const CAR_RACE: Game = { id: 'car-race', title: 'Car Race', img: '/images/games/car-race.jpg', src: '/car-race.html', tag: 'Fun' }
const HILL_RACE: Game = { id: 'hill-race', title: 'Hill Race', img: '/images/games/hill-race.jpg', src: '/hill-race.html', tag: 'Fun' }
const WORD_CAR_RACE: Game = { id: 'word-car-race', title: 'Word Car Race', img: '/images/games/car-race-words.jpg', src: '/car-race-words.html', tag: 'Reading' }
const WORD_HILL_RACE: Game = { id: 'word-hill-race', title: 'Word Hill Race', img: '/images/games/hill-race-words.jpg', src: '/hill-race-words.html', tag: 'Reading' }
const WORD_IMPOSTER: Game = { id: 'word-imposter', title: 'Word Imposter', img: '/images/games/imposter.jpg', src: '/imposter.html?pa', tag: 'Reading' }
const MEMORY_TILES: Game = { id: 'memory-tiles', title: 'Memory Match', img: '/images/games/card-matching.jpg', src: '/memory-tiles.html', tag: 'Reading' }
const HIDE_SEEK: Game = { id: 'house-hide-seek', title: 'House Hide & Seek', img: '/images/games/hide-seek.jpg', src: '/hide-seek.html', tag: 'Fun' }
const LASER_CAGE: Game = { id: 'laser-cage', title: 'Laser Cage', img: '/images/games/laser-cage.jpg', src: '/laser-cage.html', tag: 'Fun' }
const FUN_GAMES: Game[] = [SUPERHERO, LASER_CAGE, GULLI_DANDA, IMPOSTER, SNIPER_ISLAND, ARROW_BATTLE, CAR_RACE, HILL_RACE, GUESS_GAMES, HIDE_SEEK, SKY_BRIDGE, HIDE_SHOOT, LUDO]

const SKILLS: Skill[] = [
  {
    id: 'speaking',
    title: 'Speaking Games',
    tone: 'sage',
    Icon: Mic,
    bands: [
      { id: '5-8', label: '5-8 Years', games: [FILL_LEARN, HERO_MAZE, SAY_IT] },
      { id: '8+', label: '8+ Years', games: [MAZE] },
    ],
  },
  {
    id: 'reading',
    title: 'Reading Games',
    tone: 'blue',
    Icon: BookOpen,
    bands: [{ id: 'all', label: '', games: [MEMORY_TILES, MAZE, TUG, SNAKES, WORD_HILL_RACE, WORD_CAR_RACE, WORD_IMPOSTER] }],
  },
  {
    id: 'writing',
    title: 'Writing Games',
    tone: 'clay',
    Icon: PenLine,
    bands: [{ id: 'all', label: '', games: [WORD_HUNT, TUG, WORD_WARRIORS] }],
  },
]

function initials(name: string) {
  return name.slice(0, 2).toUpperCase()
}

function sheen(event: ReactPointerEvent<HTMLButtonElement>) {
  const rect = event.currentTarget.getBoundingClientRect()
  event.currentTarget.style.setProperty('--mx', `${Math.round(event.clientX - rect.left)}px`)
  event.currentTarget.style.setProperty('--my', `${Math.round(event.clientY - rect.top)}px`)
}

const MEDALS = ['🥇', '🥈', '🥉']

function Board({ rows }: { rows: BoardRow[] }) {
  const top = Math.max(1, ...rows.map(row => row.points))
  return (
    <div className="gp-table">
      <div className="gp-table-head">
        <span>#</span>
        <span>Player</span>
        <span>Points</span>
      </div>
      {rows.map((row, index) => {
        // The leader's line is full; everyone behind fills in proportion.
        const share = Math.max(6, Math.round((row.points / top) * 100))
        return (
          <div className={`gp-table-row gp-place-${index + 1}`} key={`${row.id || row.name}-${index}`}>
            <span className="gp-bar" style={{ width: `${share}%` }} aria-hidden="true" />
            <span className={`gp-rank gp-rank-${index + 1}`}>{index < 3 ? MEDALS[index] : index + 1}</span>
            <span className="gp-player">
              <span className="gp-avatar">{initials(row.name)}</span>
              <span className="gp-name-wrap">
                <b className="gp-name">{row.name}</b>
                <span className="gp-sub">
                  {index === 0 ? 'Champion' : `${share}% of the top score`}
                </span>
              </span>
            </span>
            <strong className="gp-points">{row.points.toLocaleString()}</strong>
          </div>
        )
      })}
      {!rows.length && <p className="gp-empty">Nobody here yet.</p>}
    </div>
  )
}

function Showcase({
  items,
  from,
  onPlay,
}: {
  items: Game[]
  from: Page
  onPlay: (game: Game, from: Page) => void
}) {
  return (
    <div className="gp-showcase">
      {items.map((item, index) => (
        <article className="gp-show" key={`${from}-${item.id}`}>
          <button className="gp-show-media" onClick={() => onPlay(item, from)} aria-label={`Play ${item.title}`}>
            <img src={item.img} alt={item.title} loading={index < 4 ? 'eager' : 'lazy'} decoding="async" />
            <span className="gp-show-shade" />
            <span className="gp-show-disc">
              <Play size={18} fill="currentColor" />
            </span>
          </button>
          <div className="gp-show-copy">
            <span className="gp-show-tag">{item.tag}</span>
            <h2>{item.title}</h2>
            <button className="gp-show-play" onClick={() => onPlay(item, from)}>
              Play <Play size={12} fill="currentColor" />
            </button>
          </div>
        </article>
      ))}
    </div>
  )
}

function Runner({ hidden, page }: { hidden: boolean; page: Page }) {
  const railRef = useRef<HTMLDivElement>(null)
  const [scrollable, setScrollable] = useState(false)

  useEffect(() => {
    const rail = railRef.current
    if (!rail) return
    let frame = 0
    let idle = 0
    let max = 0

    const measure = () => {
      max = document.documentElement.scrollHeight - window.innerHeight
      setScrollable(max > 24)
    }

    const paint = () => {
      frame = 0
      const travel = Math.max(0, window.innerHeight - 180)
      const ratio = max > 0 ? Math.min(1, Math.max(0, window.scrollY / max)) : 0
      rail.style.setProperty('--y', `${(ratio * travel).toFixed(1)}px`)
      rail.style.setProperty('--r', ratio.toFixed(4))
    }

    const onScroll = () => {
      if (!frame) frame = requestAnimationFrame(paint)
      rail.classList.add('is-moving')
      window.clearTimeout(idle)
      idle = window.setTimeout(() => rail.classList.remove('is-moving'), 200)
    }

    const onResize = () => {
      measure()
      paint()
    }

    measure()
    paint()
    window.addEventListener('scroll', onScroll, { passive: true })
    window.addEventListener('resize', onResize)
    return () => {
      if (frame) cancelAnimationFrame(frame)
      window.clearTimeout(idle)
      window.removeEventListener('scroll', onScroll)
      window.removeEventListener('resize', onResize)
    }
  }, [page, hidden])

  return (
    <div ref={railRef} className={`gp-runner ${hidden || !scrollable ? 'is-off' : ''}`} aria-hidden="true">
      <span className="gp-runner-track" />
      <span className="gp-runner-fill" />
      <span className="gp-runner-finish" />
      <span className="gp-runner-kid">
        <span className="gp-runner-bob">
          <svg viewBox="0 0 44 56" width="40" height="52">
            <ellipse cx="22" cy="53" rx="11" ry="2.4" fill="rgba(51,38,26,0.16)" />
            <g className="gp-limb gp-limb--back">
              <rect x="9" y="24" width="6" height="14" rx="3" fill="#e3b58d" />
            </g>
            <g className="gp-limb gp-leg-b">
              <rect x="23" y="35" width="7" height="15" rx="3.5" fill="#2c6159" />
              <ellipse cx="26.5" cy="50" rx="4.6" ry="2.5" fill="#33261a" />
            </g>
            <g className="gp-limb gp-leg-a">
              <rect x="17" y="35" width="7" height="15" rx="3.5" fill="#3c7c74" />
              <ellipse cx="20.5" cy="50" rx="4.6" ry="2.5" fill="#33261a" />
            </g>
            <rect x="15" y="21" width="14" height="17" rx="6.5" fill="#e8813a" />
            <rect x="15" y="30" width="14" height="3" fill="#cf6a24" opacity="0.7" />
            <g className="gp-limb gp-arm-a">
              <rect x="30" y="24" width="6" height="13" rx="3" fill="#f2c9a4" />
            </g>
            <g className="gp-limb gp-arm-b">
              <rect x="8" y="24" width="6" height="13" rx="3" fill="#f2c9a4" />
            </g>
            <circle cx="22" cy="12" r="8" fill="#f2c9a4" />
            <path d="M14 11a8 8 0 0 1 16 0z" fill="#33261a" />
            <circle cx="19" cy="12.6" r="1.3" fill="#33261a" />
            <circle cx="25" cy="12.6" r="1.3" fill="#33261a" />
            <path d="M19.2 16.2q2.8 2.2 5.6 0" stroke="#a8663a" strokeWidth="1.4" fill="none" strokeLinecap="round" />
          </svg>
        </span>
      </span>
    </div>
  )
}

function boardNote() {
  const st = syncState()
  const when = st.updatedAt ? new Date(st.updatedAt).toLocaleString(undefined, { day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit' }) : ''
  if (st.status === 'offline') return 'Not connected to the server right now: showing the last saved scores.'
  if (st.status === 'local') return ''
  return when ? `Saved on the server · last change ${when}` : 'Saved on the server'
}

/* where the scores are kept, and a saved copy of any day */
function SyncBar() {
  const [, tick] = useState(0)
  const [days, setDays] = useState<string[]>([])
  const [pick, setPick] = useState('')
  useEffect(() => {
    const off = onBoardChange(() => tick(n => n + 1))
    void savedDays().then(list => {
      setDays(list)
      setPick(list[0] || '')
    })
    return off
  }, [])
  const st = syncState()
  const download = async () => {
    if (!pick) return
    const text = await savedDay(pick)
    if (!text) return
    const url = URL.createObjectURL(new Blob([text], { type: 'application/json' }))
    const link = document.createElement('a')
    link.href = url
    link.download = `global-playground-scores-${pick}.json`
    link.click()
    URL.revokeObjectURL(url)
  }
  const cls = st.status === 'offline' ? 'is-off' : st.storage === 'file' ? 'is-warn' : ''
  const text =
    st.status === 'offline'
      ? 'Not connected to the server. Changes are kept here and sent as soon as it is back.'
      : st.status === 'syncing'
        ? 'Saving…'
        : st.storage === 'database'
          ? '✓ Saved permanently in the database, with a copy of every day.'
          : st.storage === 'file'
            ? '✓ Saved on the server. Connect a database (DATABASE_URL) to keep it after server restarts.'
            : 'Connecting…'
  return (
    <div className={`gp-sync ${cls}`}>
      <span>{text}</span>
      {days.length > 0 && (
        <span className="gp-sync-days">
          Daily copy
          <select value={pick} onChange={event => setPick(event.target.value)} aria-label="Saved day">
            {days.map(day => (
              <option key={day} value={day}>
                {day}
              </option>
            ))}
          </select>
          <button type="button" onClick={download}>
            Download
          </button>
        </span>
      )}
    </div>
  )
}

function TeacherPanel({
  klass,
  onChange,
  onClassGone,
}: {
  klass: Klass
  onChange: () => void
  onClassGone: () => void
}) {
  const [name, setName] = useState('')
  const [editingId, setEditingId] = useState<string | null>(null)
  const [draft, setDraft] = useState('')
  const [className, setClassName] = useState(klass.name)
  const [codeDraft, setCodeDraft] = useState(klass.code)
  const [settingsNote, setSettingsNote] = useState('')
  const [confirmGone, setConfirmGone] = useState(false)
  const [confirmId, setConfirmId] = useState<string | null>(null)
  const [custom, setCustom] = useState<Record<string, string>>({})
  const [backupNote, setBackupNote] = useState('')

  const roster = klass.students
    .map(student => ({ ...student, points: studentTotal(student.id) }))
    .sort((a, b) => b.points - a.points || a.name.localeCompare(b.name))

  const handleAdd = (event: FormEvent) => {
    event.preventDefault()
    const value = name.trim()
    if (!value) return
    addStudentToClass(klass.id, value)
    setName('')
    onChange()
  }

  const commitRename = (student: Student) => {
    const value = draft.trim()
    if (value && value !== student.name) renameStudent(klass.id, student.id, value)
    setEditingId(null)
    onChange()
  }

  const handleSettings = (event: FormEvent) => {
    event.preventDefault()
    const nextName = className.trim()
    const nextCode = codeDraft.trim()
    if (!nextName) {
      setSettingsNote('Class needs a name.')
      return
    }
    if (nextCode.length < 4) {
      setSettingsNote('Passcode needs at least 4 characters.')
      return
    }
    if (nextName !== klass.name) renameClass(klass.id, nextName)
    if (nextCode !== klass.code) saveClassCode(klass.id, nextCode)
    setSettingsNote('Saved')
    onChange()
  }

  const deleteClass = () => {
    if (!confirmGone) {
      setConfirmGone(true)
      window.setTimeout(() => setConfirmGone(false), 3200)
      return
    }
    removeClass(klass.id)
    onClassGone()
  }

  const applyCustom = (student: Student, mode: 'set' | 'add') => {
    const raw = (custom[student.id] || '').trim()
    if (!raw) return
    const value = Math.round(Number(raw))
    if (!Number.isFinite(value)) return
    if (mode === 'set') setStudentPoints(student.id, value)
    else addPoints(student.id, value)
    setCustom(prev => ({ ...prev, [student.id]: '' }))
    onChange()
  }

  const downloadBackup = () => {
    const blob = new Blob([exportAll()], { type: 'application/json' })
    const url = URL.createObjectURL(blob)
    const link = document.createElement('a')
    link.href = url
    link.download = `global-playground-scores-${new Date().toISOString().slice(0, 10)}.json`
    link.click()
    URL.revokeObjectURL(url)
    setBackupNote('Backup downloaded.')
    window.setTimeout(() => setBackupNote(''), 3000)
  }

  const restoreBackup = (event: ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0]
    if (!file) return
    const reader = new FileReader()
    reader.onload = () => {
      const ok = importAll(String(reader.result || ''))
      setBackupNote(ok ? 'Scores restored.' : 'That file could not be read.')
      window.setTimeout(() => setBackupNote(''), 3200)
      if (ok) onChange()
    }
    reader.readAsText(file)
    event.target.value = ''
  }

  const askRemove = (student: Student) => {
    if (confirmId === student.id) {
      removeStudent(klass.id, student.id)
      setConfirmId(null)
      onChange()
      return
    }
    setConfirmId(student.id)
    window.setTimeout(() => setConfirmId(current => (current === student.id ? null : current)), 2800)
  }

  return (
    <div className="gp-teacher">
      <div className="gp-teacher-head">
        <span className="gp-badge">
          <KeyRound size={14} /> Teacher mode
        </span>
        <b>{klass.name}</b>
        <span className="gp-teacher-count">{klass.students.length} students</span>
      </div>

      <form className="gp-teacher-add" onSubmit={handleAdd}>
        <input
          value={name}
          onChange={event => setName(event.target.value)}
          placeholder="Add a student name"
          aria-label="Student name"
        />
        <button type="submit">
          <UserPlus size={16} /> Add student
        </button>
      </form>

      <div className="gp-roster">
        {roster.map(student => (
          <div className="gp-roster-item" key={student.id}>
          <div className="gp-roster-row">
            <span className="gp-player">
              <span className="gp-avatar">{initials(student.name)}</span>
              {editingId === student.id ? (
                <input
                  className="gp-roster-input"
                  value={draft}
                  autoFocus
                  aria-label="Student name"
                  onChange={event => setDraft(event.target.value)}
                  onKeyDown={event => {
                    if (event.key === 'Enter') commitRename(student)
                    if (event.key === 'Escape') setEditingId(null)
                  }}
                  onBlur={() => commitRename(student)}
                />
              ) : (
                <b>{student.name}</b>
              )}
            </span>
            <strong className="gp-roster-points">{student.points.toLocaleString()}</strong>
            <span className="gp-roster-actions">
              {[5, 10, 25].map(value => (
                <button
                  key={value}
                  className="gp-plus"
                  onClick={() => {
                    addPoints(student.id, value)
                    onChange()
                  }}
                >
                  +{value}
                </button>
              ))}
              <button
                className="gp-icon-btn"
                title="Rename student"
                aria-label={`Rename ${student.name}`}
                onClick={() => {
                  setEditingId(student.id)
                  setDraft(student.name)
                }}
              >
                <Pencil size={15} />
              </button>
              <button
                className={`gp-icon-btn ${confirmId === student.id ? 'is-danger' : ''}`}
                title={confirmId === student.id ? 'Tap again to remove' : 'Remove student'}
                aria-label={`Remove ${student.name}`}
                onClick={() => askRemove(student)}
              >
                {confirmId === student.id ? <Check size={15} /> : <Trash2 size={15} />}
              </button>
            </span>
          </div>
            <div className="gp-custom">
              <span className="gp-custom-label">
                <Sparkles size={13} /> Custom score
              </span>
              <input
                type="number"
                className="gp-custom-input"
                value={custom[student.id] || ''}
                placeholder="e.g. 120"
                aria-label={`Custom score for ${student.name}`}
                onChange={event => setCustom(prev => ({ ...prev, [student.id]: event.target.value }))}
                onKeyDown={event => {
                  if (event.key === 'Enter') applyCustom(student, 'add')
                }}
              />
              <button type="button" className="gp-custom-btn" onClick={() => applyCustom(student, 'add')}>
                + Add
              </button>
              <button type="button" className="gp-custom-btn is-set" onClick={() => applyCustom(student, 'set')}>
                Set total
              </button>
            </div>
          </div>
        ))}
        {!roster.length && <p className="gp-empty">No students yet — add the first one above.</p>}
      </div>

      <SyncBar />

      <div className="gp-backup">
        <div className="gp-backup-copy">
          <b>Extra copy on this computer</b>
          <span>
            Scores are saved on the server for every device. You can also download a copy to keep, and restore it
            here later.
          </span>
        </div>
        <div className="gp-backup-actions">
          <button type="button" onClick={downloadBackup}>
            Download backup
          </button>
          <label className="gp-backup-upload">
            Restore
            <input type="file" accept="application/json,.json" onChange={restoreBackup} />
          </label>
        </div>
        {backupNote && <span className="gp-backup-note">{backupNote}</span>}
      </div>

      <form className="gp-teacher-code" onSubmit={handleSettings}>
        <div className="gp-teacher-fields">
          <label>
            Class name
            <input
              value={className}
              onChange={event => {
                setClassName(event.target.value)
                setSettingsNote('')
              }}
              maxLength={40}
              aria-label="Class name"
            />
          </label>
          <label>
            Passcode for teachers
            <input
              value={codeDraft}
              onChange={event => {
                setCodeDraft(event.target.value)
                setSettingsNote('')
              }}
              maxLength={12}
              aria-label="Class passcode"
            />
          </label>
        </div>
        <div className="gp-teacher-code-actions">
          <button type="submit">Save class</button>
          <button type="button" className={`gp-danger-link ${confirmGone ? 'is-armed' : ''}`} onClick={deleteClass}>
            <Trash2 size={14} /> {confirmGone ? 'Tap again to delete class' : 'Delete class'}
          </button>
          {settingsNote && <small>{settingsNote}</small>}
        </div>
      </form>
    </div>
  )
}

export default function App() {
  const [page, setPage] = useState<Page>('dashboard')
  const [skillId, setSkillId] = useState<SkillId>('speaking')
  const [bandId, setBandId] = useState('5-8')
  const [game, setGame] = useState<Game | null>(null)
  const [returnTo, setReturnTo] = useState<Page>('games')
  const [boardTab, setBoardTab] = useState<'global' | 'class'>('global')
  const [classList, setClassList] = useState<Klass[]>(() => loadClasses())
  const [activeClass, setActiveClass] = useState('')
  const [globalRows, setGlobalRows] = useState<BoardRow[]>(() => globalBoard())
  const [teacherClass, setTeacherClass] = useState<string | null>(null)
  const [teacherOpen, setTeacherOpen] = useState(false)
  const [codeClass, setCodeClass] = useState('')
  const [codeInput, setCodeInput] = useState('')
  const [codeError, setCodeError] = useState('')
  const [classOpen, setClassOpen] = useState(false)
  const [newClassName, setNewClassName] = useState('')
  const [newClassCode, setNewClassCode] = useState('')
  const [newClassError, setNewClassError] = useState('')

  // the board lives on the server: load it, then keep this screen up to date
  const [boardVersion, setBoardVersion] = useState(0)
  useEffect(() => {
    const off = onBoardChange(() => {
      setClassList(loadClasses())
      setGlobalRows(globalBoard())
      setBoardVersion(v => v + 1)
    })
    startBoardSync()
    return off
  }, [])

  useEffect(() => {
    const handleExit = (event: MessageEvent) => {
      if (event.origin !== window.location.origin) return
      const type = event.data?.type
      if (typeof type === 'string' && type.startsWith('GPA_EXIT_')) {
        setGame(null)
        setPage(returnTo)
      }
    }
    window.addEventListener('message', handleExit)
    return () => window.removeEventListener('message', handleExit)
  }, [returnTo])

  const frameRef = useRef<HTMLDivElement>(null)

  // Games fill the screen while they are open, and give it back on the way out.
  useEffect(() => {
    const doc = document as Document & { webkitFullscreenElement?: Element | null; webkitExitFullscreen?: () => void }
    const active = document.fullscreenElement || doc.webkitFullscreenElement || null
    if (game) {
      const el = frameRef.current as
        | (HTMLDivElement & { webkitRequestFullscreen?: () => Promise<void> | void })
        | null
      if (!el || active) return
      const request = el.requestFullscreen || el.webkitRequestFullscreen
      if (!request) return
      try {
        const run = request.call(el)
        if (run && typeof (run as Promise<void>).catch === 'function') (run as Promise<void>).catch(() => {})
      } catch {
        /* full screen is optional */
      }
      return
    }
    if (active) {
      const exit = document.exitFullscreen || doc.webkitExitFullscreen
      try {
        exit && exit.call(document)
      } catch {
        /* ignore */
      }
    }
  }, [game])

  useEffect(() => {
    const nodes = Array.from(document.querySelectorAll<HTMLElement>('.gp-show'))
    if (!nodes.length) return
    if (!('IntersectionObserver' in window)) {
      nodes.forEach(node => node.classList.add('is-in'))
      return
    }
    const observer = new IntersectionObserver(
      entries => {
        entries.forEach(entry => {
          if (entry.isIntersecting) {
            entry.target.classList.add('is-in')
            observer.unobserve(entry.target)
          }
        })
      },
      { threshold: 0.16, rootMargin: '0px 0px -70px 0px' },
    )
    nodes.forEach(node => observer.observe(node))
    return () => observer.disconnect()
  }, [page])

  useEffect(() => {
    if (!teacherOpen && !classOpen) return
    const onKey = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        setTeacherOpen(false)
        setClassOpen(false)
      }
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [teacherOpen, classOpen])

  const skill = SKILLS.find(item => item.id === skillId) || SKILLS[0]
  const band = skill.bands.find(item => item.id === bandId) || skill.bands[0]
  const activeClassData = classList.find(item => item.id === activeClass) || classList[0]

  const go = (next: Page) => {
    setGame(null)
    setPage(next)
    window.scrollTo({ top: 0 })
  }

  const openGame = (picked: Game, from: Page) => {
    setReturnTo(from)
    setGame(picked)
    setPage('game')
  }

  const pickSkill = (picked: Skill) => {
    setSkillId(picked.id)
    setBandId(picked.bands[0].id)
    setPage(picked.id === 'speaking' ? 'ages' : 'skill')
  }

  // A window on another tab (or a browser restore) can write the saved scores:
  // pick the new values up instead of showing a stale board.
  useEffect(() => {
    const sync = (event: StorageEvent) => {
      if (event.key && !event.key.startsWith('gp_')) return
      const list = loadClasses()
      setClassList(list)
      if (!supabase) setGlobalRows(globalBoard())
    }
    window.addEventListener('storage', sync)
    return () => window.removeEventListener('storage', sync)
  }, [])

  const refreshClasses = () => {
    const list = loadClasses()
    setClassList(list)
    if (!supabase) setGlobalRows(globalBoard())
    if (activeClass && !list.some(item => item.id === activeClass)) setActiveClass(list[0]?.id || '')
  }

  const handleClassGone = () => {
    const list = loadClasses()
    setClassList(list)
    setTeacherClass(null)
    setActiveClass(list[0]?.id || '')
    if (!supabase) setGlobalRows(globalBoard())
  }

  const createNewClass = (event: FormEvent) => {
    event.preventDefault()
    const name = newClassName.trim()
    const code = newClassCode.trim()
    if (!name) {
      setNewClassError('Give the class a name.')
      return
    }
    if (code.length < 4) {
      setNewClassError('Passcode needs at least 4 characters.')
      return
    }
    const list = createClass(name, code)
    const made = list[list.length - 1]
    setClassList(list)
    setActiveClass(made.id)
    setTeacherClass(made.id)
    setBoardTab('class')
    if (!supabase) setGlobalRows(globalBoard())
    setClassOpen(false)
    setNewClassName('')
    setNewClassCode('')
    setNewClassError('')
  }

  const openTeacher = (classId?: string) => {
    setCodeClass(classId || activeClassData?.id || '')
    setCodeInput('')
    setCodeError('')
    setTeacherOpen(true)
  }

  const unlockTeacher = async (event: FormEvent) => {
    event.preventDefault()
    const target = classList.find(item => item.id === (codeClass || activeClassData?.id))
    if (!target) return
    const result = await unlockClass(target.id, codeInput.trim())
    if (!result.ok) {
      setCodeError(result.error || 'That code does not match this class.')
      return
    }
    setActiveClass(target.id)
    setTeacherClass(target.id)
    setTeacherOpen(false)
    setCodeInput('')
    setCodeError('')
  }

  let content
  if (game) {
    content = (
      <div className="gp-frame" ref={frameRef}>
        <button className="gp-frame-back" aria-label="Back" onClick={() => go(returnTo)}>
          <ArrowLeft size={20} />
          <span className="gp-frame-title">{game.title}</span>
        </button>
        <div className="gp-frame-body">
          <iframe src={game.src} title={game.title} allow="autoplay; fullscreen" />
        </div>
      </div>
    )
  } else if (page === 'dashboard') {
    content = (
      <section className="gp-home">
        <header className="gp-hero">
          <span className="gp-hero-badge">
            <span className="gp-hero-dot" />
            Global Punjabi Classes
          </span>
          <h1 className="gp-hero-title">
            <span className="gp-hero-word">Global</span>
            <span className="gp-hero-word gp-hero-word--pop">Playground</span>
          </h1>
          <div className="gp-marquee" aria-hidden="true">
            <div className="gp-marquee-track">
              {[0, 1].map(copy => (
                <span className="gp-marquee-run" key={copy}>
                  <b>Fun</b>
                  <i>✦</i>
                  <b>Speaking</b>
                  <i>✦</i>
                  <b>Reading</b>
                  <i>✦</i>
                  <b>Writing</b>
                  <i>✦</i>
                  <b>Play and Learn</b>
                  <i>✦</i>
                  <b>Enjoy learning</b>
                  <i>✦</i>
                </span>
              ))}
            </div>
          </div>
        </header>

        <div className="gp-bento">
          <button type="button" className="gp-tile gp-tile--play" onClick={() => go('games')} onPointerMove={sheen}>
            <span className="gp-tile-top">
              <span className="gp-tile-kicker">The playground is open</span>
              <Sparkles size={18} />
            </span>
            <span className="gp-tile-slogan">
              Play.
              <br />
              Learn.
              <br />
              Win.
            </span>
            <span className="gp-tile-foot gp-tile-foot--end">
              <ArrowRight size={18} />
            </span>
          </button>

          <button type="button" className="gp-tile gp-tile--games" onClick={() => go('games')} onPointerMove={sheen}>
            <span className="gp-tile-top">
              <Gamepad2 size={20} />
              <span className="gp-tile-kicker">Games</span>
            </span>
            <span className="gp-tile-figure">Fun games</span>
          </button>

          <button type="button" className="gp-tile gp-tile--learn" onClick={() => go('education')} onPointerMove={sheen}>
            <span className="gp-tile-top">
              <BookOpen size={20} />
              <span className="gp-tile-kicker">Education games</span>
            </span>
            <span className="gp-tile-figure">Education games</span>
          </button>

          <button type="button" className="gp-tile gp-tile--board" onClick={() => go('education')} onPointerMove={sheen}>
            <span className="gp-tile-top">
              <Sparkles size={20} />
              <span className="gp-tile-kicker">Play and learn</span>
            </span>
            <span className="gp-tile-slogan gp-tile-slogan--flow">Learn in a fun way</span>
            <span className="gp-tile-foot gp-tile-foot--end">
              <ArrowRight size={18} />
            </span>
          </button>
        </div>

        <footer className="gp-home-foot">
          <p className="gp-intro-owner">
            Created &amp; Owned by{' '}
            <a href="https://globalpunjabiclasses.com" target="_blank" rel="noreferrer">
              Global Punjabi Classes
            </a>
          </p>
          <span className="gp-home-live">
            <span className="gp-hero-dot" />
            Playground live
          </span>
        </footer>
      </section>
    )
  } else if (page === 'games') {
    content = <Showcase items={FUN_GAMES} from="games" onPlay={openGame} />
  } else if (page === 'education') {
    content = (
      <div className="gp-center">
        <div className="gp-education">
          {SKILLS.map(item => (
            <button key={item.id} className={`gp-skill gp-skill--${item.tone}`} onClick={() => pickSkill(item)}>
              <span className="gp-skill-icon">
                <item.Icon size={42} />
              </span>
              <b>{item.title}</b>
            </button>
          ))}
        </div>
      </div>
    )
  } else if (page === 'ages') {
    content = (
      <div className="gp-center">
        <div className="gp-panel">
          <div className="gp-head">
            <button className="gp-backline" aria-label="Back" onClick={() => go('education')}>
              <ArrowLeft size={20} />
            </button>
            <h1>{skill.title}</h1>
          </div>
          <div className="gp-ages">
            {skill.bands.map(item => (
              <button
                key={item.id}
                className="gp-age"
                onClick={() => {
                  setBandId(item.id)
                  setPage('skill')
                }}
              >
                <b>{item.label}</b>
              </button>
            ))}
          </div>
        </div>
      </div>
    )
  } else if (page === 'skill') {
    content = (
      <div className="gp-panel">
        <div className="gp-head">
          <button
            className="gp-backline"
            aria-label="Back"
            onClick={() => go(skill.id === 'speaking' ? 'ages' : 'education')}
          >
            <ArrowLeft size={20} />
          </button>
          <h1>{skill.title}</h1>
          {skill.id === 'speaking' && <span className="gp-chip">{band.label}</span>}
        </div>
        <Showcase items={band.games} from="skill" onPlay={openGame} />
      </div>
    )
  } else if (page === 'leaderboard') {
    const inTeacher = !!teacherClass && teacherClass === activeClassData?.id
    content = (
      <div className="gp-board">
        <div className="gp-board-top">
          <div className="gp-board-tabs">
            <button
              className={boardTab === 'global' ? 'is-on' : ''}
              onClick={() => {
                setBoardTab('global')
                setTeacherClass(null)
              }}
            >
              Top 10 Global
            </button>
            <button className={boardTab === 'class' ? 'is-on' : ''} onClick={() => setBoardTab('class')}>
              Per Class
            </button>
          </div>
          {boardTab === 'class' &&
            (inTeacher ? (
              <button className="gp-teacher-exit" onClick={() => setTeacherClass(null)}>
                <Lock size={15} /> Exit teacher mode
              </button>
            ) : null)}
        </div>
        {boardTab === 'class' && !!classList.length && (
          <div className="gp-class-chips">
            {classList.map(item => (
              <button
                key={item.id}
                className={activeClassData?.id === item.id ? 'is-on' : ''}
                onClick={() => {
                  setActiveClass(item.id)
                  if (teacherClass !== item.id) setTeacherClass(null)
                }}
              >
                {item.name}
              </button>
            ))}
            <button className="gp-new-class" onClick={() => setClassOpen(true)}>
              <Plus size={14} /> New class
            </button>
          </div>
        )}
        {boardTab === 'class' ? (
          !classList.length ? (
            <div className="gp-locked">
              <span className="gp-locked-icon">
                <Plus size={24} />
              </span>
              <b>No classes yet</b>
              <p>Create your first class, name it, then add your students. Their points build the leaderboard.</p>
              <button onClick={() => setClassOpen(true)}>
                <Plus size={16} /> Create class
              </button>
            </div>
          ) : (
            <>
              <TopBoard key={activeClassData?.id} version={boardVersion} klassId={activeClassData?.id} />
              {inTeacher && activeClassData ? (
                <TeacherPanel
                  key={activeClassData.id}
                  klass={activeClassData}
                  onChange={refreshClasses}
                  onClassGone={handleClassGone}
                />
              ) : (
                <div className="gp-pass-row">
                  <button onClick={() => openTeacher(activeClassData?.id)}>
                    <KeyRound size={16} /> Enter password
                  </button>
                </div>
              )}
            </>
          )
        ) : (
          <TopBoard version={boardVersion} note={boardNote()} />
        )}
      </div>
    )
  } else {
    content = null
  }

  return (
    <div className={`gp-shell${game ? ' is-playing' : ''}`}>
      <aside className="gp-sidebar">
        <button className={`gp-brand ${page === 'dashboard' ? 'is-active' : ''}`} onClick={() => go('dashboard')}>
          <span className="gp-brand-icon">
            <Home size={26} />
          </span>
          <span className="gp-brand-text">
            <b>Global Playground</b>
            <small>Global Punjabi Classes</small>
          </span>
          <span className="gp-nav-short">Home</span>
        </button>
        <button
          className={`gp-nav gp-nav--games ${page === 'games' ? 'is-active' : ''}`}
          onClick={() => go('games')}
        >
          <span className="gp-nav-icon">
            <Gamepad2 size={30} />
          </span>
          <span className="gp-nav-label">Games</span>
          <span className="gp-nav-short">Games</span>
        </button>
        <button
          className={`gp-nav gp-nav--learn ${
            page === 'education' || page === 'ages' || page === 'skill' ? 'is-active' : ''
          }`}
          onClick={() => go('education')}
        >
          <span className="gp-nav-icon">
            <BookOpen size={30} />
          </span>
          <span className="gp-nav-label">Education Games</span>
          <span className="gp-nav-short">Learn</span>
        </button>
        <button
          className={`gp-nav gp-nav--board ${page === 'leaderboard' ? 'is-active' : ''}`}
          onClick={() => go('leaderboard')}
        >
          <span className="gp-nav-icon">
            <Trophy size={30} />
          </span>
          <span className="gp-nav-label">Leaderboard</span>
          <span className="gp-nav-short">Ranks</span>
        </button>
      </aside>
      <main className="gp-main">{content}</main>
      <Runner hidden={page === 'game'} page={page} />
      {teacherOpen && (
        <div className="gp-modal" role="dialog" aria-modal="true" aria-label="Teacher access">
          <div className="gp-modal-card">
            <button className="gp-modal-close" aria-label="Close" onClick={() => setTeacherOpen(false)}>
              <X size={18} />
            </button>
            <span className="gp-modal-icon">
              <KeyRound size={24} />
            </span>
            <h2>Teacher access</h2>
            <p>Choose your class and enter its teacher code.</p>
            <div className="gp-modal-classes">
              {classList.map(item => (
                <button
                  key={item.id}
                  className={codeClass === item.id ? 'is-on' : ''}
                  onClick={() => {
                    setCodeClass(item.id)
                    setCodeError('')
                  }}
                >
                  {item.name}
                </button>
              ))}
            </div>
            <form onSubmit={unlockTeacher} className="gp-modal-form">
              <input
                value={codeInput}
                onChange={event => {
                  setCodeInput(event.target.value)
                  setCodeError('')
                }}
                placeholder="Teacher code"
                aria-label="Teacher code"
                autoFocus
              />
              <button type="submit">
                <Unlock size={16} /> Open class
              </button>
            </form>
            {codeError && <p className="gp-modal-error">{codeError}</p>}
            <p className="gp-modal-hint">Use the passcode you set when creating the class.</p>
          </div>
        </div>
      )}
      {classOpen && (
        <div className="gp-modal" role="dialog" aria-modal="true" aria-label="Create class">
          <div className="gp-modal-card">
            <button className="gp-modal-close" aria-label="Close" onClick={() => setClassOpen(false)}>
              <X size={18} />
            </button>
            <span className="gp-modal-icon">
              <Plus size={24} />
            </span>
            <h2>Create a class</h2>
            <p>Name the class and set the passcode teachers use to open it.</p>
            <form className="gp-class-form" onSubmit={createNewClass}>
              <input
                value={newClassName}
                onChange={event => {
                  setNewClassName(event.target.value)
                  setNewClassError('')
                }}
                placeholder="Class name"
                aria-label="Class name"
                maxLength={40}
                autoFocus
              />
              <input
                value={newClassCode}
                onChange={event => {
                  setNewClassCode(event.target.value)
                  setNewClassError('')
                }}
                placeholder="Passcode (at least 4 characters)"
                aria-label="Class passcode"
                maxLength={12}
              />
              <button type="submit">
                <Plus size={16} /> Create class
              </button>
            </form>
            {newClassError && <p className="gp-modal-error">{newClassError}</p>}
          </div>
        </div>
      )}
    </div>
  )
}
