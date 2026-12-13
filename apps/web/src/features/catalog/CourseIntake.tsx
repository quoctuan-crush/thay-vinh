import { restore, toCatalog } from './importRegistrations'
import { useEffect, useMemo, useState } from 'react'
import {
  ArrowRight,
  ArrowLeft,
  FileUp,
  PencilLine,
  Plus,
  Trash2,
  BookOpen,
  FileSpreadsheet,
  Network,
  X,
  Check,
} from 'lucide-react'
import { useMutation, useQueryClient } from '@tanstack/react-query'
import { catalogApi, type Course, type Enrollment, type Semester } from '../../shared/contracts'
import { normalize, shortDate, formatNum } from '../../shared/exams'
import { ApiError, message } from '../../shared/http/client'
import { parseFiles, samples, type DraftCourse } from './dataFiles'
import './intake.css'

type Source = 'files' | 'manual' | 'saved'
type Props = {
  term: Semester
  courses: Course[]
  enrollments: Enrollment[]
  next: () => void
  protect: (state: 'ready' | 'unsaved' | 'saving') => void
}
const code = /^[a-z0-9][a-z0-9_.-]{0,63}$/i
const tokens = (s: string) => s.split(/[\s,;|]+/).filter(Boolean)
function CourseForm({
  term,
  rows,
  editing,
  apply,
  close,
}: {
  term: Semester
  rows: DraftCourse[]
  editing?: DraftCourse
  apply: (course: DraftCourse) => void
  close: () => void
}) {
  const [error, fail] = useState('')
  const [allowed, allow] = useState(editing?.allowedSlotIds ?? term.slots.map((s) => s.slotId))
  const conflicts = new Set(editing?.conflictIds ?? [])
  if (editing)
    for (const row of rows) if (row.conflictIds.includes(editing.courseId)) conflicts.add(row.courseId)
  return (
    <form
      className="paper setup course-form"
      onSubmit={(e) => {
        e.preventDefault()
        const form = new FormData(e.currentTarget)
        const value = (k: string) => String(form.get(k) ?? '').trim()
        const courseId = value('courseId'),
          name = value('name'),
          lecturer = value('lecturer').normalize('NFC').replace(/\s+/g, ' ')
        if (!code.test(courseId))
          return fail(
            'Mã môn bắt đầu bằng chữ không dấu hoặc số. Chỉ dùng thêm dấu chấm, gạch ngang và gạch dưới.',
          )
        if (!name) return fail('Vui lòng nhập tên môn thi.')
        const others = new Set(rows.filter((c) => c !== editing).map((c) => c.courseId))
        if (others.has(courseId)) return fail('Mã môn ' + courseId + ' đã có trong danh sách.')
        if (!editing && rows.length >= 10000) return fail('Mỗi học kỳ có tối đa 10.000 môn.')
        if (!allowed.length) return fail('Chọn ít nhất một ca thi.')
        const enrolled = Number(value('enrolled')),
          studentIds = tokens(value('studentIds'))
        if (studentIds.some((s) => !code.test(s)))
          return fail('Mã sinh viên không hợp lệ. Mỗi mã tối đa 64 ký tự và không có khoảng trắng.')
        if (new Set(studentIds).size !== studentIds.length)
          return fail('Có mã sinh viên bị lặp trong môn này.')
        if (studentIds.length && studentIds.length !== enrolled)
          return fail(
            'Có ' +
              studentIds.length +
              ' mã sinh viên. Cần đủ ' +
              enrolled +
              ' mã hoặc để trống danh sách.',
          )
        const conflictIds = [...new Set(tokens(value('conflicts')))]
        const missing = conflictIds.find((id) => !others.has(id))
        if (missing) return fail('Mã ' + missing + ' phải là một môn khác đã có trong danh sách.')
        apply({
          courseId,
          name,
          enrolled,
          lecturer,
          durationMinutes: Number(value('duration')) || undefined,
          requireLab: form.has('lab'),
          allowedSlotIds: allowed,
          studentIds,
          conflictIds,
        })
      }}
    >
      <div className="card-title">
        <h2>{editing ? 'Sửa môn ' + editing.courseId : 'Thông tin môn thi'}</h2>
        <button type="button" className="textlink" onClick={close}>
          {editing ? 'Hủy sửa' : 'Hủy nhập'}
        </button>
      </div>
      <div className="live-fields two">
        <label>
          Mã môn
          <input
            name="courseId"
            required
            maxLength={64}
            defaultValue={editing?.courseId}
            placeholder="VD. CNTT01"
          />
        </label>
        <label>
          Tên môn thi
          <input
            name="name"
            required
            maxLength={160}
            defaultValue={editing?.name}
            placeholder="VD. Cơ sở dữ liệu"
          />
        </label>
        <label>
          Số sinh viên
          <input
            type="number"
            name="enrolled"
            required
            min={1}
            max={1000000}
            defaultValue={editing?.enrolled || ''}
            placeholder="VD. 45"
          />
        </label>
        <label>
          Thời lượng (phút)
          <input
            type="number"
            name="duration"
            min={1}
            max={600}
            defaultValue={editing ? editing.durationMinutes : 90}
            placeholder="Theo ca"
          />
        </label>
      </div>
      <label>
        Giảng viên phụ trách
        <input
          name="lecturer"
          maxLength={160}
          defaultValue={editing?.lecturer}
          placeholder="Họ tên giảng viên"
        />
      </label>
      <p className="hint">Các môn cùng giảng viên sẽ thi khác ca. Để trống nếu chưa phân công.</p>
      <div className="course-slots">
        <b>Ca cho phép</b>
        <div className="actions">
          {term.slots.map((s) => (
            <label key={s.slotId} className="check">
              <input
                type="checkbox"
                checked={allowed.includes(s.slotId)}
                onChange={(e) =>
                  allow(e.target.checked ? [...allowed, s.slotId] : allowed.filter((k) => k !== s.slotId))
                }
              />
              {s.slotId} · {s.time} · {shortDate(s.date)}
            </label>
          ))}
        </div>
      </div>
      <label className="check">
        <input type="checkbox" name="lab" defaultChecked={editing?.requireLab} />
        Cần phòng máy
      </label>
      <div className="live-fields two student-options">
        <label>
          Môn phải thi khác ca
          <input
            name="conflicts"
            defaultValue={[...conflicts].join(', ')}
            placeholder="VD. M1, M2 (môn đã thêm)"
          />
        </label>
        <label>
          Mã sinh viên (nếu có)
          <textarea
            rows={1}
            name="studentIds"
            defaultValue={editing?.studentIds.join(', ')}
            placeholder="SV01, SV02, SV03…"
          />
        </label>
      </div>
      {error && (
        <div role="alert" className="fault">
          {error}
        </div>
      )}
      <button className="dark-btn">
        {editing ? <Check /> : <Plus />}
        {editing ? 'Cập nhật môn' : 'Thêm môn'}
      </button>
    </form>
  )
}

