import type { Slot, Course, Enrollment } from '../../shared/contracts'
export type Upload = { courses: Course[]; enrollments: Enrollment[]; totals: Map<string, number> }
export const template =
  'ma_sv,ma_mon,ten_mon,ca_cho_phep,phong_may\r\nSV01,MATH,Toán,,0\r\nSV02,MATH,Toán,,0\r\nSV03,MATH,Toán,,0\r\nSV02,WEB,Lập trình Web,,0\r\nSV04,WEB,Lập trình Web,,0\r\nSV05,WEB,Lập trình Web,,0'
function split(line: string, separator: string) {
  let quote = false,
    field = ''
  const fields: string[] = []
  for (let i = 0; i < line.length; i++) {
    const c = line[i]
    if (c === '"') {
      if (quote && line[i + 1] === '"') {
        field += '"'
        i++
      } else quote = !quote
    } else if (!quote && c === separator) {
      fields.push(field.trim())
      field = ''
    } else field += c
  }
  if (quote) throw Error('Tên môn có dấu ngoặc kép chưa đóng.')
  return [...fields, field.trim()]
}
export function parseEnrollments(raw: string, slots: Slot[]): Upload {
  const lines = raw.trim().split(/\r?\n/)
  const sep = lines[0].includes(';') ? ';' : ','
  const header = split(lines[0], sep).join(',')
  if (
    ![
      'ma_sv,ma_mon,ten_mon',
      'ma_sv,ma_mon,ten_mon,ca_cho_phep,phong_may',
      'studentId,courseId,name',
      'studentId,courseId,name,allowedSlotIds,requireLab',
    ].includes(header)
  )
    throw Error('Sai tiêu đề. Dùng tệp CSV mẫu, mỗi sinh viên – môn chỉ xuất hiện một lần.')
  const n = header.split(',').length
  if (lines.length < 2) throw Error('Tệp chưa có đăng ký.')
  const seen = new Map<string, number>(),
    courses = new Map<string, Course>(),
    totals = new Map<string, number>()
  const enrollments: Enrollment[] = []
  const ids = new Set(slots.map((s) => s.slotId))
  const id = /^[a-z0-9][a-z0-9_.-]{0,63}$/i
  for (let i = 1; i < lines.length; i++) {
    try {
      const fields = split(lines[i], sep)
      const [studentId, courseId, name, allowed = '', lab = ''] = fields
      if (fields.length !== n || !id.test(studentId) || !id.test(courseId) || !name)
        throw Error('Kiểm tra mã sinh viên, mã môn, tên môn và số cột.')
      const key = studentId + '|' + courseId
      if (seen.has(key))
        throw Error('Trùng đăng ký của dòng ' + seen.get(key) + '. Hãy kiểm tra và xóa dòng trùng.')
      if (!/^(0|1|true|false)?$/i.test(lab)) throw Error('Cột phòng máy chỉ nhận 0 hoặc 1.')
      const allowedSlotIds = allowed
        ? allowed
            .split('|')
            .map((k) => k.trim())
            .sort()
        : [...ids].sort()
      if (new Set(allowedSlotIds).size !== allowedSlotIds.length || allowedSlotIds.some((k) => !ids.has(k)))
        throw Error('Mã ca trùng hoặc không có trong học kỳ.')
      const item = { courseId, name, allowedSlotIds, requireLab: /^(1|true)$/i.test(lab) }
      if (courses.has(courseId) && JSON.stringify(courses.get(courseId)) !== JSON.stringify(item))
        throw Error('Thông tin môn ' + courseId + ' không thống nhất.')
      seen.set(key, i + 1)
      courses.set(courseId, item)
      totals.set(courseId, (totals.get(courseId) ?? 0) + 1)
      enrollments.push({ studentId, courseId })
    } catch (e) {
      throw Error('Dòng ' + (i + 1) + ' · ' + (e as Error).message)
    }
  }
  return { courses: [...courses.values()], enrollments, totals }
}
