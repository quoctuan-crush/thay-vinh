import { Injectable } from '@nestjs/common'
import type { z } from 'zod'
import { Database, Session } from '../../database/mongo'
import { problem, busy, changed, invalid } from '../../common/http'
import type {
  Room,
  Course,
  Semester,
  Catalog,
  Config,
  Snapshot,
  editRoom,
  editSemester,
  semesterInput,
} from '../../domain'

const visible = { _id: 0, semesterId: 0 }
function checkSlots(slots: Semester['slots']) {
  const perDay = new Map<string, Set<string>>()
  const ids = new Set<string>()
  for (const s of slots) {
    const times = perDay.get(s.date) ?? new Set<string>()
    if (times.has(s.time) || ids.has(s.slotId))
      invalid('Trùng giờ thi hoặc mã ca.', { field: 'slots', slotId: s.slotId })
    ids.add(s.slotId)
    times.add(s.time)
    perDay.set(s.date, times)
  }
  if ([...perDay.values()].some((list) => list.size < 2 || list.size > 6))
    invalid('Mỗi ngày phải có từ 2 đến 6 ca thi.', { field: 'slots' })
  slots.sort((a, b) => (a.date + a.time).localeCompare(b.date + b.time))
  return ids
}
function checkAllowed(slots: Set<string>, ids: string[], item: string) {
  if (ids.some((id) => !slots.has(id))) invalid('Có mã ca không thuộc học kỳ.', { item, slotIds: ids })
}
@Injectable()
export class CatalogRepository {
  constructor(private storage: Database) {}
  all() {
    return this.storage.semesters
      .find({}, { projection: { _id: 0 } })
      .sort({ semesterId: 1 })
      .toArray()
  }
  async semester(semesterId: string, s?: Session) {
    const record = await this.storage.semesters.findOne(
      { semesterId },
      { session: s, projection: { _id: 0 } },
    )
    if (!record) problem(404, 'SEMESTER_NOT_FOUND', 'Không tìm thấy học kỳ.')
    return record
  }
  async create(input: z.infer<typeof semesterInput>) {
    const { rooms = [], ...semester } = input
    const ids = checkSlots(semester.slots)
    for (const room of rooms) checkAllowed(ids, room.availableSlotIds, room.roomId)
    return this.storage.transaction(async (session) => {
      const doc = { ...semester, catalogVersion: 1, activeBatchId: null }
      await this.storage.semesters.insertOne({ ...doc }, { session })
      if (rooms.length)
        await this.storage.rooms.insertMany(
          rooms.map((r) => ({ ...r, semesterId: input.semesterId })),
          { session },
        )
      return doc
    })
  }
  private async edit<T>(
    id: string,
    version: number | undefined,
    fn: (sem: Semester, s: Session) => Promise<T>,
  ) {
    return this.storage.transaction(async (session) => {
      const sem = await this.semester(id, session)
      if (sem.activeBatchId) busy()
      if (version !== undefined && version !== sem.catalogVersion) changed()
      const written = await this.storage.semesters.updateOne(
        { semesterId: id, activeBatchId: null, catalogVersion: sem.catalogVersion },
        { $inc: { catalogVersion: 1 } },
        { session },
      )
      if (!written.matchedCount) changed()
      return fn(sem, session)
    })
  }
  update(id: string, input: z.infer<typeof editSemester>) {
    const { catalogVersion, ...patch } = input
    if (!Object.keys(patch).length) problem(400, 'VALIDATION_ERROR', 'Cần ít nhất một thay đổi.')
    return this.edit(id, catalogVersion, async (_sem, session) => {
      if (patch.slots) {
        const ids = checkSlots(patch.slots)
        for (const r of await this.storage.rooms.find({ semesterId: id }, { session }).toArray())
          checkAllowed(ids, r.availableSlotIds, r.roomId)
        for (const c of await this.storage.courses.find({ semesterId: id }, { session }).toArray())
          checkAllowed(ids, c.allowedSlotIds, c.courseId)
      }
      await this.storage.semesters.updateOne({ semesterId: id }, { $set: patch }, { session })
      return this.semester(id, session)
    })
  }
  remove(semesterId: string) {
    return this.edit(semesterId, undefined, async (_sem, session) => {
      for (const repo of [this.storage.batches, this.storage.courses, this.storage.rooms]) {
        if (await repo.findOne({ semesterId }, { session }))
          problem(409, 'SEMESTER_IN_USE', 'Học kỳ còn dữ liệu liên quan.')
      }
      await this.storage.semesters.deleteOne({ semesterId }, { session })
    })
  }
  async getRooms(semesterId: string) {
    await this.semester(semesterId)
    return this.storage.rooms.find({ semesterId }, { projection: visible }).sort({ roomId: 1 }).toArray()
  }
  changeRoom(semesterId: string, id: string | undefined, input?: Room | z.infer<typeof editRoom>) {
    const version = input && 'catalogVersion' in input ? input.catalogVersion : undefined
    return this.edit(semesterId, version, async (sem, session) => {
      const row = id ? await this.storage.rooms.findOne({ semesterId, roomId: id }, { session }) : null
      if (id && !row) problem(404, 'ROOM_NOT_FOUND', 'Không có phòng này trong học kỳ.')
      if (!input) {
        await this.storage.rooms.deleteOne({ semesterId, roomId: id }, { session })
        return
      }
      const room: Room = {
        roomId: id || (input as Room).roomId,
        building: input.building ?? row!.building,
        capacity: input.capacity ?? row!.capacity,
        availableSlotIds: input.availableSlotIds ?? row!.availableSlotIds,
        lab: input.lab ?? row?.lab ?? false,
      }
      checkAllowed(new Set(sem.slots.map((s) => s.slotId)), room.availableSlotIds, room.roomId)
      if (id) await this.storage.rooms.updateOne({ semesterId, roomId: id }, { $set: room }, { session })
      else await this.storage.rooms.insertOne({ semesterId, ...room }, { session })
      return { ...room, catalogVersion: sem.catalogVersion + 1 }
    })
  }
  async read(semesterId: string, session: Session) {
    const sem = await this.semester(semesterId, session)
    const courses = await this.storage.courses
      .find({ semesterId }, { session, projection: visible })
      .sort({ courseId: 1 })
      .toArray()
    const enrollments = await this.storage.enrollments
      .find({ semesterId }, { session, projection: visible })
      .sort({ studentId: 1, courseId: 1 })
      .toArray()
    return { catalogVersion: sem.catalogVersion, courses, enrollments }
  }
  getCatalog(semesterId: string) {
    return this.storage.transaction((s) => this.read(semesterId, s))
  }
  import(semesterId: string, input: Catalog) {
    const { catalogVersion, courses, enrollments } = input
    const counts = new Map<string, number>(),
      seen = new Set<string>()
    courses.forEach(({ courseId }, i) => {
      if (counts.has(courseId)) invalid('Mã môn bị trùng.', { field: 'courses', courseId, row: i + 1 })
      counts.set(courseId, 0)
    })
    enrollments.forEach(({ studentId, courseId }, i) => {
      const key = studentId + '/' + courseId
      if (!counts.has(courseId))
        invalid('Đăng ký tham chiếu môn không có trong danh sách.', {
          field: 'courseId',
          courseId,
          row: i + 1,
        })
      if (seen.has(key))
        invalid('Sinh viên đăng ký trùng môn.', { field: 'enrollments', courseId, studentId, row: i + 1 })
      seen.add(key)
      counts.set(courseId, counts.get(courseId)! + 1)
    })
    return this.edit(semesterId, catalogVersion, async (sem, session) => {
      const ids = new Set(sem.slots.map((s) => s.slotId))
      const documents: Course[] = courses.map((c, i) => {
        const allowedSlotIds = c.allowedSlotIds ?? [...ids]
        checkAllowed(ids, allowedSlotIds, c.courseId)
        const row = { courseId: c.courseId, row: i + 1 }
        const conflicts = new Set<string>()
        for (const other of c.conflictIds ?? []) {
          const detail = { ...row, field: 'conflictIds', conflictId: other }
          if (other === c.courseId) invalid('Môn thi không thể xung đột với chính nó.', detail)
          if (!counts.has(other)) invalid('Không tìm thấy môn xung đột trong danh sách.', detail)
          if (conflicts.has(other)) invalid('Mã môn xung đột bị lặp.', detail)
          conflicts.add(other)
        }
        const registered = counts.get(c.courseId)!
        if (registered && c.enrolled !== undefined && c.enrolled !== registered)
          invalid('Sĩ số khai báo khác số sinh viên đăng ký.', {
            ...row,
            field: 'enrolled',
            registered,
            enrolled: c.enrolled,
          })
        const enrolled = registered || c.enrolled
        if (!enrolled)
          invalid('Cần nhập sĩ số hoặc danh sách sinh viên đăng ký cho môn thi.', {
            ...row,
            field: 'enrolled',
          })
        return { ...c, allowedSlotIds, enrolled }
      })
      await this.storage.enrollments.deleteMany({ semesterId }, { session })
      await this.storage.courses.deleteMany({ semesterId }, { session })
      await this.storage.courses.insertMany(
        documents.map((c) => ({ ...c, semesterId })),
        { session },
      )
      if (enrollments.length)
        await this.storage.enrollments.insertMany(
          enrollments.map((e) => ({ ...e, semesterId })),
          { session },
        )
      return {
        semesterId,
        catalogVersion: catalogVersion + 1,
        coursesCount: courses.length,
        enrollmentsCount: enrollments.length,
      }
    })
  }
  snapshot(config: Config): Promise<Snapshot> {
    const { semesterId, catalogVersion, roomIds, weights } = config
    return this.storage.transaction(async (session) => {
      const sem = await this.semester(semesterId, session)
      if (sem.catalogVersion !== catalogVersion) changed()
      const { courses, enrollments } = await this.read(semesterId, session)
      if (!courses.length) invalid('Chưa có dữ liệu môn thi cho kỳ này.')
      const rooms = await this.storage.rooms
        .find({ semesterId, roomId: { $in: roomIds } }, { session, projection: visible })
        .sort({ roomId: 1 })
        .toArray()
      if (rooms.length !== roomIds.length) invalid('Hãy chọn phòng thuộc học kỳ này.', { field: 'roomIds' })
      return {
        semesterId,
        catalogVersion,
        courses,
        enrollments,
        slots: sem.slots,
        rooms,
        weights,
        invigilatorsPerRoom: sem.invigilatorsPerRoom,
      }
    })
  }
}
