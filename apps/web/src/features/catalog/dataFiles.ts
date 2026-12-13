export type DraftCourse = {
  courseId: string
  name: string
  enrolled: number
  lecturer: string
  durationMinutes?: number
  allowedSlotIds: string[]
  requireLab: boolean
  conflictIds: string[]
  studentIds: string[]
}

export const samples = {
  courses: [
    'ma_mon,ten_mon,so_sv,giang_vien,thoi_luong,ca_cho_phep,phong_may,dinh',
    'MATH,Toán,25,Nguyễn Minh,90,,0,1',
    'WEB,Lập trình Web,32,Trần Huy,60,,0,2',
  ].join('\r\n'),
  enrollments: [
    'ma_sv,ma_mon,ten_mon,giang_vien,thoi_luong,ca_cho_phep,phong_may',
    'SV01,MATH,Toán,Nguyễn Minh,90,,0',
    'SV02,MATH,Toán,Nguyễn Minh,90,,0',
    'SV03,MATH,Toán,Nguyễn Minh,90,,0',
    'SV02,WEB,Lập trình Web,Trần Huy,60,,0',
    'SV04,WEB,Lập trình Web,Trần Huy,60,,0',
    'SV05,WEB,Lập trình Web,Trần Huy,60,,0',
  ].join('\r\n'),
  dimacs: ['c Hai môn phải thi khác ca', 'p edge 2 1', 'e 1 2'].join('\r\n'),
}

const courseLimit = 10_000
const validCode = /^[a-z0-9][a-z0-9_.-]{0,63}$/i
type Row = { line: number; cells: string[] }
type Entry = { course: DraftCourse; vertex?: number; line: number }

function fail(kind: 'CSV' | 'DIMACS', line: number, message: string): never {
  throw new Error(kind + ' · Dòng ' + line + ' · ' + message)
}

function integer(value: string, min: number, max: number) {
  return /^\d+$/.test(value) && Number(value) >= min && Number(value) <= max
}

// Keep the physical starting line even for a quoted field spanning multiple lines.
function* rows(text: string): Generator<Row> {
  const header = text.trimStart().split(/[\r\n]/, 1)[0]
  const sep = header.includes(';') ? ';' : ','
  let line = 1,
    start = 1
  let cells: string[] = []
  let value = '',
    quoted = false,
    closed = false
  for (let i = 0; i <= text.length; i++) {
    let c = text[i] ?? '\n'
    if (c === '\r') {
      if (text[i + 1] === '\n') i++
      c = '\n'
    }
    if (quoted) {
      if (c === '"') {
        if (text[i + 1] === '"') {
          value += '"'
          i++
        } else {
          quoted = false
          closed = true
        }
      } else {
        if (c === '\n') line++
        value += c
      }
    } else if (c === sep || c === '\n') {
      cells.push(value.trim())
      value = ''
      closed = false
      if (c === '\n') {
        if (cells.length > 1 || cells[0]) yield { line: start, cells }
        cells = []
        start = ++line
      }
    } else if (closed) {
      if (c.trim()) fail('CSV', line, 'Có ký tự thừa sau dấu ngoặc kép.')
    } else if (c === '"') {
      if (value.trim()) fail('CSV', line, 'Dấu ngoặc kép đặt sai vị trí.')
      value = ''
      quoted = true
    } else {
      value += c
    }
  }
  if (quoted) fail('CSV', start, 'Chưa đóng dấu ngoặc kép.')
}

const labels = {
  ma_mon: ['courseid'],
  ten_mon: ['name'],
  ma_sv: ['studentid'],
  so_sv: ['enrolled', 'si_so', 'so_sinh_vien'],
  giang_vien: ['lecturer'],
  thoi_luong: ['durationminutes', 'so_phut', 'thoi_luong_phut'],
  ca_cho_phep: ['allowedslotids'],
  phong_may: ['requirelab'],
  dinh: ['vertex', 'vertexid'],
  mon_xung_dot: ['conflictids'],
}
type Column = keyof typeof labels

function columns({ cells, line }: Row) {
  const index = new Map<Column, number>()
  cells.forEach((label, i) => {
    const text = label
      .toLowerCase()
      .normalize('NFD')
      .replace(/[\u0300-\u036f]/g, '')
      .replace(/đ/g, 'd')
      .replace(/\s+/g, '_')
    const key = (Object.keys(labels) as Column[]).find((k) => k === text || labels[k].includes(text))
    if (!key)
      fail('CSV', line, 'Không nhận ra cột ' + (label || i + 1) + '. Hãy kiểm tra tiêu đề trong tệp mẫu.')
    if (index.has(key)) fail('CSV', line, 'Trùng cột ' + key + '.')
    index.set(key, i)
  })
  if (!index.has('ma_mon') || !index.has('ten_mon') || !(index.has('ma_sv') || index.has('so_sv')))
    fail('CSV', line, 'Cần ma_mon, ten_mon và một trong hai cột ma_sv hoặc so_sv.')
  return index
}

