export type BoardRow = { id?: string; name: string; points: number }
export type Student = { id: string; name: string }
export type Teacher = { id: string; name: string; code: string }
export type Klass = { id: string; name: string; code: string; teacher: string; students: Student[] }
export type DayScore = { day: string; points: number }
type Points = Record<string, Record<string, number>>

/* Every record is written twice: the working key and a mirror. A browser that
   drops one write (a blocked tab, a storage quota hiccup, a stale tab closing
   over a newer list) still has the other copy, so classes and daily points are
   never lost between sessions. */
const CLASS_KEY = 'gp_classes_v2'
const CLASS_MIRROR = 'gp_classes_v2_mirror'
const TEACH_KEY = 'gp_teachers_v1'
const TEACH_MIRROR = 'gp_teachers_v1_mirror'
const POINTS_KEY = 'gp_points_v2'
const POINTS_MIRROR = 'gp_points_v2_mirror'
const SAVED_KEY = 'gp_saved_at_v2'

function parse<T>(raw: string | null): T | null {
  if (!raw) return null
  try {
    const value = JSON.parse(raw) as T
    return value ?? null
  } catch {
    return null
  }
}

function readStored<T>(key: string, mirror: string): T | null {
  let primary: T | null = null
  let backup: T | null = null
  try {
    primary = parse<T>(localStorage.getItem(key))
    backup = parse<T>(localStorage.getItem(mirror))
  } catch {
    return null
  }
  const useful = (value: T | null) => {
    if (!value) return false
    if (Array.isArray(value)) return value.length > 0
    return typeof value === 'object' && Object.keys(value as object).length > 0
  }
  // An empty or broken primary silently falls back to the mirror, and repairs it.
  if (useful(primary)) return primary
  if (useful(backup)) {
    writeStored(key, mirror, backup, true)
    return backup
  }
  return primary ?? backup
}

function writeStored(key: string, mirror: string, value: unknown, fromServer = false) {
  if (!fromServer) markDirty()
  const text = JSON.stringify(value)
  try {
    localStorage.setItem(key, text)
    localStorage.setItem(mirror, text)
  } catch {
    /* storage unavailable — the data stays in memory for this session */
  }
  try {
    localStorage.setItem(SAVED_KEY, String(Date.now()))
  } catch {
    /* ignore */
  }
}

export function lastSaved(): number {
  try {
    return Number(localStorage.getItem(SAVED_KEY) || 0)
  } catch {
    return 0
  }
}

/* the teacher's own calendar day (not UTC), so points land on the right date */
export function dayKey(date: Date) {
  return `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}-${String(date.getDate()).padStart(2, '0')}`
}
function today() {
  return dayKey(new Date())
}

function makeId(prefix: string) {
  return `${prefix}-${Date.now().toString(36)}${Math.random().toString(36).slice(2, 6)}`
}

function normalise(list: Klass[]): Klass[] {
  return (Array.isArray(list) ? list : []).map(klass => ({
    ...klass,
    code: klass.code || '',
    teacher: klass.teacher || '',
    students: Array.isArray(klass.students) ? klass.students : [],
  }))
}

export function classes(): Klass[] {
  return normalise(readStored<Klass[]>(CLASS_KEY, CLASS_MIRROR) || [])
}

export function saveClasses(list: Klass[]) {
  writeStored(CLASS_KEY, CLASS_MIRROR, normalise(list))
}

export function teachers(): Teacher[] {
  const list = readStored<Teacher[]>(TEACH_KEY, TEACH_MIRROR) || []
  return (Array.isArray(list) ? list : []).map(t => ({ id: t.id, name: t.name, code: t.code || '' }))
}

function saveTeachers(list: Teacher[]) {
  writeStored(TEACH_KEY, TEACH_MIRROR, list)
}

