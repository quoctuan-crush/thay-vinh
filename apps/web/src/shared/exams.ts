// The demo models a cohort as a group of students who take all its courses.
export const forms = ['Tự luận', 'Trắc nghiệm', 'Thực hành', 'Vấn đáp'] as const
export const hues = ['#87b799', '#b3aed4', '#b9cbd0', '#e5d3a1']
export const times = ['07:30', '10:00', '13:30', '16:00']
export const weekdays = ['CN', 'T2', 'T3', 'T4', 'T5', 'T6', 'T7']
export const daysLong = ['Chủ nhật', 'Thứ hai', 'Thứ ba', 'Thứ tư', 'Thứ năm', 'Thứ sáu', 'Thứ bảy']
export type Room = { id: string; block: string; seats: number; lab: boolean; art: number }
export type Exam = {
  id: string
  name: string
  group: string
  count: number
  form: number
  lecturer?: string
  minutes: number
  date: string
  slot: number
  room: string
  clock?: string
  allocations?: Array<{ roomId: string; building: string; allocated: number; capacity: number }>
}
export type Batch = {
  id: number
  name: string
  exams: Exam[]
  start: string
  dayCount: number
  slots: number
  made: string
  liveRooms?: Room[]
  liveSlots?: { slotId: string; date: string; time: string }[]
  dates?: string[]
  runId?: string
}
export const displayTime = (e: Exam) => e.clock ?? times[e.slot]
export const morning = (e: Exam) => (e.clock ? e.clock < '12:00' : e.slot < 2)
export const examDate = (batch: Batch, i: number) => batch.dates?.[i] ?? offset(batch.start, i)
export const allocations = (e: Exam) => e.allocations ?? [{ roomId: e.room, allocated: e.count }]
export const categoryNames = (batch: Batch) =>
  batch.runId ? ['1 phòng', '2 phòng', '3 phòng', '4+ phòng'] : forms

const blocks = ['A', 'B', 'C', 'D', 'E', 'F']
export const rooms: Room[] = blocks.flatMap((block, b) =>
  [101, 202, 303].map((number, j) => ({
    id: block + number,
    block,
    seats: [
      [90, 80, 120],
      [100, 90, 100],
      [80, 120, 100],
      [90, 100, 120],
      [90, 90, 80],
      [100, 90, 100],
    ][b][j],
    lab: b >= 4,
    art: b,
  })),
)
export const formatNum = (n: number) => n.toLocaleString('vi-VN')
export const day = (s: string) => new Date(s + 'T12:00:00')
export const localISO = (d: Date) =>
  [d.getFullYear(), String(d.getMonth() + 1).padStart(2, '0'), String(d.getDate()).padStart(2, '0')].join(
    '-',
  )
export function offset(start: string, by: number) {
  const d = day(start)
  d.setDate(d.getDate() + by)
  return localISO(d)
}
export const shortDate = (s: string) => s.slice(8, 10) + '/' + s.slice(5, 7)
export const fullDate = (s: string) => shortDate(s) + '/' + s.slice(0, 4)
export const dateName = (s: string) => daysLong[day(s).getDay()] + ', ' + fullDate(s)
export const normalize = (str: string) =>
  str
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/đ/g, 'd')
    .trim()
export const occupied = (exams: Exam[], id: string) =>
  exams.filter((e) => allocations(e).some((r) => r.roomId === id))
export const attendees = (exams: Exam[]) => exams.reduce((sum, e) => sum + e.count, 0)
export const compareExam = (a: Exam, b: Exam) =>
  a.date.localeCompare(b.date) || a.slot - b.slot || a.room.localeCompare(b.room)
export function validate(exams: Exam[]) {
  const used = new Set<string>(),
    groups = new Set<string>(),
    codes = new Set<string>()
  for (const e of exams) {
    const key = e.date + '-' + e.slot + '-'
    const room = rooms.find((r) => r.id === e.room)
    if (!room || !Number.isInteger(e.count) || e.count < 1 || e.count > room.seats)
      return 'Không đủ chỗ cho ' + e.id + '.'
    if (e.form === 2 && !room.lab) return 'Môn ' + e.id + ' cần phòng máy.'
    if (used.has(key + room.id)) return 'Phòng ' + room.id + ' đã có môn thi trong ca này.'
    if (groups.has(key + e.group)) return 'Lớp ' + e.group + ' đã có môn thi trong ca này.'
    if (codes.has(e.id)) return 'Mã môn ' + e.id + ' bị trùng.'
    used.add(key + room.id)
    groups.add(key + e.group)
    codes.add(e.id)
  }
  return ''
}

