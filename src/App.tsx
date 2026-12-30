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
import TopBoard, { ClassBoard } from './components/TopBoard'
import {
  addPoints,
  saveAndCheck,
  addStudent as addStudentToClass,
  canEditTeacher,
  classes as loadClasses,
  createClass,
  createTeacher,
  globalBoard,
  lockTeacher,
  onBoardChange,
  removeClass,
  removeStudent,
  removeTeacher,
  renameClass,
  renameStudent,
  renameTeacher,
  startBoardSync,
  syncState,
  teachers as loadTeachers,
  unlockTeacher,
  type BoardRow,
  type Klass,
  type Student,
  type Teacher,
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
const BRAIN_GAMES: Game = { id: 'brain-games', title: 'Brain Games', img: '/images/games/brain-games.jpg?v=3', src: '/brain-games.html', tag: 'Fun' }
const PENALTY: Game = { id: 'penalty', title: 'Penalty Shootout', img: '/images/games/penalty.jpg?v=2', src: '/penalty.html', tag: 'Fun' }
const LASER_CAGE: Game = { id: 'laser-cage', title: 'Laser Cage', img: '/images/games/laser-cage.jpg', src: '/laser-cage.html', tag: 'Fun' }
const RACE_GAMES: Game = { id: 'race-games', title: 'Race Games', img: '/images/games/race-games.jpg', src: '/race-games.html', tag: 'Fun' }
const SHOOTING_GAMES: Game = { id: 'shooting-games', title: 'Shooting Games', img: '/images/games/shooting-games.jpg', src: '/shooting-games.html', tag: 'Fun' }
const HIDE_GAMES: Game = { id: 'hide-games', title: 'Hide and Seek Games', img: '/images/games/hide-games.jpg', src: '/hide-games.html', tag: 'Fun' }
const FUN_GAMES: Game[] = [SUPERHERO, PENALTY, BRAIN_GAMES, RACE_GAMES, SHOOTING_GAMES, HIDE_GAMES, GULLI_DANDA, IMPOSTER, GUESS_GAMES, SKY_BRIDGE, LUDO]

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

/* a tap that has to be made twice: the first arms it, the second does it */
function useTwoTap() {
  const [armed, setArmed] = useState<string | null>(null)
  const tap = (key: string, act: () => void) => {
    if (armed === key) {
      setArmed(null)
      act()
      return
    }
    setArmed(key)
    window.setTimeout(() => setArmed(current => (current === key ? null : current)), 2800)
  }
  return { armed, tap }
}

/* the class a teacher has opened: name, − 10 +, save. Nothing else. */
function ScorePanel({ klass, onChange, onLocked }: { klass: Klass; onChange: () => void; onLocked: () => void }) {
  const [name, setName] = useState('')
  const [amount, setAmount] = useState<Record<string, number>>({})
  const [saved, setSaved] = useState<string | null>(null)
  const [editingId, setEditingId] = useState<string | null>(null)
  const [draft, setDraft] = useState('')
  const { armed, tap } = useTwoTap()
  const value = (id: string) => amount[id] ?? 10
  const add = (event: FormEvent) => {
    event.preventDefault()
    const v = name.trim()
    if (!v) return
    addStudentToClass(klass.id, v)
    setName('')
    onChange()
  }
  const [failed, setFailed] = useState<string | null>(null)
  const [busy, setBusy] = useState<string | null>(null)
  const save = async (student: Student) => {
    if (busy) return
    setBusy(student.id)
    setFailed(null)
    addPoints(student.id, value(student.id))
    onChange()
    const ok = await saveAndCheck(student.id)
    setBusy(null)
    onChange()
    if (!ok) {
      // the server did not take it: ask the password again, then Save once more
      setFailed(student.id)
      onLocked()
      return
    }
    setAmount(prev => ({ ...prev, [student.id]: 10 }))
    setSaved(student.id)
    window.setTimeout(() => setSaved(current => (current === student.id ? null : current)), 1500)
  }
  const commitRename = (student: Student) => {
    const v = draft.trim()
    if (v && v !== student.name) renameStudent(klass.id, student.id, v)
    setEditingId(null)
    onChange()
  }
  return (
    <div className="gp-score">
      {klass.students.map(student => (
        <div className="gp-score-row" key={student.id}>
          {editingId === student.id ? (
            <input
              className="gp-score-name-input"
              value={draft}
              autoFocus
              aria-label="Name"
              onChange={event => setDraft(event.target.value)}
              onKeyDown={event => {
                if (event.key === 'Enter') commitRename(student)
                if (event.key === 'Escape') setEditingId(null)
              }}
              onBlur={() => commitRename(student)}
            />
          ) : (
            <b
              className="gp-score-name"
              onClick={() => {
                setEditingId(student.id)
                setDraft(student.name)
              }}
            >
              {student.name}
            </b>
          )}
          <span className="gp-score-step">
            <button type="button" aria-label="Minus" onClick={() => setAmount(prev => ({ ...prev, [student.id]: value(student.id) - 1 }))}>
              −
            </button>
            <em>{value(student.id)}</em>
            <button type="button" aria-label="Plus" onClick={() => setAmount(prev => ({ ...prev, [student.id]: value(student.id) + 1 }))}>
              +
            </button>
          </span>
          <button
            type="button"
            className={`gp-score-save${failed === student.id ? ' is-failed' : ''}`}
            aria-label="Save"
            disabled={busy === student.id}
            onClick={() => void save(student)}
          >
            {busy === student.id ? '…' : saved === student.id ? <Check size={18} /> : failed === student.id ? '✗' : 'Save'}
          </button>
          <button
            type="button"
            className={`gp-icon-btn ${armed === student.id ? 'is-danger' : ''}`}
            aria-label="Delete"
            onClick={() =>
              tap(student.id, () => {
                removeStudent(klass.id, student.id)
                onChange()
              })
            }
          >
            {armed === student.id ? <Check size={15} /> : <Trash2 size={15} />}
          </button>
        </div>
      ))}
      <form className="gp-score-add" onSubmit={add}>
        <input value={name} onChange={event => setName(event.target.value)} placeholder="Name" aria-label="Name" />
        <button type="submit" aria-label="Add">
          <UserPlus size={18} />
        </button>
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
  const [boardTab, setBoardTab] = useState<'global' | 'teachers'>('global')
  const [classList, setClassList] = useState<Klass[]>(() => loadClasses())
  const [teacherList, setTeacherList] = useState<Teacher[]>(() => loadTeachers())
  const [activeTeacher, setActiveTeacher] = useState('')
  const [activeClass, setActiveClass] = useState('')
  // one small box for every name or passcode: add / rename a teacher or class, or open a teacher
  const [editing, setEditing] = useState(false)
  const editAfterUnlock = useRef(false)
  const [ask, setAsk] = useState<null | 'teacher' | 'class' | 'unlock' | 'renameTeacher' | 'renameClass'>(null)
  const [askName, setAskName] = useState('')
  const [askCode, setAskCode] = useState('')
  const [askBad, setAskBad] = useState(false)
  const [, setOpenTick] = useState(0)
  const twoTap = useTwoTap()
  const [globalRows, setGlobalRows] = useState<BoardRow[]>(() => globalBoard())

  // the board lives on the server: load it, then keep this screen up to date
  const [boardVersion, setBoardVersion] = useState(0)
  useEffect(() => {
    const off = onBoardChange(() => {
      setClassList(loadClasses())
      setTeacherList(loadTeachers())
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
    if (!ask) return
    const onKey = (event: KeyboardEvent) => {
      if (event.key === 'Escape') setAsk(null)
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [ask])

  const skill = SKILLS.find(item => item.id === skillId) || SKILLS[0]
  const band = skill.bands.find(item => item.id === bandId) || skill.bands[0]
  const teacherData = teacherList.find(item => item.id === activeTeacher) || teacherList[0]
  const teacherClasses = teacherData ? classList.filter(item => item.teacher === teacherData.id) : []
  const activeClassData = teacherClasses.find(item => item.id === activeClass) || teacherClasses[0]
  const teacherOpenHere = !!teacherData && canEditTeacher(teacherData.id)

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
    setClassList(loadClasses())
    setTeacherList(loadTeachers())
    if (!supabase) setGlobalRows(globalBoard())
  }
  const openAsk = (kind: NonNullable<typeof ask>, name = '') => {
    setAsk(kind)
    setAskName(name)
    setAskCode('')
    setAskBad(false)
  }
  const submitAsk = async (event: FormEvent) => {
    event.preventDefault()
    const name = askName.trim()
    const code = askCode.trim()
    if (ask === 'unlock') {
      if (!teacherData || !code) return
      if (!(await unlockTeacher(teacherData.id, code))) {
        setAskBad(true)
        return
      }
      setOpenTick(n => n + 1)
      if (editAfterUnlock.current) setEditing(true)
      editAfterUnlock.current = false
    } else if (ask === 'teacher') {
      if (!name || code.length < 4) {
        setAskBad(true)
        return
      }
      const made = createTeacher(name, code)
      setActiveTeacher(made.id)
      setActiveClass('')
    } else if (ask === 'class') {
      if (!name || !teacherData) return
      const list = createClass(name, teacherData.id)
      setActiveClass(list[list.length - 1].id)
    } else if (ask === 'renameTeacher') {
      if (!name || !teacherData) return
      renameTeacher(teacherData.id, name)
    } else if (ask === 'renameClass') {
      if (!name || !activeClassData) return
      renameClass(activeClassData.id, name)
    }
    setAsk(null)
    refreshClasses()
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
    content = (
      <div className="gp-board">
        <div className="gp-board-top">
          <div className="gp-board-tabs">
            <button className={boardTab === 'global' ? 'is-on' : ''} onClick={() => setBoardTab('global')}>
              Top 10 Global
            </button>
            <button className={boardTab === 'teachers' ? 'is-on' : ''} onClick={() => setBoardTab('teachers')}>
              Teachers
            </button>
          </div>
        </div>
        {boardTab === 'teachers' ? (
          <>
            <div className="gp-class-chips">
              {teacherList.map(item => (
                <button
                  key={item.id}
                  className={teacherData?.id === item.id ? 'is-on' : ''}
                  onClick={() => {
                    setActiveTeacher(item.id)
                    setActiveClass('')
                  }}
                >
                  {item.name}
                </button>
              ))}
              <button className="gp-new-class" aria-label="Add teacher" onClick={() => openAsk('teacher')}>
                <Plus size={16} />
              </button>
              {teacherData && (
                <span className="gp-tools">
                  {teacherOpenHere ? (
                    <>
                      <button className="gp-icon-btn" aria-label="Edit teacher" onClick={() => openAsk('renameTeacher', teacherData.name)}>
                        <Pencil size={15} />
                      </button>
                      <button
                        className={`gp-icon-btn ${twoTap.armed === 'teacher' ? 'is-danger' : ''}`}
                        aria-label="Delete teacher"
                        onClick={() =>
                          twoTap.tap('teacher', () => {
                            removeTeacher(teacherData.id)
                            lockTeacher(teacherData.id)
                            setActiveTeacher('')
                            setActiveClass('')
                            refreshClasses()
                          })
                        }
                      >
                        {twoTap.armed === 'teacher' ? <Check size={15} /> : <Trash2 size={15} />}
                      </button>
                      <button
                        className="gp-icon-btn"
                        aria-label="Lock"
                        onClick={() => {
                          lockTeacher(teacherData.id)
                          setOpenTick(n => n + 1)
                        }}
                      >
                        <Lock size={15} />
                      </button>
                    </>
                  ) : (
                    <button
                      className="gp-icon-btn"
                      aria-label="Open"
                      onClick={() => {
                        editAfterUnlock.current = false
                        openAsk('unlock')
                      }}
                    >
                      <KeyRound size={15} />
                    </button>
                  )}
                </span>
              )}
            </div>
            {teacherData && (teacherClasses.length > 0 || teacherOpenHere) && (
              <div className="gp-class-chips gp-class-chips--sub">
                {teacherClasses.map(item => (
                  <button
                    key={item.id}
                    className={activeClassData?.id === item.id ? 'is-on' : ''}
                    onClick={() => {
                      setActiveClass(item.id)
                      setEditing(false)
                    }}
                  >
                    {item.name}
                  </button>
                ))}
                {teacherOpenHere && (
                  <>
                    <button className="gp-new-class" aria-label="Add class" onClick={() => openAsk('class')}>
                      <Plus size={16} />
                    </button>
                    {activeClassData && (
                      <span className="gp-tools">
                        <button className="gp-icon-btn" aria-label="Edit class" onClick={() => openAsk('renameClass', activeClassData.name)}>
                          <Pencil size={15} />
                        </button>
                        <button
                          className={`gp-icon-btn ${twoTap.armed === 'class' ? 'is-danger' : ''}`}
                          aria-label="Delete class"
                          onClick={() =>
                            twoTap.tap('class', () => {
                              removeClass(activeClassData.id)
                              setActiveClass('')
                              refreshClasses()
                            })
                          }
                        >
                          {twoTap.armed === 'class' ? <Check size={15} /> : <Trash2 size={15} />}
                        </button>
                      </span>
                    )}
                  </>
                )}
              </div>
            )}
            {activeClassData &&
              (editing && teacherOpenHere ? (
                <>
                  <ScorePanel
                    key={activeClassData.id}
                    klass={activeClassData}
                    onChange={refreshClasses}
                    onLocked={() => {
                      editAfterUnlock.current = true
                      openAsk('unlock')
                    }}
                  />
                  <button
                    className="gp-class-edit"
                    onClick={() => {
                      setEditing(false)
                      if (teacherData) lockTeacher(teacherData.id)
                      setOpenTick(n => n + 1)
                    }}
                  >
                    <Check size={17} /> Done
                  </button>
                </>
              ) : (
                <>
                  <ClassBoard key={activeClassData.id} version={boardVersion} klassId={activeClassData.id} />
                  <button
                    className="gp-class-edit"
                    onClick={() => {
                      editAfterUnlock.current = true
                      openAsk('unlock')
                    }}
                  >
                    <Pencil size={16} /> Edit
                  </button>
                </>
              ))}
          </>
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
      {ask && (
        <div className="gp-modal" role="dialog" aria-modal="true" onClick={event => event.target === event.currentTarget && setAsk(null)}>
          <div className="gp-modal-card gp-ask">
            <button className="gp-modal-close" aria-label="Close" onClick={() => setAsk(null)}>
              <X size={18} />
            </button>
            <form className="gp-class-form" onSubmit={submitAsk}>
              {ask !== 'unlock' && (
                <input
                  value={askName}
                  onChange={event => {
                    setAskName(event.target.value)
                    setAskBad(false)
                  }}
                  placeholder="Name"
                  aria-label="Name"
                  maxLength={40}
                  autoFocus
                />
              )}
              {(ask === 'unlock' || ask === 'teacher') && (
                <input
                  type="password"
                  value={askCode}
                  className={askBad ? 'is-bad' : ''}
                  onChange={event => {
                    setAskCode(event.target.value)
                    setAskBad(false)
                  }}
                  placeholder="Passcode"
                  aria-label="Passcode"
                  maxLength={12}
                  autoFocus={ask === 'unlock'}
                />
              )}
              <button type="submit" aria-label="OK">
                <Check size={18} />
              </button>
            </form>
          </div>
        </div>
      )}
    </div>
  )
}