export function createTeacher(name: string, code: string): Teacher {
  const made = { id: makeId('teacher'), name, code }
  saveTeachers([...teachers(), made])
  // the browser that adds a teacher may change that teacher's classes
  safeSet(OPEN_KEY, JSON.stringify([...openTeachers(), made.id]))
  return made
}

export function renameTeacher(teacherId: string, name: string) {
  saveTeachers(teachers().map(t => (t.id === teacherId ? { ...t, name } : t)))
}

export function removeTeacher(teacherId: string) {
  const points = readPoints()
  classes()
    .filter(klass => klass.teacher === teacherId)
    .forEach(klass => klass.students.forEach(student => delete points[student.id]))
  writePoints(points)
  saveClasses(classes().filter(klass => klass.teacher !== teacherId))
  saveTeachers(teachers().filter(t => t.id !== teacherId))
}

function readPoints(): Points {
  return readStored<Points>(POINTS_KEY, POINTS_MIRROR) || {}
}

function writePoints(points: Points) {
  writeStored(POINTS_KEY, POINTS_MIRROR, points)
}

export function studentTotal(studentId: string): number {
  const points = readPoints()
  return Object.values(points[studentId] || {}).reduce((sum, value) => sum + (Number(value) || 0), 0)
}

/* the day-by-day record a teacher can look back on months later */
export function studentDaily(studentId: string): DayScore[] {
  const days = readPoints()[studentId] || {}
  return Object.entries(days)
    .map(([day, points]) => ({ day, points: Number(points) || 0 }))
    .sort((a, b) => b.day.localeCompare(a.day))
}

export function globalBoard(): BoardRow[] {
  return classes()
    .flatMap(klass => klass.students.map(student => ({ id: student.id, name: student.name, points: studentTotal(student.id) })))
    .sort((a, b) => b.points - a.points || a.name.localeCompare(b.name))
    .slice(0, 10)
}

export function classBoard(klass: Klass): BoardRow[] {
  return klass.students
    .map(student => ({ id: student.id, name: student.name, points: studentTotal(student.id) }))
    .sort((a, b) => b.points - a.points || a.name.localeCompare(b.name))
}

export function createClass(name: string, teacherId: string): Klass[] {
  const list = classes()
  const next = [...list, { id: makeId('class'), name, code: '', teacher: teacherId, students: [] }]
  saveClasses(next)
  return next
}

export function renameClass(klassId: string, name: string): Klass[] {
  const next = classes().map(klass => (klass.id === klassId ? { ...klass, name } : klass))
  saveClasses(next)
  return next
}

export function removeClass(klassId: string): Klass[] {
  const list = classes()
  const target = list.find(klass => klass.id === klassId)
  const points = readPoints()
  target?.students.forEach(student => {
    delete points[student.id]
  })
  writePoints(points)
  const next = list.filter(klass => klass.id !== klassId)
  saveClasses(next)
  return next
}

/* A score can go down as well as up: a teacher fixing a mistake must be able to
   take points away, so a negative amount eats into earlier days as well. */
export function adjustPoints(studentId: string, amount: number) {
  const delta = Math.round(Number(amount) || 0)
  if (!delta) return
  const points = readPoints()
  const days = { ...(points[studentId] || {}) }
  const day = today()
  days[day] = (Number(days[day]) || 0) + delta
  if (days[day] < 0) {
    let debt = -days[day]
    days[day] = 0
    Object.keys(days)
      .sort()
      .reverse()
      .forEach(key => {
        if (!debt) return
        if (key === day) return
        const cut = Math.min(Math.max(0, Number(days[key]) || 0), debt)
        days[key] = (Number(days[key]) || 0) - cut
        debt -= cut
      })
  }
  points[studentId] = days
  writePoints(points)
}

export function addPoints(studentId: string, amount: number) {
  adjustPoints(studentId, amount)
}

/* set a student's lifetime total exactly — the custom score a teacher types in */
export function setStudentPoints(studentId: string, total: number) {
  const target = Math.max(0, Math.round(Number(total) || 0))
  adjustPoints(studentId, target - studentTotal(studentId))
}