type Picked = { csv?: File; dimacs?: File }
function Files({ term, preview }: { term: Semester; preview: (rows: DraftCourse[]) => void }) {
  const [files, set] = useState<Picked>({}),
    [error, fail] = useState(''),
    [busy, read] = useState(false)
  const [drag, highlight] = useState(false)
  function choose(list: FileList) {
    if (busy || !list.length) return
    const next: Picked = {}
    fail('')
    for (const file of Array.from(list)) {
      const type = /\.csv$/i.test(file.name)
        ? 'csv'
        : /\.(col|dimacs|txt|edge|dim)$/i.test(file.name)
          ? 'dimacs'
          : null
      if (!type) return fail('Chọn tệp CSV hoặc DIMACS (.col, .dimacs, .dim, .edge, .txt).')
      if (next[type]) return fail('Chỉ chọn một tệp mỗi loại.')
      if (file.size > 15 * 1024 * 1024) return fail('Mỗi tệp tối đa 15 MiB.')
      next[type] = file
    }
    set({ ...files, ...next })
  }
  async function review() {
    read(true)
    fail('')
    const decode = async (f?: File) =>
      f ? new TextDecoder('utf-8', { fatal: true }).decode(await f.arrayBuffer()) : undefined
    try {
      preview(parseFiles({ csv: await decode(files.csv), dimacs: await decode(files.dimacs) }, term.slots))
    } catch (e) {
      fail(e instanceof TypeError ? 'Không đọc được tệp. Hãy lưu lại ở dạng UTF-8.' : message(e))
    } finally {
      read(false)
    }
  }
  return (
    <div className="live-grid">
      <section className="paper setup">
        <h2>Chọn tệp dữ liệu</h2>
        <label
          className={'drop-courses' + (drag ? ' over' : '')}
          onDragOver={(e) => {
            e.preventDefault()
            highlight(true)
          }}
          onDragLeave={() => highlight(false)}
          onDrop={(e) => {
            e.preventDefault()
            highlight(false)
            choose(e.dataTransfer.files)
          }}
        >
          <FileUp size={32} />
          <strong>Chọn tệp hoặc kéo thả vào đây</strong>
          <small>CSV, DIMACS hoặc cả hai · Tối đa 15 MiB mỗi tệp</small>
          <input
            type="file"
            className="file-field"
            multiple
            accept=".csv,.dimacs,.col,.dim,.edge,.txt"
            disabled={busy}
            onChange={(e) => {
              if (e.target.files) choose(e.target.files)
              e.target.value = ''
            }}
          />
        </label>
        {(['csv', 'dimacs'] as const).map(
          (k) =>
            files[k] && (
              <div className="catalog-row" key={k}>
                <span>{files[k]!.name}</span>
                <b>{k.toUpperCase()}</b>
                <button
                  aria-label={'Bỏ tệp ' + k}
                  className="soft-btn"
                  disabled={busy}
                  onClick={() => {
                    set({ ...files, [k]: undefined })
                    fail('')
                  }}
                >
                  <X size={15} />
                </button>
              </div>
            ),
        )}
        {error && (
          <div role="alert" className="fault">
            {error}
          </div>
        )}
        <button className="dark-btn" disabled={busy || (!files.csv && !files.dimacs)} onClick={review}>
          {busy ? 'Đang đọc…' : 'Xem trước dữ liệu'}
          <ArrowRight />
        </button>
      </section>
      <section className="paper setup">
        <h2>Tệp mẫu và cách ghép</h2>
        <p className="hint">
          CSV môn thi có một dòng cho mỗi môn. Nếu đã có mã sinh viên, dùng CSV đăng ký để tự phát hiện môn
          trùng sinh viên.
        </p>
        <div className="actions">
          {(['courses', 'enrollments'] as const).map((k, i) => (
            <a
              key={k}
              className="soft-btn"
              href={'data:text/csv;charset=utf-8,' + encodeURIComponent('\uFEFF' + samples[k])}
              download={i ? 'dang-ky-thi.csv' : 'mon-thi.csv'}
            >
              <FileSpreadsheet />
              {i ? 'CSV đăng ký' : 'CSV môn thi'}
            </a>
          ))}
        </div>
        <p className="hint">
          DIMACS ghi các cặp môn phải thi khác ca. Dùng riêng thì cần bổ sung sĩ số. Khi ghép với CSV, mỗi
          đỉnh ứng với cột <b>dinh</b> hoặc thứ tự môn từ 1.
        </p>
        <div className="actions">
          <a
            className="soft-btn"
            download="xung-dot.col"
            href={'data:text/plain;charset=utf-8,' + encodeURIComponent(samples.dimacs)}
          >
            <Network />
            DIMACS mẫu
          </a>
        </div>
      </section>
    </div>
  )
}