export function arrange(source: Exam[], start: string, dayCount: number, slots: number) {
  const out: Exam[] = []
  const ordered = source
    .slice()
    .sort(
      (a, b) =>
        Number(b.form === 2) - Number(a.form === 2) || b.count - a.count || a.id.localeCompare(b.id),
    )
  for (const course of ordered) {
    const dates = Array.from({ length: dayCount }, (_, i) => offset(start, i)).sort((a, b) => {
      const load = (s: string) =>
        out.reduce((sum, e) => sum + (e.date === s ? (e.group === course.group ? 100 : 1) : 0), 0)
      return load(a) - load(b)
    })
    let assigned: Exam | undefined
    for (const date of dates) {
      const shifts = Array.from({ length: slots }, (_, i) => i).sort((a, b) => {
        const cnt = (n: number) => out.filter((e) => e.date === date && e.slot === n).length
        return cnt(a) - cnt(b)
      })
      for (const slot of shifts) {
        const busy = out.filter((e) => e.date === date && e.slot === slot)
        if (busy.some((e) => e.group === course.group)) continue
        const room = rooms
          .filter(
            (r) =>
              r.seats >= course.count && (course.form !== 2 || r.lab) && !busy.some((e) => e.room === r.id),
          )
          .sort(
            (a, b) =>
              Number(a.lab) - Number(b.lab) ||
              occupied(out, a.id).length - occupied(out, b.id).length ||
              a.seats - b.seats,
          )[0]
        if (room) {
          assigned = { ...course, date, slot, room: room.id }
          break
        }
      }
      if (assigned) break
    }
    if (!assigned) throw Error('Chưa bố trí được ' + course.name + '. Hãy tăng số ngày hoặc số ca thi.')
    out.push(assigned)
  }
  const problem = validate(out)
  if (problem) throw Error(problem)
  return out.sort(compareExam)
}
const titles = [
  'Cơ sở dữ liệu',
  'Toán cao cấp',
  'Tiếng Anh 2',
  'Lập trình Web',
  'Kinh tế vi mô',
  'Cấu trúc dữ liệu',
  'Mạng máy tính',
  'Xác suất thống kê',
  'Kế toán đại cương',
  'Kiến trúc máy tính',
  'Quản trị học',
  'Trí tuệ nhân tạo',
  'Đại số tuyến tính',
  'Pháp luật đại cương',
  'Hệ điều hành',
  'Thiết kế giao diện',
  'Kinh tế vĩ mô',
  'Anh văn chuyên ngành',
  'Lập trình Java',
  'Giải tích 1',
  'Công nghệ phần mềm',
  'Đồ họa máy tính',
  'Kỹ năng giao tiếp',
  'Hệ quản trị cơ sở dữ liệu',
  'Tài chính doanh nghiệp',
  'Tư tưởng Hồ Chí Minh',
  'An toàn thông tin',
  'Toán rời rạc',
  'Quản trị mạng',
  'Khai phá dữ liệu',
  'Cơ sở văn hóa Việt Nam',
  'Lập trình di động',
  'Marketing căn bản',
  'Học máy',
  'Đọc hiểu tiếng Anh',
  'Vật lý đại cương',
  'Phân tích hệ thống',
  'Lập trình Python',
  'Thống kê ứng dụng',
  'Quản trị dự án',
  'Kiểm thử phần mềm',
  'Logic học',
]
const ids =
  'IT204 MA101 EN102 IT310 EC101 IT210 IT306 MA203 AC101 IT206 BA102 IT401 MA105 LA101 IT202 IT312 EC102 EN301 IT308 MA201 IT301 IT407 SS103 IT307 FI202 PT201 IT402 MA206 IT412 IT416 VH100 IT420 MK101 IT409 EN204 PH101 IT302 IT108 MA301 BA302 IT403 SS201'.split(
    ' ',
  )
const cohorts = [
  'CNTT01',
  'QTKD02',
  'NN03',
  'KTPM01',
  'KT02',
  'CNTT03',
  'ATTT01',
  'TC02',
  'TM01',
  'HTTT02',
  'CNTT02',
  'NN01',
]
const sizes = [68, 74, 54, 46, 80, 56, 64, 60, 63, 77, 72, 45]
export function demo(): Batch {
  const start = '2026-12-21'
  const exams: Exam[] = []
  const theory = rooms.filter((r) => !r.lab),
    labs = rooms.filter((r) => r.lab)
  let normal = 0,
    lab = 0
  ;[4, 7, 8, 4, 6, 9, 4].forEach((count, n) => {
    for (let j = 0; j < count; j++) {
      const i = exams.length
      const form = [3, 9, 15, 18, 21, 23, 28, 31].includes(i)
        ? 2
        : [2, 17, 22, 34].includes(i)
          ? 3
          : [1, 4, 6, 8, 10, 13, 16, 25, 26, 30, 32, 40].includes(i)
            ? 1
            : 0
      const r = form === 2 ? labs[lab++ % labs.length] : theory[normal++ % theory.length]
      exams.push({
        id: ids[i],
        name: titles[i],
        group: cohorts[i % 12],
        count: sizes[i % 12],
        date: offset(start, n),
        slot: j % 4,
        form,
        minutes: [90, 60, 90, 45][form],
        room: r.id,
      })
    }
  })
  return {
    id: 1,
    name: 'Cuối kỳ I · 2026–2027',
    exams: exams.sort(compareExam),
    start,
    dayCount: 7,
    slots: 4,
    made: '2026-12-12',
  }
}

export function csv(rows: Exam[], name = 'lich-thi') {
  const wrap = (x: string | number) => '"' + String(x).replace(/"/g, '""') + '"'
  const cells = [
    [
      'Mã môn',
      'Môn thi',
      'Lớp',
      'Ngày',
      'Ca',
      'Giờ bắt đầu',
      'Thời lượng (phút)',
      'Phòng',
      'Sĩ số',
      'Hình thức',
    ],
    ...rows.map((e) => [
      e.id,
      e.name,
      e.group,
      e.date,
      e.slot + 1,
      times[e.slot],
      e.minutes,
      e.room,
      e.count,
      forms[e.form],
    ]),
  ]
  const blob = new Blob(['\uFEFF' + cells.map((row) => row.map(wrap).join(',')).join('\r\n')], {
    type: 'text/csv;charset=utf-8;',
  })
  const a = document.createElement('a')
  a.href = URL.createObjectURL(blob)
  a.download = name + '.csv'
  document.body.appendChild(a)
  a.click()
  a.remove()
  setTimeout(() => URL.revokeObjectURL(a.href), 5000)
}