export function addStudent(klassId: string, name: string): Klass[] {
  const next = classes().map(klass =>
    klass.id === klassId
      ? { ...klass, students: [...klass.students, { id: makeId('student'), name }] }
      : klass,
  )
  saveClasses(next)
  return next
}

export function renameStudent(klassId: string, studentId: string, name: string): Klass[] {
  const next = classes().map(klass =>
    klass.id === klassId
      ? { ...klass, students: klass.students.map(student => (student.id === studentId ? { ...student, name } : student)) }
      : klass,
  )
  saveClasses(next)
  return next
}

export function removeStudent(klassId: string, studentId: string): Klass[] {
  const next = classes().map(klass =>
    klass.id === klassId ? { ...klass, students: klass.students.filter(student => student.id !== studentId) } : klass,
  )
  saveClasses(next)
  const points = readPoints()
  if (points[studentId]) {
    delete points[studentId]
    writePoints(points)
  }
  return next
}

export function saveClassCode(klassId: string, code: string): Klass[] {
  const next = classes().map(klass => (klass.id === klassId ? { ...klass, code } : klass))
  saveClasses(next)
  return next
}

/* A plain JSON copy of everything, for keeping a term's scores safe. */
export function exportAll(): string {
  return JSON.stringify({ savedAt: new Date().toISOString(), classes: classes(), points: readPoints() }, null, 2)
}

export function importAll(text: string): boolean {
  try {
    const data = JSON.parse(text) as { classes?: Klass[]; points?: Points }
    if (!data || !Array.isArray(data.classes)) return false
    saveClasses(data.classes)
    if (data.points && typeof data.points === 'object') writePoints(data.points)
    return true
  } catch {
    return false
  }
}


/* ── server sync ──────────────────────────────────────────────────────
   The server keeps the one true copy (permanently, with a saved copy for
   every day). This browser keeps a working copy so the board opens at once
   and still works if the connection drops; changes are sent to the server a
   moment after they are made, and again later if sending failed. */
const TOKENS_KEY = 'gp_tokens_v1'
const DIRTY_KEY = 'gp_dirty_v1'
const SYNCED_KEY = 'gp_synced_v1'
// which wipe of the board this browser has seen: when the server's differs, this
// browser's old classes and points are dropped instead of being sent up again
const RESET_KEY = 'gp_reset_v1'
// teachers opened (or added) on this browser before the server gave a token
const OPEN_KEY = 'gp_open_teachers_v1'
function openTeachers(): string[] {
  return parse<string[]>(safeGet(OPEN_KEY)) || []
}

export type SyncState = {
  status: 'local' | 'syncing' | 'saved' | 'offline'
  storage: 'database' | 'file' | null
  updatedAt: string | null
}
const sync: SyncState = { status: 'local', storage: null, updatedAt: null }
const listeners = new Set<() => void>()
let edits = 0
let pushTimer = 0
let pushing: Promise<void> | null = null

export function syncState(): SyncState {
  return { ...sync }
}
export function onBoardChange(fn: () => void) {
  listeners.add(fn)
  return () => {
    listeners.delete(fn)
  }
}
const notify = () => listeners.forEach(fn => fn())

function readTokens(): Record<string, string> {
  return parse<Record<string, string>>(safeGet(TOKENS_KEY)) || {}
}
function safeGet(key: string) {
  try {
    return localStorage.getItem(key)
  } catch {
    return null
  }
}
function safeSet(key: string, value: string) {
  try {
    localStorage.setItem(key, value)
  } catch {
    /* ignore */
  }
}
function markDirty() {
  edits++
  safeSet(DIRTY_KEY, '1')
  window.clearTimeout(pushTimer)
  pushTimer = window.setTimeout(() => void pushNow(), 700)
}