const pageLength = 8
export function CourseIntake(props: Props) {
  const { term, courses, enrollments, next } = props
  const [mode, select] = useState<Source>()
  const [rows, setRows] = useState<DraftCourse[]>([])
  const [edit, setEdit] = useState<DraftCourse>()
  const [adding, add] = useState(false)
  const [modified, mark] = useState(false)
  const [review, preview] = useState(false)
  const [dirty, change] = useState(false)
  const [serial, reset] = useState(0)
  const [page, move] = useState(0),
    [query, filter] = useState('')
  const [size, fill] = useState('')
  const qc = useQueryClient()
  const save = useMutation({
    mutationFn: () =>
      catalogApi.save(term.semesterId, {
        catalogVersion: term.catalogVersion,
        ...toCatalog(rows),
      }),
    onSuccess: async () => {
      await qc.invalidateQueries({ queryKey: ['semesters'] })
      next()
    },
  })
  const pendingDraft = dirty || review || modified
  const { protect } = props
  useEffect(() => {
    protect(save.isPending ? 'saving' : pendingDraft ? 'unsaved' : 'ready')
    const leave = (event: BeforeUnloadEvent) => {
      event.preventDefault()
      event.returnValue = true
    }
    if (pendingDraft) window.addEventListener('beforeunload', leave)
    return () => {
      protect('ready')
      window.removeEventListener('beforeunload', leave)
    }
  }, [pendingDraft, save.isPending, protect])
  const missing = rows.filter((c) => !c.enrolled).length
  const total = rows.reduce((n, c) => n + c.enrolled, 0)
  const explicit = useMemo(() => {
    const links = new Map<string, Set<string>>()
    function link(a: string, b: string) {
      if (!links.has(a)) links.set(a, new Set())
      links.get(a)!.add(b)
    }
    for (const c of rows)
      for (const id of c.conflictIds) {
        link(id, c.courseId)
        link(c.courseId, id)
      }
    return links
  }, [rows])
  const found = useMemo(() => {
    const q = normalize(query.trim())
    return q ? rows.filter((c) => normalize([c.courseId, c.name, c.lecturer].join(' ')).includes(q)) : rows
  }, [rows, query])
  const last = Math.max(0, Math.ceil(found.length / pageLength) - 1)
  const current = Math.min(page, last)
  function choose(source?: Source) {
    if (pendingDraft && !confirm('Bỏ các thay đổi chưa lưu và chọn lại cách nhập?')) return
    add(false)
    mark(false)
    select(source)
    setRows(source === 'saved' ? restore(props) : [])
    preview(false)
    change(false)
    move(0)
    filter('')
    setEdit(undefined)
    fill('')
    save.reset()
  }
  function clean() {
    add(false)
    setEdit(undefined)
    reset((k) => k + 1)
    change(false)
    save.reset()
  }
  function apply(c: DraftCourse) {
    mark(true)
    // Move incoming edges to the edited row, including after a course code change.
    setRows(
      edit
        ? rows.map((r) =>
            r === edit
              ? c
              : r.conflictIds.includes(edit.courseId)
                ? { ...r, conflictIds: r.conflictIds.filter((id) => id !== edit.courseId) }
                : r,
          )
        : [...rows, c],
    )
    filter('')
    move(Math.floor((edit ? rows.indexOf(edit) : rows.length) / pageLength))
    clean()
  }
  const title =
    mode === 'files' ? 'Tải tệp DIMACS / CSV' : mode === 'manual' ? 'Nhập từng môn' : 'Sửa danh sách'
  if (!mode)
    return (
      <section className="paper setup intake" id="catalog-import">
        <div className="card-title">
          <h2>Bạn muốn nhập dữ liệu bằng cách nào?</h2>
          <small>{term.name}</small>
        </div>
        <div className="live-grid">
          <button className="source-card" aria-label="Tải tệp DIMACS / CSV" onClick={() => choose('files')}>
            <span className="source-icon">
              <FileUp />
            </span>
            <span>
              <strong>Tải tệp DIMACS / CSV</strong>
              <small>Nhập danh sách môn, đăng ký hoặc các cặp môn phải thi khác ca.</small>
            </span>
            <ArrowRight />
          </button>
          <button className="source-card" aria-label="Nhập từng môn" onClick={() => choose('manual')}>
            <span className="source-icon">
              <PencilLine />
            </span>
            <span>
              <strong>Nhập từng môn</strong>
              <small>Điền tên môn, sĩ số, giảng viên, thời lượng và yêu cầu phòng thi.</small>
            </span>
            <ArrowRight />
          </button>
        </div>
        {!!courses.length && (
          <div className="saved-courses">
            <BookOpen size={20} />
            <span>
              <b>Danh mục {term.semesterId}</b>
              <small>
                {courses.length} môn · {courses.reduce((s, c) => s + (c.enrolled ?? 0), 0)} lượt đăng ký
              </small>
            </span>
            <button className="textlink" onClick={() => choose('saved')}>
              Sửa danh sách
            </button>
            <button className="soft-btn" onClick={next}>
              Dùng danh mục đã lưu <ArrowRight />
            </button>
          </div>
        )}
      </section>
    )
  const editing = !!edit || dirty || adding
  const showForm = !!edit || adding || mode === 'manual'
  return (
    <div className="live-stack intake" id="catalog-import">
      <div className="card-title">
        <h2>{title}</h2>
        <button className="textlink" disabled={save.isPending} onClick={() => choose()}>
          <ArrowLeft size={15} />
          Chọn lại cách nhập
        </button>
      </div>
      {mode === 'files' && !review ? (
        <Files
          term={term}
          preview={(data) => {
            setRows(data)
            preview(true)
          }}
        />
      ) : (
        <fieldset
          disabled={save.isPending}
          className={'live-grid setup-fields course-workspace' + (showForm ? '' : ' review-courses')}
        >
          {showForm && (
            <div onChange={() => change(true)}>
              <CourseForm key={serial} term={term} rows={rows} editing={edit} apply={apply} close={clean} />
            </div>
          )}
          <section className="paper setup">
            <div className="card-title">
              <h2>Danh sách môn thi</h2>
              {!showForm && (
                <button className="soft-btn" onClick={() => add(true)}>
                  <Plus />
                  Thêm môn
                </button>
              )}
              <small>
                {rows.length} môn · {formatNum(total)} lượt đăng ký
              </small>
            </div>
            {missing > 0 && (
              <div className="size-tools">
                <label>
                  Sĩ số chung cho {missing} môn còn thiếu
                  <input
                    type="number"
                    value={size}
                    min={1}
                    max={1000000}
                    placeholder="VD. 30"
                    onChange={(e) => fill(e.target.value)}
                  />
                </label>
                <button
                  className="soft-btn"
                  disabled={editing || !Number.isInteger(+size) || +size < 1 || +size > 1000000}
                  onClick={() => setRows(rows.map((c) => (c.enrolled ? c : { ...c, enrolled: +size })))}
                >
                  Áp dụng
                </button>
              </div>
            )}
            {rows.length > pageLength && (
              <input
                type="search"
                placeholder="Tìm mã môn, tên môn, giảng viên…"
                value={query}
                onChange={(e) => {
                  filter(e.target.value)
                  move(0)
                }}
              />
            )}
            {!rows.length ? (
              <div className="empty-course">
                <BookOpen />
                <strong>Chưa có môn thi</strong>
                <small>Điền thông tin rồi bấm Thêm môn để đưa vào danh sách.</small>
              </div>
            ) : (
              <div>
                {!found.length && <p className="hint">Không tìm thấy môn phù hợp.</p>}
                {found.slice(current * pageLength, (current + 1) * pageLength).map((c) => (
                  <div className="catalog-row draft-row" key={c.courseId}>
                    <span>
                      <b>
                        {c.courseId} · {c.name}
                      </b>
                      <small>
                        {c.lecturer || 'Chưa phân công'}
                        {c.durationMinutes ? ' · ' + c.durationMinutes + ' phút' : ''}
                        {c.requireLab ? ' · Phòng máy' : ''} ·{' '}
                        {c.allowedSlotIds.length === term.slots.length
                          ? 'Tất cả ca'
                          : c.allowedSlotIds.join(', ')}
                      </small>
                      {explicit.has(c.courseId) && (
                        <small>
                          Khác ca với {[...explicit.get(c.courseId)!].slice(0, 5).join(', ')}
                          {explicit.get(c.courseId)!.size > 5 ? '…' : ''}
                        </small>
                      )}
                    </span>
                    <b className={c.enrolled ? '' : 'size-missing'}>
                      {c.enrolled ? formatNum(c.enrolled) + ' SV' : 'Thiếu sĩ số'}
                    </b>
                    <div className="row-actions">
                      <button
                        className="soft-btn"
                        aria-label={'Sửa ' + c.courseId}
                        onClick={() => {
                          if (dirty && !confirm('Bỏ phần đang nhập để sửa môn khác?')) return
                          clean()
                          setEdit(c)
                          requestAnimationFrame(() =>
                            document.querySelector('.course-form')?.scrollIntoView({ block: 'nearest' }),
                          )
                        }}
                      >
                        <PencilLine />
                      </button>
                      <button
                        className="soft-btn"
                        aria-label={'Xóa ' + c.courseId}
                        disabled={editing}
                        onClick={() => {
                          if (
                            !confirm(
                              'Xóa ' + c.name + ' và các ràng buộc liên quan khỏi danh sách đang soạn?',
                            )
                          )
                            return
                          mark(true)
                          setRows(
                            rows
                              .filter((x) => x !== c)
                              .map((x) => ({
                                ...x,
                                conflictIds: x.conflictIds.filter((id) => id !== c.courseId),
                              })),
                          )
                        }}
                      >
                        <Trash2 />
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            )}
            {last > 0 && (
              <div className="actions">
                <button className="soft-btn" disabled={!current} onClick={() => move(current - 1)}>
                  Trước
                </button>
                <small>
                  Trang {current + 1}/{last + 1}
                </small>
                <button className="soft-btn" disabled={current === last} onClick={() => move(current + 1)}>
                  Sau
                </button>
              </div>
            )}
            <p className="hint">
              Sĩ số dùng để xếp chỗ. Để phát hiện trùng sinh viên, hãy nhập đủ mã sinh viên hoặc chỉ rõ các
              môn phải thi khác ca.
            </p>
            {editing ? (
              <p className="hint">
                Hãy {edit ? 'cập nhật môn hoặc hủy sửa' : 'bấm Thêm môn hoặc Hủy nhập'} trước khi tiếp tục.
              </p>
            ) : (
              !!courses.length && (
                <p className="hint">
                  Khi lưu, danh sách này sẽ thay thế {courses.length} môn và {enrollments.length} đăng ký
                  theo mã sinh viên của {term.semesterId}. Các lịch đã lưu vẫn được giữ nguyên.
                </p>
              )
            )}
            {save.error && (
              <div className="fault" role="alert">
                {message(save.error)}
                {save.error instanceof ApiError && save.error.status === 409 && (
                  <button
                    className="textlink"
                    onClick={() => {
                      if (confirm('Bỏ bản nháp và tải lại danh mục mới nhất?'))
                        qc.invalidateQueries({ queryKey: ['semesters'] })
                    }}
                  >
                    Tải lại danh mục
                  </button>
                )}
              </div>
            )}
            <button
              className="dark-btn"
              disabled={!rows.length || !!missing || editing || save.isPending}
              onClick={() => save.mutate()}
            >
              {save.isPending ? 'Đang lưu…' : 'Lưu và tiếp tục'}
              <ArrowRight />
            </button>
          </section>
        </fieldset>
      )}
    </div>
  )
}
