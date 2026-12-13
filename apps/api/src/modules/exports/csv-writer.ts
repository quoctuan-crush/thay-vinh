import type { Run, Snapshot } from '../../domain'
import { problem } from '../../common/http'
import { assess } from '../runs/verify'

export function cell(value: string | number) {
  let s = String(value)
  if (/^[\s\uFEFF]*[=+@-]|^[\r\t\n]/u.test(s)) s = "'" + s
  return /[",\r\n]/.test(s) ? '"' + s.replaceAll('"', '""') + '"' : s
}
export function toCsv(s: Snapshot, r: Run, group: 'course' | 'room') {
  if (!r.schedule || r.status !== 'SUCCEEDED') problem(409, 'EXPORT_NOT_READY', 'Lượt chưa có lịch hợp lệ.')
  assess(s, r.schedule)
  const courses = new Map(s.courses.map((c) => [c.courseId, c]))
  const indices = new Map(s.slots.map((t, i) => [t.slotId, i]))
  const rows: (string | number)[][] = [
    group === 'room'
      ? ['date', 'slotId', 'roomId', 'building', 'courseId', 'allocated', 'capacity']
      : [
          'courseId',
          'courseName',
          'date',
          'slotId',
          'enrolled',
          'rooms',
          'capacity',
          'lecturer',
          'durationMinutes',
        ],
  ]
  for (const c of [...r.schedule].sort(
    (a, b) => indices.get(a.slotId)! - indices.get(b.slotId)! || a.courseId.localeCompare(b.courseId),
  )) {
    if (group === 'room') {
      for (const room of c.rooms)
        rows.push([c.date, c.slotId, room.roomId, room.building, c.courseId, room.allocated, room.capacity])
    } else {
      const course = courses.get(c.courseId)!
      rows.push([
        c.courseId,
        course.name,
        c.date,
        c.slotId,
        c.enrolled,
        c.rooms.map((x) => x.roomId + ' (' + x.allocated + ')').join(' | '),
        c.rooms.reduce((sum, x) => sum + x.capacity, 0),
        course.lecturer ?? '',
        course.durationMinutes ?? '',
      ])
    }
  }
  return '\uFEFF' + rows.map((row) => row.map(cell).join(',')).join('\r\n') + '\r\n'
}