type ServerReply = { ok: boolean; reset?: boolean; storage?: 'database' | 'file'; updatedAt?: string; doc?: { teachers?: Teacher[]; classes: Klass[]; points: Points; reset?: string }; tokens?: Record<string, string>; error?: string }

function takeServer(reply: ServerReply) {
  if (!reply.doc) return
  writeStored(TEACH_KEY, TEACH_MIRROR, reply.doc.teachers || [], true)
  writeStored(CLASS_KEY, CLASS_MIRROR, normalise(reply.doc.classes), true)
  writeStored(POINTS_KEY, POINTS_MIRROR, reply.doc.points || {}, true)
  safeSet(RESET_KEY, reply.doc.reset || '')
  sync.storage = reply.storage || sync.storage
  sync.updatedAt = reply.updatedAt || sync.updatedAt
}

/* the board was cleared on the server: forget this browser's old copy and take the server's */
function adoptReset(reply: ServerReply) {
  safeSet(TOKENS_KEY, '{}')
  safeSet(DIRTY_KEY, '0')
  safeSet(SYNCED_KEY, '1')
  edits++
  takeServer(reply)
  sync.status = 'saved'
}
const staleReset = (reply: ServerReply) => !!reply.doc && (reply.doc.reset || '') !== (safeGet(RESET_KEY) || '')

async function pushNow(migrate = false): Promise<void> {
  if (pushing) {
    await pushing
    if (safeGet(DIRTY_KEY) !== '1') return
  }
  const sentAt = edits
  sync.status = 'syncing'
  notify()
  pushing = (async () => {
    try {
      const res = await fetch('/api/board/save', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        credentials: 'same-origin',
        body: JSON.stringify({ doc: { teachers: teachers(), classes: classes(), points: readPoints() }, tokens: readTokens(), migrate, reset: safeGet(RESET_KEY) || '' }),
      })
      const reply = (await res.json()) as ServerReply
      if (res.status === 409 && reply.reset) {
        adoptReset(reply)
        return
      }
      if (!res.ok || !reply.ok) throw new Error(reply.error || String(res.status))
      safeSet(TOKENS_KEY, JSON.stringify({ ...readTokens(), ...(reply.tokens || {}) }))
      safeSet(SYNCED_KEY, '1')
      if (edits === sentAt) {
        // nothing changed while sending: the server's merged copy becomes ours
        takeServer(reply)
        safeSet(DIRTY_KEY, '0')
        sync.status = 'saved'
      } else {
        sync.status = 'syncing'
        window.setTimeout(() => void pushNow(), 300)
      }
    } catch {
      sync.status = 'offline'
      window.setTimeout(() => {
        if (safeGet(DIRTY_KEY) === '1') void pushNow()
      }, 15000)
    }
  })()
  await pushing
  pushing = null
  notify()
}

/* load the server's board; the first time on this browser, its own saved
   classes are sent up too, so nothing typed in before is lost */
export async function pullBoard(): Promise<void> {
  if (pushing) return
  try {
    const before = edits
    const res = await fetch('/api/board', { credentials: 'same-origin', cache: 'no-store' })
    const reply = (await res.json()) as ServerReply
    if (!res.ok || !reply.ok) throw new Error(String(res.status))
    // the board was cleared on the server since this browser last saw it
    if (staleReset(reply)) {
      adoptReset(reply)
      notify()
      return
    }
    if (safeGet(SYNCED_KEY) !== '1' && classes().length) return await pushNow(true)
    if (safeGet(DIRTY_KEY) === '1') return await pushNow()
    if (edits !== before || safeGet(DIRTY_KEY) === '1') return
    // an empty server never wipes scores this browser still has: they are sent up instead
    if (reply.doc && !reply.doc.classes.length && classes().length) return await pushNow(true)
    safeSet(SYNCED_KEY, '1')
    takeServer(reply)
    sync.status = 'saved'
  } catch {
    sync.status = 'offline'
  }
  notify()
}

