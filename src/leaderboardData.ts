export type BoardRow = { name: string; points: number }
export type Student = { id: string; name: string }
export type Klass = { id: string; name: string; code: string; students: Student[] }
type Points = Record<string, Record<string, number>>

const CLASS_KEY = 'gp_classes_v2'
const POINTS_KEY = 'gp_points_v2'

function read<T>(key: string, fallback: T): T {
  try {
    const raw = localStorage.getItem(key)
    return raw ? (JSON.parse(raw) as T) : fallback
  } catch {
    return fallback
  }
}

function write(key: string, value: unknown) {
  try {
    localStorage.setItem(key, JSON.stringify(value))
  } catch {
    /* storage unavailable */
  }
}

function today() {
  return new Date().toISOString().slice(0, 10)
}

function makeId(prefix: string) {
  return `${prefix}-${Date.now().toString(36)}${Math.random().toString(36).slice(2, 6)}`
}

function normalise(list: Klass[]): Klass[] {
  return list.map(klass => ({
    ...klass,
    code: klass.code || '',
    students: Array.isArray(klass.students) ? klass.students : [],
  }))
}

export function classes(): Klass[] {
  return normalise(read<Klass[]>(CLASS_KEY, []))
}

export function saveClasses(list: Klass[]) {
  write(CLASS_KEY, list)
}

export function studentTotal(studentId: string): number {
  const points = read<Points>(POINTS_KEY, {})
  return Object.values(points[studentId] || {}).reduce((sum, value) => sum + (Number(value) || 0), 0)
}

export function globalBoard(): BoardRow[] {
  return classes()
    .flatMap(klass => klass.students.map(student => ({ name: student.name, points: studentTotal(student.id) })))
    .sort((a, b) => b.points - a.points || a.name.localeCompare(b.name))
    .slice(0, 10)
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
  const points = read<Points>(POINTS_KEY, {})
  target?.students.forEach(student => {
    delete points[student.id]
  })
  write(POINTS_KEY, points)
  const next = list.filter(klass => klass.id !== klassId)
  saveClasses(next)
  return next
}

export function addPoints(studentId: string, amount: number) {
  const points = read<Points>(POINTS_KEY, {})
  const days = { ...(points[studentId] || {}) }
  const day = today()
  days[day] = Math.max(0, (Number(days[day]) || 0) + amount)
  points[studentId] = days
  write(POINTS_KEY, points)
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
  const points = read<Points>(POINTS_KEY, {})
  if (points[studentId]) {
    delete points[studentId]
    write(POINTS_KEY, points)
  }
  return next
}

export function saveClassCode(klassId: string, code: string): Klass[] {
  const next = classes().map(klass => (klass.id === klassId ? { ...klass, code } : klass))
  saveClasses(next)
  return next
}