function codes(text: string, line: number, label: string) {
  if (!text) return []
  const list = text.split('|').map((v) => v.trim())
  if (new Set(list).size !== list.length || list.some((code) => !validCode.test(code)))
    fail('CSV', line, label + ' có mã trùng hoặc không hợp lệ. Dùng dấu | để phân cách các mã.')
  return list.sort()
}

function readCsv(text: string, allSlots: string[]): Entry[] {
  const source = rows(text)
  const header = source.next().value as Row | undefined
  if (!header) throw new Error('CSV trống. Hãy chọn tệp có tiêu đề và dữ liệu.')
  const index = columns(header)
  const entries = new Map<string, Entry>()
  const slots = new Set(allSlots)
  const duplicates = new Map<string, number>()
  const vertices = new Map<number, string>()
  for (const { cells, line } of source) {
    if (cells.length !== header.cells.length) fail('CSV', line, 'Số cột không khớp với hàng tiêu đề.')
    const field = (k: Column) => cells[index.get(k) ?? -1] ?? ''
    const courseId = field('ma_mon')
    const name = field('ten_mon')
    const lecturer = field('giang_vien').normalize('NFC').replace(/\s+/g, ' ')
    const student = field('ma_sv')
    const size = field('so_sv')
    const duration = field('thoi_luong')
    const lab = field('phong_may')
    const position = field('dinh')
    if (!validCode.test(courseId)) fail('CSV', line, 'Mã môn trống hoặc không hợp lệ.')
    if (!name || name.length > 160) fail('CSV', line, 'Tên môn phải có từ 1 đến 160 ký tự.')
    if (lecturer.length > 160) fail('CSV', line, 'Tên giảng viên dài quá 160 ký tự.')
    if (index.has('ma_sv') && !validCode.test(student))
      fail('CSV', line, 'Mã sinh viên trống hoặc không hợp lệ.')
    if (index.has('so_sv') && !integer(size, 1, 1_000_000))
      fail('CSV', line, 'Số sinh viên phải là số nguyên từ 1 đến 1.000.000.')
    if (duration && !integer(duration, 1, 600))
      fail('CSV', line, 'Thời lượng phải là số nguyên từ 1 đến 600 phút.')
    if (!/^(0|1|true|false)?$/i.test(lab)) fail('CSV', line, 'Cột phòng máy chỉ nhận 0 hoặc 1.')
    if (position && !integer(position, 1, courseLimit))
      fail('CSV', line, 'Số đỉnh phải là số nguyên từ 1 đến 10.000.')

    const vertex = position ? Number(position) : undefined
    const requireLab = /^(1|true)$/i.test(lab)
    const durationMinutes = duration ? Number(duration) : undefined
    const allowedSlotIds = field('ca_cho_phep')
      ? codes(field('ca_cho_phep'), line, 'Ca cho phép')
      : allSlots
    const unknown = allowedSlotIds === allSlots ? undefined : allowedSlotIds.find((id) => !slots.has(id))
    if (unknown) fail('CSV', line, 'Ca ' + unknown + ' không có trong học kỳ.')
    const conflictIds = codes(field('mon_xung_dot'), line, 'Môn xung đột')
    if (conflictIds.includes(courseId)) fail('CSV', line, 'Môn không được xung đột với chính nó.')
    const existing = entries.get(courseId)
    const key = courseId + '|' + student
    if (student && duplicates.has(key))
      fail('CSV', line, 'Trùng đăng ký của dòng ' + duplicates.get(key) + '.')
    if (existing) {
      if (!student) fail('CSV', line, 'Trùng mã môn ' + courseId + ' với dòng ' + existing.line + '.')
      const first = existing.course
      if (
        existing.vertex !== vertex ||
        first.name !== name ||
        first.lecturer !== lecturer ||
        first.durationMinutes !== durationMinutes ||
        first.requireLab !== requireLab ||
        first.enrolled !== Number(size) ||
        first.conflictIds.join('|') !== conflictIds.join('|') ||
        (first.allowedSlotIds !== allowedSlotIds && first.allowedSlotIds.join('|') !== allowedSlotIds.join('|'))
      )
        fail('CSV', line, 'Thông tin môn ' + courseId + ' không thống nhất với dòng ' + existing.line + '.')
      first.studentIds.push(student)
    } else {
      if (entries.size >= courseLimit) fail('CSV', line, 'Chỉ nhận tối đa 10.000 môn.')
      if (vertex && vertices.has(vertex))
        fail('CSV', line, 'Đỉnh ' + vertex + ' đã gắn với môn ' + vertices.get(vertex) + '.')
      if (vertex) vertices.set(vertex, courseId)
      entries.set(courseId, {
        line,
        vertex,
        course: {
          courseId,
          name,
          enrolled: Number(size),
          lecturer,
          durationMinutes,
          requireLab,
          allowedSlotIds,
          conflictIds,
          studentIds: student ? [student] : [],
        },
      })
    }
    if (student) duplicates.set(key, line)
  }
  if (!entries.size) throw new Error('CSV chỉ có tiêu đề. Hãy thêm ít nhất một môn.')
  for (const { course, vertex, line } of entries.values()) {
    // Compare default slots by reference while reading, then allow editing each course independently.
    if (course.allowedSlotIds === allSlots) course.allowedSlotIds = [...allSlots]
    if (vertices.size && (!vertex || vertex > entries.size))
      fail('CSV', line, 'Cột dinh phải đánh số đủ từ 1 đến ' + entries.size + ' hoặc để trống toàn bộ.')
    if (course.studentIds.length) {
      if (course.enrolled && course.enrolled !== course.studentIds.length)
        fail('CSV', line, 'Sĩ số môn ' + course.courseId + ' không khớp số đăng ký thực tế.')
      course.enrolled = course.studentIds.length
    }
    for (const other of course.conflictIds) {
      if (!entries.has(other)) fail('CSV', line, 'Môn xung đột ' + other + ' không có trong tệp.')
    }
  }
  return [...entries.values()]
}