/* send now and wait: true only when the server has kept this student's new total */
export async function saveAndCheck(studentId: string): Promise<boolean> {
  const want = studentTotal(studentId)
  window.clearTimeout(pushTimer)
  await pushNow()
  if (safeGet(DIRTY_KEY) === '1') await pushNow()
  return sync.status === 'saved' && studentTotal(studentId) === want
}

let started = false
export function startBoardSync() {
  if (started) return
  started = true
  void pullBoard()
  // keep every open screen up to date with other devices' changes
  window.setInterval(() => {
    if (document.visibilityState === 'visible') void pullBoard()
  }, 20000)
  window.addEventListener('focus', () => void pullBoard())
  window.addEventListener('online', () => void pullBoard())
}

/* open a teacher with their passcode: checked by the server, which hands back a
   token for changing that teacher's classes from this browser */
export async function unlockTeacher(teacherId: string, code: string): Promise<boolean> {
  try {
    const res = await fetch('/api/board/unlock', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      credentials: 'same-origin',
      body: JSON.stringify({ teacherId, code }),
    })
    const reply = (await res.json()) as { ok: boolean; token?: string }
    if (res.ok && reply.ok && reply.token) {
      safeSet(TOKENS_KEY, JSON.stringify({ ...readTokens(), [teacherId]: reply.token }))
      return true
    }
    return false
  } catch {
    return false
  }
}

export function canEditTeacher(teacherId: string) {
  return !!readTokens()[teacherId] || openTeachers().includes(teacherId)
}

/* the saved copy of any earlier day, from the server */
export async function savedDays(): Promise<string[]> {
  try {
    const res = await fetch('/api/board/days', { credentials: 'same-origin', cache: 'no-store' })
    const reply = (await res.json()) as { ok: boolean; days?: string[] }
    return reply.ok && reply.days ? reply.days : []
  } catch {
    return []
  }
}
export async function savedDay(day: string): Promise<string | null> {
  try {
    const res = await fetch(`/api/board/day/${day}`, { credentials: 'same-origin', cache: 'no-store' })
    const reply = (await res.json()) as { ok: boolean; doc?: unknown }
    return reply.ok && reply.doc ? JSON.stringify({ day, ...(reply.doc as object) }, null, 2) : null
  } catch {
    return null
  }
}

/* ── numbers for the boards ───────────────────────────────────────── */
export type Range = 'today' | 'week' | 'month' | 'all'

function rangeStart(range: Range): string {
  const d = new Date()
  if (range === 'today') return dayKey(d)
  if (range === 'week') {
    d.setDate(d.getDate() - ((d.getDay() + 6) % 7)) // Monday
    return dayKey(d)
  }
  if (range === 'month') return dayKey(new Date(d.getFullYear(), d.getMonth(), 1))
  return '0000-00-00'
}

export type RankedRow = BoardRow & { id: string; klass: string; today: number }

/* top players for a time range, with what each earned today */
export function rankedBoard(range: Range, limit = 10, klassId?: string): RankedRow[] {
  const points = readPoints()
  const from = rangeStart(range)
  const day = today()
  return classes()
    .filter(klass => !klassId || klass.id === klassId)
    .flatMap(klass =>
      klass.students.map(student => {
        const days = points[student.id] || {}
        let sum = 0
        for (const [key, value] of Object.entries(days)) if (key >= from) sum += Number(value) || 0
        return { id: student.id, name: student.name, klass: klass.name, points: sum, today: Number(days[day]) || 0 }
      }),
    )
    .sort((a, b) => b.points - a.points || a.name.localeCompare(b.name))
    .slice(0, limit)
}


/* close a teacher on this browser again */
export function lockTeacher(teacherId: string) {
  const tokens = readTokens()
  delete tokens[teacherId]
  safeSet(TOKENS_KEY, JSON.stringify(tokens))
  safeSet(OPEN_KEY, JSON.stringify(openTeachers().filter(id => id !== teacherId)))
}
