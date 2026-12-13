import { useState } from 'react'
import { useForm } from 'react-hook-form'
import { useMutation, useQueryClient } from '@tanstack/react-query'
import { Plus, FileUp, Save, Trash2, PencilLine, CalendarDays, ChevronRight } from 'lucide-react'
import {
  catalogApi,
  type Semester,
  type ExamRoom,
  type Course,
  type Slot,
  type Enrollment,
} from '../../shared/contracts'
import { ApiError, message } from '../../shared/http/client'
import { shortDate, localISO, offset } from '../../shared/exams'
import { parseEnrollments, template, type Upload } from './importRegistrations'
export type CatalogProps = {
  term: Semester
  rooms: ExamRoom[]
  courses: Course[]
  enrollments: Enrollment[]
  change: (s: string) => void
  setup: () => void
  notify: (s: string) => void
}
export const connectionError = (error: unknown) =>
  error ? (
    <div className="fault" role="alert">
      {message(error)}
    </div>
  ) : null

function SlotsEditor({
  term,
  save,
  pending,
  cancel,
}: {
  term?: Semester
  save: (body: unknown) => void
  pending: boolean
  cancel: () => void
}) {
  const { register, handleSubmit } = useForm({
    defaultValues: {
      semesterId: term?.semesterId ?? '',
      name: term?.name ?? '',
      invigilatorsPerRoom: term?.invigilatorsPerRoom ?? 2,
    },
  })
  const [slots, set] = useState<Slot[]>(
    term?.slots ??
      ['07:30', '13:30'].map((time, i) => ({
        slotId: 'C' + (i + 1),
        time,
        date: localISO(new Date()),
        invigilators: 4,
        maxRooms: 2,
      })),
  )
  const [fault, error] = useState('')
  const edit = (i: number, patch: Partial<Slot>) =>
    set(slots.map((s, n) => (n === i ? { ...s, ...patch } : s)))
  function append(next: boolean) {
    let k = slots.length + 1
    const last = slots.at(-1)!
    if (!last.date) return error('Chọn ngày thi trước khi thêm ca.')
    const date = next ? offset(last.date, 1) : last.date
    const additions = (next ? slots.filter((s) => s.date === last.date) : [last]).map((s) => {
      while (slots.some((o) => o.slotId === 'C' + k)) k++
      return { ...s, date, time: next ? s.time : '16:00', slotId: 'C' + k++ }
    })
    set([...slots, ...additions])
  }
  return (
    <form
      className="paper setup"
      onSubmit={handleSubmit(({ semesterId, name, invigilatorsPerRoom }) => {
        if (slots.some((s) => !s.date || !s.time)) return error('Điền đủ ngày và giờ trước khi lưu.')
        if (!name.trim()) return error('Nhập tên học kỳ.')
        const times = new Set(slots.map((s) => s.date + s.time))
        if (new Set(slots.map((s) => s.slotId)).size !== slots.length || times.size !== slots.length)
          return error('Mã ca và thời điểm bắt đầu phải khác nhau.')
        if (
          slots.some((s) => {
            const n = slots.filter((v) => v.date === s.date).length
            return n < 2 || n > 6
          })
        )
          return error('Mỗi ngày cần từ 2 đến 6 ca.')
        const details = { name: name.trim(), invigilatorsPerRoom, slots }
        save(term ? { ...details, catalogVersion: term.catalogVersion } : { ...details, semesterId })
      })}
    >
      <h2>{term ? 'Chỉnh học kỳ' : 'Tạo học kỳ'}</h2>
      <div className="live-fields">
        <label>
          Mã học kỳ
          <input
            {...register('semesterId')}
            pattern="[a-zA-Z0-9][a-zA-Z0-9_.\-]{0,63}"
            required
            readOnly={!!term}
          />
        </label>
        <label>
          Tên học kỳ
          <input {...register('name')} required maxLength={100} />
        </label>
        <label>
          Giám thị mỗi phòng
          <input
            {...register('invigilatorsPerRoom', { valueAsNumber: true })}
            type="number"
            min="1"
            required
          />
        </label>
      </div>
      <p className="hint">Mỗi ngày có 2–6 ca. Số giám thị và giới hạn phòng áp dụng riêng cho từng ca.</p>
      {slots.map((s, i) => (
        <div className="slots-editor" key={i}>
          <label>
            Mã ca
            <input value={s.slotId} required onChange={(e) => edit(i, { slotId: e.target.value })} />
          </label>
          <label>
            Ngày thi
            <input
              type="date"
              required
              value={s.date}
              onChange={(e) => edit(i, { date: e.target.value })}
            />
          </label>
          <label>
            Giờ thi
            <input
              type="time"
              required
              value={s.time}
              onChange={(e) => edit(i, { time: e.target.value })}
            />
          </label>
          <label>
            Giám thị
            <input
              type="number"
              min={0}
              value={s.invigilators}
              onChange={(e) => edit(i, { invigilators: +e.target.value })}
            />
          </label>
          <label>
            Tối đa phòng
            <input
              type="number"
              min={1}
              value={s.maxRooms}
              onChange={(e) => edit(i, { maxRooms: +e.target.value })}
            />
          </label>
          <button
            type="button"
            className="soft-btn"
            disabled={slots.length <= 2}
            aria-label={'Bỏ ca ' + s.slotId}
            onClick={() => set(slots.filter((_, n) => i !== n))}
          >
            <Trash2 />
          </button>
        </div>
      ))}
      {fault && (
        <p role="alert" className="fault">
          {fault}
        </p>
      )}
      <div className="actions">
        <button type="button" className="soft-btn" onClick={() => append(false)}>
          + Ca
        </button>
        <button type="button" className="soft-btn" onClick={() => append(true)}>
          + Ngày tiếp
        </button>
        <button type="button" className="soft-btn" onClick={cancel}>
          Đóng
        </button>
        <button className="dark-btn" disabled={pending}>
          <Save />
          Lưu học kỳ
        </button>
      </div>
    </form>
  )
}