function applyGraph(text: string, entries: Entry[], slots: string[]): DraftCourse[] {
  let declared: number | undefined
  let header = 0
  const vertices: DraftCourse[] = []
  const seen = new Set<number>()
  const known = new Map<string, Set<string>>()
  // Preserve CSV display order while mapping edges through explicit vertex numbers.
  for (const [index, entry] of entries.entries()) {
    vertices[(entry.vertex ?? index + 1) - 1] = entry.course
    known.set(entry.course.courseId, new Set(entry.course.conflictIds))
  }
  let line = 0
  for (const raw of text.split(/\r\n|\n|\r/)) {
    line++
    const row = raw.trim()
    if (!row || /^c(?:\s|$)/.test(row)) continue
    const fields = row.split(/\s+/)
    if (fields[0] === 'p') {
      if (header) fail('DIMACS', line, 'Chỉ được có một dòng khai báo p.')
      if (
        fields.length !== 4 ||
        !['edge', 'col'].includes(fields[1]) ||
        !integer(fields[2], 1, courseLimit)
      )
        fail('DIMACS', line, 'Cần p edge n m hoặc p col n m, với n từ 1 đến 10.000 môn.')
      header = line
      const n = Number(fields[2])
      if (!integer(fields[3], 0, (n * (n - 1)) / 2))
        fail('DIMACS', line, 'Số cạnh không hợp lệ với ' + n + ' đỉnh.')
      declared = Number(fields[3])
      if (entries.length && entries.length !== n)
        fail(
          'DIMACS',
          line,
          'Có ' + n + ' đỉnh nhưng CSV có ' + entries.length + ' môn. Cần một môn cho mỗi đỉnh.',
        )
      if (!entries.length) {
        for (let k = 1; k <= n; k++)
          vertices.push({
            courseId: 'M' + k,
            name: 'Môn ' + k,
            enrolled: 0,
            lecturer: '',
            allowedSlotIds: [...slots],
            requireLab: false,
            conflictIds: [],
            studentIds: [],
          })
      }
      continue
    }
    if (declared === undefined) fail('DIMACS', line, 'Đặt dòng p edge n m hoặc p col n m trước các cạnh.')
    const n = vertices.length
    if (fields.length !== 3 || fields[0] !== 'e' || !integer(fields[1], 1, n) || !integer(fields[2], 1, n))
      fail('DIMACS', line, 'Cần e u v với hai số đỉnh từ 1 đến ' + n + '.')
    const u = Number(fields[1]),
      v = Number(fields[2])
    if (u === v) fail('DIMACS', line, 'Một môn không thể xung đột với chính nó.')
    const a = Math.min(u, v),
      b = Math.max(u, v),
      key = (a - 1) * n + (b - 1)
    if (seen.has(key)) fail('DIMACS', line, 'Trùng cạnh giữa đỉnh ' + a + ' và ' + b + '.')
    if (seen.size >= declared) fail('DIMACS', line, 'Số cạnh vượt khai báo tại dòng ' + header + '.')
    seen.add(key)
    const first = vertices[a - 1],
      other = vertices[b - 1]
    if (!known.get(first.courseId)?.has(other.courseId) && !known.get(other.courseId)?.has(first.courseId))
      first.conflictIds.push(other.courseId)
  }
  if (declared === undefined) throw new Error('DIMACS thiếu dòng p edge n m hoặc p col n m.')
  if (seen.size !== declared)
    fail('DIMACS', header, 'Khai báo ' + declared + ' cạnh nhưng đọc được ' + seen.size + '.')
  return entries.length ? entries.map((e) => e.course) : vertices
}

export function parseFiles(
  files: { csv?: string; dimacs?: string },
  slots: { slotId: string }[],
): DraftCourse[] {
  if (files.csv === undefined && files.dimacs === undefined)
    throw new Error('Hãy chọn CSV, DIMACS hoặc cả hai tệp.')
  const allSlots = slots.map((s) => s.slotId).sort()
  const entries = files.csv === undefined ? [] : readCsv(files.csv, allSlots)
  return files.dimacs === undefined
    ? entries.map((e) => e.course)
    : applyGraph(files.dimacs, entries, allSlots)
}
