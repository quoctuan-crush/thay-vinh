import type { Course, ExamRoom, Semester } from '../../shared/contracts'
function minutes(time: string) {
  const [h, m] = time.split(':').map(Number)
  return h * 60 + m
}

// These are necessary conditions for one exam. The solver handles simultaneous demand.
export function resourceIssue(courses: Course[], rooms: ExamRoom[], term: Semester) {
  if (!courses.length) return 'Cần có ít nhất một môn thi.'
  if (!rooms.length) return 'Thêm ít nhất một phòng thi để tiếp tục.'
  const available = new Map(
    term.slots.map((s) => {
      const start = minutes(s.time)
      const end = term.slots.reduce(
        (end, x) => (x.date === s.date && x.time > s.time ? Math.min(end, minutes(x.time)) : end),
        1440,
      )
      const limit = Math.min(s.maxRooms, Math.floor(s.invigilators / term.invigilatorsPerRoom))
      const free = rooms
        .filter((r) => r.availableSlotIds.includes(s.slotId))
        .sort((a, b) => b.capacity - a.capacity)
      const capacity = (list: ExamRoom[]) => list.slice(0, limit).reduce((n, r) => n + r.capacity, 0)
      return [
        s.slotId,
        { minutes: end - start, all: capacity(free), lab: capacity(free.filter((r) => r.lab)) },
      ]
    }),
  )
  for (const c of courses) {
    const options = c.allowedSlotIds
      .map((id) => available.get(id))
      .filter((s) => s && s.minutes >= (c.durationMinutes ?? 0))
    if (!options.length)
      return c.courseId + ' không có ca đủ thời lượng. Hãy sửa giờ thi hoặc thời lượng môn.'
    if (!options.some((s) => s && (c.requireLab ? s.lab : s.all) >= (c.enrolled ?? 1)))
      return (
        c.courseId +
        ' cần ' +
        c.enrolled +
        ' chỗ' +
        (c.requireLab ? ' trong phòng máy' : '') +
        '. Kiểm tra phòng trống, số giám thị và giới hạn phòng của ca.'
      )
  }
  return ''
}