export function NewSemester({ change, close }: { change: (s: string) => void; close: () => void }) {
  const qc = useQueryClient()
  const op = useMutation({
    mutationFn: catalogApi.create,
    onSuccess: async (data) => {
      await qc.invalidateQueries({ queryKey: ['semesters'] })
      change(data.semesterId)
    },
  })
  return (
    <>
      <SlotsEditor pending={op.isPending} cancel={close} save={(body) => op.mutate(body)} />
      {connectionError(op.error)}
    </>
  )
}
function RoomForm({
  term,
  value,
  save,
  pending,
  cancel,
}: {
  term: Semester
  value?: ExamRoom
  save: (r: ExamRoom) => void
  pending: boolean
  cancel: () => void
}) {
  const { register, handleSubmit } = useForm<ExamRoom>({
    defaultValues: value ?? { building: 'A', capacity: 50, roomId: '', lab: false },
  })
  const [ids, set] = useState(value?.availableSlotIds ?? term.slots.map((s) => s.slotId))
  return (
    <form className="source setup" onSubmit={handleSubmit((v) => save({ ...v, availableSlotIds: ids }))}>
      <div className="live-fields">
        <label>
          Mã phòng
          <input {...register('roomId')} required readOnly={!!value} maxLength={64} />
        </label>
        <label>
          Tòa nhà
          <input {...register('building')} required />
        </label>
        <label>
          Sức chứa
          <input type="number" min={1} required {...register('capacity', { valueAsNumber: true })} />
        </label>
      </div>
      <label className="check">
        <input type="checkbox" {...register('lab')} />
        Phòng máy
      </label>
      <div className="actions">
        <strong>Ca mở</strong>
        {term.slots.map((s) => (
          <label className="check" key={s.slotId}>
            <input
              type="checkbox"
              checked={ids.includes(s.slotId)}
              onChange={(e) =>
                set(e.target.checked ? [...ids, s.slotId] : ids.filter((id) => id !== s.slotId))
              }
            />
            {s.slotId}
          </label>
        ))}
      </div>
      <div className="actions">
        <button className="soft-btn" type="button" onClick={cancel}>
          Hủy
        </button>
        <button className="dark-btn" disabled={pending || !ids.length}>
          Lưu phòng
        </button>
      </div>
    </form>
  )
}
function Importer({
  term,
  courses,
  enrollments,
  save,
  pending,
}: {
  term: Semester
  courses: Course[]
  enrollments: Enrollment[]
  save: (u: Upload) => void
  pending: boolean
}) {
  const [stage, set] = useState<Upload>(),
    [fault, error] = useState(''),
    [busy, read] = useState(false)
  async function choose(file: File) {
    set(undefined)
    error('')
    read(true)
    try {
      if (file.size > 15 * 1024 * 1024) throw Error('Tệp vượt giới hạn 15 MiB.')
      const raw = new TextDecoder('utf-8', { fatal: true }).decode(await file.arrayBuffer())
      set(parseEnrollments(raw, term.slots))
    } catch (e) {
      error(e instanceof TypeError ? 'Không đọc được tệp. Hãy dùng CSV mã hóa UTF-8.' : message(e))
    } finally {
      read(false)
    }
  }
  const preview = stage?.courses ?? courses
  return (
    <section className="paper setup" id="catalog-import">
      <div className="card-title">
        <h2>Môn thi và đăng ký</h2>
        <a
          download="dang-ky-thi.csv"
          href={'data:text/csv;charset=utf-8,' + encodeURIComponent('\uFEFF' + template)}
        >
          Tải CSV mẫu
        </a>
      </div>
      <p className="hint">
        Mỗi dòng là một sinh viên đăng ký một môn. Để trống cột ca nếu môn có thể thi mọi ca. Dùng dấu | khi
        cho phép nhiều ca. Ghi 1 nếu môn yêu cầu phòng máy.
      </p>
      <div className="actions">
        <label className="soft-btn">
          <FileUp />
          {busy ? 'Đang đọc…' : 'Chọn CSV đăng ký'}
          <input
            className="file-field"
            type="file"
            accept=".csv,text/csv"
            disabled={busy || pending}
            onChange={(e) => {
              const f = e.target.files?.[0]
              if (f) choose(f)
              e.target.value = ''
            }}
          />
        </label>
        {stage && (
          <>
            <button className="dark-btn" disabled={pending} onClick={() => save(stage)}>
              Lưu danh mục
            </button>
            <button className="textlink" onClick={() => set(undefined)}>
              Bỏ tệp
            </button>
          </>
        )}
      </div>
      {fault && (
        <p role="alert" className="fault">
          {fault}
        </p>
      )}
      {stage && (
        <p className="notice">
          Xem trước. Khi lưu, toàn bộ môn và đăng ký của {term.semesterId} sẽ được thay bằng dữ liệu trong
          tệp.
        </p>
      )}
      <strong>
        {preview.length} môn · {(stage?.enrollments ?? enrollments).length} lượt đăng ký
      </strong>
      <div className="catalog-list">
        {preview.map((c) => (
          <div className="catalog-row" key={c.courseId}>
            <span>
              <b>{c.name}</b>
              <small>
                {c.courseId}
                {c.requireLab ? ' · Phòng máy' : ''}
              </small>
            </span>
            <span>
              {c.allowedSlotIds.length === term.slots.length ? 'Tất cả ca' : c.allowedSlotIds.join(', ')}
            </span>
            <b>{stage ? stage.totals.get(c.courseId) : c.enrolled} SV</b>
          </div>
        ))}
      </div>
    </section>
  )
}

