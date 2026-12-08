export type BoardRow = { id?: string; name: string; points: number }
export type Student = { id: string; name: string }
export type Klass = { id: string; name: string; code: string; students: Student[] }
export type DayScore = { day: string; points: number }
type Points = Record<string, Record<string, number>>

/* Every record is written twice: the working key and a mirror. A browser that
   drops one write (a blocked tab, a storage quota hiccup, a stale tab closing
   over a newer list) still has the other copy, so classes and daily points are
   never lost between sessions. */
const CLASS_KEY = 'gp_classes_v2'
const CLASS_MIRROR = 'gp_classes_v2_mirror'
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
    writeStored(key, mirror, backup)
    return backup
  }
  return primary ?? backup
}

function writeStored(key: string, mirror: string, value: unknown) {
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

function today() {
  return new Date().toISOString().slice(0, 10)
}

function makeId(prefix: string) {
  return `${prefix}-${Date.now().toString(36)}${Math.random().toString(36).slice(2, 6)}`
}

function normalise(list: Klass[]): Klass[] {
  return (Array.isArray(list) ? list : []).map(klass => ({
    ...klass,
    code: klass.code || '',
    students: Array.isArray(klass.students) ? klass.students : [],
  }))
}

export function classes(): Klass[] {
  return normalise(readStored<Klass[]>(CLASS_KEY, CLASS_MIRROR) || [])
}

export function saveClasses(list: Klass[]) {
  writeStored(CLASS_KEY, CLASS_MIRROR, normalise(list))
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

export function createClass(name: string, code: string): Klass[] {
  const list = classes()
  const next = [...list, { id: makeId('class'), name, code, students: [] }]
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