export function Catalog({ term, rooms, courses, enrollments, setup, notify, change }: CatalogProps) {
  const [editing, edit] = useState(false)
  const [room, setRoom] = useState<ExamRoom | null>()
  const qc = useQueryClient()
  const op = useMutation({
    mutationFn: (work: () => Promise<unknown>) => work(),
    onSuccess: async () => {
      await Promise.all(
        ['semesters', 'catalog', 'rooms'].map((k) => qc.invalidateQueries({ queryKey: [k] })),
      )
      edit(false)
      setRoom(undefined)
      notify('Đã cập nhật danh mục')
    },
  })
  const sid = term.semesterId
  return (
    <div className="live-stack">
      {editing ? (
        <SlotsEditor
          term={term}
          pending={op.isPending}
          save={(body) => op.mutate(() => catalogApi.edit(sid, body))}
          cancel={() => edit(false)}
        />
      ) : (
        <section className="paper setup">
          <div className="card-title">
            <h2>{term.name}</h2>
            <button className="soft-btn" onClick={() => edit(true)}>
              <PencilLine />
              Sửa học kỳ
            </button>
          </div>
          <p>
            {term.slots.length} ca thi · {term.invigilatorsPerRoom} giám thị mỗi phòng · Phiên bản{' '}
            {term.catalogVersion}
          </p>
          <div className="actions slot-pills">
            {term.slots.map((s) => (
              <span className="notice" key={s.slotId}>
                <CalendarDays />
                {s.slotId} · {shortDate(s.date)} · {s.time} · {s.invigilators} giám thị / tối đa{' '}
                {s.maxRooms} phòng
              </span>
            ))}
          </div>
          {!courses.length && !rooms.length && (
            <button
              disabled={op.isPending}
              className="textlink"
              onClick={() => {
                if (confirm('Xóa học kỳ trống ' + sid + '?'))
                  op.mutate(async () => {
                    await catalogApi.remove(sid)
                    change('')
                  })
              }}
            >
              Xóa học kỳ trống
            </button>
          )}
        </section>
      )}
      {connectionError(op.error)}
      {op.error instanceof ApiError && op.error.status === 409 && (
        <button
          className="soft-btn"
          onClick={async () => {
            if (!confirm('Tải lại danh mục sẽ bỏ phần đang sửa. Tiếp tục?')) return
            op.reset()
            await qc.invalidateQueries({ queryKey: ['semesters'] })
          }}
        >
          Tải lại danh mục
        </button>
      )}
      <div className="live-grid">
        <section className="paper setup">
          <div className="card-title">
            <h2>{rooms.length} phòng thi</h2>
            <button className="soft-btn" onClick={() => setRoom(null)}>
              <Plus />
              Thêm phòng
            </button>
          </div>
          {room !== undefined && (
            <RoomForm
              key={room?.roomId ?? 'new'}
              term={term}
              value={room ?? undefined}
              save={(r) => op.mutate(() => catalogApi.saveRoom(sid, r, !!room, term.catalogVersion))}
              pending={op.isPending}
              cancel={() => setRoom(undefined)}
            />
          )}
          <div className="catalog-list">
            {rooms.map((r) => (
              <div className="catalog-row" key={r.roomId}>
                <span>
                  <b>
                    {r.roomId} · {r.capacity} ghế
                  </b>
                  <small>
                    Tòa {r.building} · {r.lab ? 'Phòng máy' : 'Phòng thường'} · {r.availableSlotIds.length}{' '}
                    ca
                  </small>
                </span>
                <button aria-label={'Sửa ' + r.roomId} className="soft-btn" onClick={() => setRoom(r)}>
                  <PencilLine />
                </button>
                <button
                  className="soft-btn"
                  disabled={op.isPending}
                  aria-label={'Xóa ' + r.roomId}
                  onClick={() => {
                    if (confirm('Xóa phòng ' + r.roomId + ' khỏi ' + sid + '?'))
                      op.mutate(() => catalogApi.removeRoom(sid, r.roomId))
                  }}
                >
                  <Trash2 />
                </button>
              </div>
            ))}
          </div>
        </section>
        <Importer
          key={term.catalogVersion}
          {...{ term, courses, enrollments }}
          pending={op.isPending}
          save={({ courses, enrollments }) =>
            op.mutate(() =>
              catalogApi.save(sid, { catalogVersion: term.catalogVersion, courses, enrollments }),
            )
          }
        />
      </div>
      <button
        className="dark-btn"
        disabled={op.isPending || !courses.length || !rooms.length}
        onClick={setup}
      >
        Thiết lập xếp lịch <ChevronRight />
      </button>
    </div>
  )
}
