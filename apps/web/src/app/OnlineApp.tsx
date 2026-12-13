import { useEffect, useState } from 'react'
import type { CSSProperties } from 'react'
import { useInfiniteQuery, useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import {
  LayoutGrid,
  LibraryBig,
  CalendarDays,
  Building2,
  ChartNoAxesColumn,
  History,
  Settings2,
  CircleHelp,
  Search,
  Plus,
  ChevronRight,
  ArrowUpRight,
  BookOpen,
  Users,
  Bell,
  Check,
  Star,
  Clock3,
  Menu,
  RefreshCw,
  PanelLeft,
} from 'lucide-react'
import { ApiError } from '../shared/http/client'
import { Mark, Modal, Details } from './App'
import { CourseIntake } from '../features/catalog/CourseIntake'
import { Catalog, NewSemester, connectionError } from '../features/catalog/Catalog'
import {
  Compare,
  LiveSetup,
  useBatchPolling,
  Exports,
  OnlineHistory,
  ongoing,
  created,
} from '../features/batches/LiveBatch'
import { Schedule } from '../features/timetable/Views'
import { Rooms } from '../features/rooms/Rooms'
import CampusArt from '../features/rooms/CampusArt'
import { Usage } from '../features/overview/Usage'
import Overview from '../features/overview/Overview'
import {
  catalogApi,
  batchApi,
  asRooms,
  toBatch,
  type Semester,
  type ExamRoom,
  type Course,
  type Enrollment,
} from '../shared/contracts'
import {
  displayTime,
  dateName,
  occupied,
  normalize,
  formatNum,
  shortDate,
  categoryNames,
  type Exam,
  type Room,
} from '../shared/exams'

const pages = [
  ['home', 'Tổng quan', LayoutGrid],
  ['catalog', 'Danh mục', LibraryBig],
  ['schedule', 'Lịch thi', CalendarDays],
  ['rooms', 'Phòng thi', Building2],
  ['usage', 'Thống kê', ChartNoAxesColumn],
  ['history', 'Lịch sử', History],
] as const
type Page = (typeof pages)[number][0] | 'create' | 'compare' | 'new'
type Dialog = 'help' | 'search' | 'settings' | 'room' | 'exam' | 'alerts' | 'more' | null
function local(key: string) {
  try {
    return localStorage.getItem('examdesk-live:' + key) || ''
  } catch {
    return ''
  }
}
function save(key: string, value: string) {
  try {
    localStorage.setItem('examdesk-live:' + key, value)
  } catch {}
}
const blank = { name: '', sid: '', bid: '', rid: '' }

function Intro({
  term,
  rooms,
  courses,
  enrollments,
  go,
  active,
}: {
  term: Semester
  rooms: Room[]
  courses: Course[]
  enrollments: Enrollment[]
  go: (p: Page) => void
  active: boolean
}) {
  const total = courses.reduce((n, c) => n + (c.enrolled ?? 0), 0)
  const cards = [
    { title: 'Môn thi', value: courses.length, badge: term.slots.length + ' ca', icon: BookOpen },
    {
      title: 'Lượt đăng ký',
      value: total,
      badge:
        total !== enrollments.length
          ? 'Theo sĩ số môn'
          : new Set(enrollments.map((x) => x.studentId)).size + ' sinh viên',
      icon: Users,
    },
    {
      title: 'Phòng thi',
      value: rooms.length,
      badge: formatNum(rooms.reduce((s, r) => s + r.seats, 0)) + ' ghế',
      icon: Building2,
    },
  ]
  const ready = !!courses.length && !!rooms.length
  return (
    <div className="overview">
      {cards.map(({ title, value, badge, icon: Icon }, i) => (
        <button
          className={'paper metric enter tint' + i}
          style={{ '--i': i } as CSSProperties}
          key={title}
          onClick={() => go(i === 2 ? 'rooms' : 'catalog')}
        >
          <span className="stat-heading">
            <span className="iconbox">
              <Icon size={19} />
            </span>
            {title}
            <span className="dots">
              <ArrowUpRight size={17} />
            </span>
          </span>
          <span className="stat-value">
            <b>{formatNum(value)}</b>
            <span className="stat-badge">{badge}</span>
          </span>
        </button>
      ))}
      <div className="bottom-row">
        <section className="paper upcoming setup enter">
          <div className="card-title">
            <h2>{active ? 'Đang xếp lịch' : ready ? 'Sẵn sàng xếp lịch' : 'Chuẩn bị kỳ thi'}</h2>
            <button className="textlink" onClick={() => go('catalog')}>
              Sửa danh mục <ArrowUpRight size={16} />
            </button>
          </div>
          <p>
            {term.name} · {term.invigilatorsPerRoom} giám thị mỗi phòng
          </p>
          <div className="catalog-list">
            {term.slots.map((s) => (
              <div className="catalog-row" key={s.slotId}>
                <span className="inline">
                  <Clock3 />
                  {s.time} · {shortDate(s.date)}
                </span>
                <strong>{s.slotId}</strong>
                <small>{s.invigilators} giám thị</small>
              </div>
            ))}
          </div>
          <button className="dark-btn" onClick={() => go(active ? 'compare' : 'create')}>
            {active ? 'Theo dõi tiến độ' : 'Thiết lập xếp lịch'}
            <ChevronRight />
          </button>
        </section>
        <section className="paper room-sample enter">
          <div className="card-title">
            <h2>Phòng thi</h2>
            <button className="textlink" onClick={() => go('rooms')}>
              Xem tất cả <ArrowUpRight size={16} />
            </button>
          </div>
          {rooms.length ? (
            <div className="quick-rooms">
              {rooms.slice(0, 3).map((r) => (
                <button key={r.id} onClick={() => go('rooms')}>
                  <span className="art">
                    <CampusArt variant={r.art} />
                  </span>
                  <strong>{r.id}</strong>
                  <small>{r.seats} chỗ ngồi</small>
                </button>
              ))}
            </div>
          ) : (
            <p className="empty">Thêm phòng trong Danh mục để bắt đầu.</p>
          )}
        </section>
      </div>
    </div>
  )
}
function Neighbors({ run, exam }: { run: string; exam: Exam }) {
  const q = useQuery({
    queryKey: ['neighbors', run, exam.id],
    queryFn: ({ signal }) => batchApi.neighbors(run, exam.id, signal),
  })
  return (
    <>
      <p className="cap">Môn phải thi khác ca</p>
      {connectionError(q.error)}
      {q.isPending && <p>Đang đọc…</p>}
      {q.data?.neighbors.length === 0 && <p>Chưa ghi nhận môn xung đột.</p>}
      {q.data?.neighbors.map((n) => (
        <div key={n.courseId} className="catalog-row">
          <span>
            {n.name} · {n.courseId}
          </span>
          <b>
            {[
              n.sharedStudents ? n.sharedStudents + ' SV' : '',
              n.sameLecturer ? 'Cùng giảng viên' : '',
              n.explicitConflict ? 'Đã khai báo' : '',
            ]
              .filter(Boolean)
              .join(' · ')}
          </b>
        </div>
      ))}
    </>
  )
}
export default function OnlineApp() {
  const qc = useQueryClient()
  const [termKey, setTerm] = useState(() => local('term'))
  const [selection, select] = useState(blank)
  const [page, setPage] = useState<Page>('home')
  const [draft, protect] = useState<'ready' | 'unsaved' | 'saving'>('ready')
  const [step, setStep] = useState(1)
  const jump = (n: number) => {
    setStep(n)
    window.scrollTo(0, 0)
  }
  const [filter, setFilter] = useState('')
  const [revision, advance] = useState(0)
  const [popup, show] = useState<Dialog>(null)
  const [query, search] = useState('')
  const [id, setId] = useState('')
  const [toast, notify] = useState('')
  const [compact, setCompact] = useState(() => local('compact') === 'true')
  const [less, reduce] = useState(() => local('less') === 'true')
  const [favs, starred] = useState(() => local('favs').split('|').filter(Boolean))
  const [intro, begin] = useState(!less && !matchMedia('(prefers-reduced-motion:reduce)').matches)
  useEffect(() => {
    const t = setTimeout(() => begin(false), 2250)
    return () => clearTimeout(t)
  }, [])
  useEffect(() => {
    if (toast) {
      const t = setTimeout(() => notify(''), 3000)
      return () => clearTimeout(t)
    }
  }, [toast])
  useEffect(() => {
    const action = (e: KeyboardEvent) => {
      if (!popup && (e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault()
        search('')
        show('search')
      }
    }
    window.addEventListener('keydown', action)
    return () => window.removeEventListener('keydown', action)
  }, [popup])
  // Do not replace a form's original catalog version when a different client saves.
  const editing = page === 'catalog' || page === 'create' || page === 'new'
  const live = !editing && !popup
  const semesters = useQuery({
    refetchOnWindowFocus: live,
    refetchInterval: live ? 6000 : false,
    queryKey: ['semesters'],
    queryFn: ({ signal }) => catalogApi.semesters(signal),
  })
  const term = semesters.data?.find((s) => s.semesterId === termKey) ?? semesters.data?.[0]
  const sid = term?.semesterId || ''
  const selected = sid === selection.sid ? selection : blank
  const catalog = useQuery({
    queryKey: ['catalog', sid, term?.catalogVersion],
    enabled: !!sid,
    queryFn: ({ signal }) => catalogApi.courses(sid, signal),
  })
  const roomsQuery = useQuery({
    queryKey: ['rooms', sid, term?.catalogVersion],
    enabled: !!sid,
    queryFn: ({ signal }) => catalogApi.rooms(sid, signal),
  })
  const history = useInfiniteQuery({
    refetchOnWindowFocus: live,
    refetchInterval: live ? (page === 'history' ? 3500 : 6500) : false,
    queryKey: ['history', sid],
    enabled: !!sid,
    initialPageParam: '',
    queryFn: ({ pageParam, signal }) => batchApi.history(sid, pageParam, signal),
    getNextPageParam: (last) => last.nextCursor || undefined,
  })
  const items = history.data?.pages.flatMap((p) => p.items) ?? []
  const bid = selected.bid || term?.activeBatchId || items[0]?.batchId || ''
  const progress = useBatchPolling(sid, editing ? '' : bid)
  const batch = progress.data
  const active = !!term?.activeBatchId || (!!batch && ongoing(batch.status))
  const trackedId = term?.activeBatchId || bid
  useEffect(() => {
    if (!(progress.error instanceof ApiError) || progress.error.status !== 404) return
    select(blank)
    show(null)
    qc.invalidateQueries({ queryKey: ['history', sid] })
    qc.invalidateQueries({ queryKey: ['semesters'] })
    notify('Đợt này vừa được xóa. Đã cập nhật lịch sử.')
  }, [progress.error, sid, qc])

  // A short batch may finish while the other window has an older run open.
  // Preserve explicit selections, but offer a direct link to the newer result.
  const freshBatch = items[0]?.batchId
  // Recheck a selected batch when a different window removes it from the loaded history.
  const checkSelection =
    live && !!selected.bid && !!history.data && !items.some((b) => b.batchId === selected.bid)
  useEffect(() => {
    if (checkSelection) qc.invalidateQueries({ queryKey: ['batch', sid, selected.bid] })
  }, [checkSelection, sid, selected.bid, qc])
  const newer =
    !!selected.bid &&
    freshBatch &&
    freshBatch !== selected.bid &&
    items.some((b) => b.batchId === selected.bid)
  const refresh = async () => {
    await Promise.all([semesters.refetch(), ...(sid ? [history.refetch()] : [])])
    if (bid && !editing) await qc.invalidateQueries({ queryKey: ['batch', sid, bid] })
    if (!qc.getQueryState(['semesters'])?.error && !qc.getQueryState(['history', sid])?.error)
      notify('Đã cập nhật dữ liệu')
  }
  useEffect(() => {
    const resume = () => {
      if (!editing) qc.invalidateQueries()
      else notify('Đã kết nối lại. Biểu mẫu vẫn giữ dữ liệu bạn đang nhập.')
    }
    window.addEventListener('examdesk:connected', resume)
    return () => window.removeEventListener('examdesk:connected', resume)
  }, [editing, qc])
  const pick =
    batch?.status === 'COMPLETED' ? batch.runs.find((r) => r.status === 'SUCCEEDED')?.runId : undefined
  const rid = selected.rid || pick || ''
  const result = useQuery({
    queryKey: ['run', sid, bid, rid],
    enabled: !!rid && batch?.status === 'COMPLETED',
    queryFn: async ({ signal }) => {
      const run = await batchApi.run(rid, signal)
      if (
        run.batchId !== bid ||
        run.runId !== rid ||
        run.snapshot.semesterId !== sid ||
        run.status !== 'SUCCEEDED'
      )
        throw Error('Lịch trả về không khớp lượt đã chọn.')
      return { run, view: toBatch(run) }
    },
  })
  const view = result.data?.view
  const exams = view?.exams ?? []
  const sourceRooms = roomsQuery.data ?? []
  const rooms = view?.liveRooms ?? asRooms(sourceRooms)
  const courses = catalog.data?.courses ?? []
  const enrollments = catalog.data?.enrollments ?? []
  const current = pages.findIndex(([p]) => p === page)
  const title =
    page === 'home'
      ? 'Tổng quan kỳ thi'
      : page === 'create'
        ? 'Xếp lịch thi'
        : page === 'compare'
          ? 'Kết quả xếp lịch'
          : page === 'new'
            ? 'Học kỳ mới'
            : pages[current]?.[1]
  const go = (p: Page, f = '') => {
    if (draft === 'saving') {
      notify('Đang lưu danh sách môn thi.')
      return false
    }
    if (draft === 'unsaved' && !confirm('Rời trang sẽ bỏ thay đổi chưa lưu trong danh sách môn. Tiếp tục?'))
      return false
    begin(false)
    setPage(p)
    setStep(1)
    setFilter(f)
    advance((v) => v + 1)
    show(null)
    window.scrollTo(0, 0)
    return true
  }
  const switchTo = (key: string) => {
    if (!go('catalog')) return
    setTerm(key)
    save('term', key)
    select(blank)
    qc.invalidateQueries({ queryKey: ['semesters'] })
    qc.invalidateQueries({ queryKey: ['history', key] })
  }
  const follow = (batchId: string) => {
    if (go('compare')) select({ ...blank, sid, bid: batchId })
  }
  const start = () => {
    if (!term) go('new')
    else if (term.activeBatchId) follow(term.activeBatchId)
    else go('create')
  }
  const viewRun = (runId: string) => {
    select({ ...blank, sid, bid, rid: runId })
    go('schedule')
  }
  const schedule = (f = '') => go('schedule', f)
  const remove = useMutation({
    mutationFn: batchApi.remove,
    onSuccess: async (_, deleted) => {
      await qc.invalidateQueries({ queryKey: ['history', sid] })
      if (bid === deleted) select(blank)
      notify('Đã xóa đợt thi')
    },
  })
  const openExam = (e: Exam) => {
    setId(e.id)
    show('exam')
  }
  const openRoom = (r: string) => {
    setId(r)
    show('room')
  }
  const star = (roomId: string) => {
    const next = favs.includes(roomId) ? favs.filter((r) => r !== roomId) : [...favs, roomId]
    starred(next)
    save('favs', next.join('|'))
  }
  const exam = exams.find((e) => e.id === id)
  const room = rooms.find((r) => r.id === id)
  const key = normalize(query)
  const matches = exams.filter((e) =>
    normalize([e.name, e.id, e.room, e.group, e.lecturer].join(' ')).includes(key),
  )
  const titles = {
    settings: 'Cài đặt',
    alerts: 'Đợt gần đây',
    room: 'Phòng ' + id,
    exam: exam?.name || 'Thông tin môn',
    search: 'Tìm kiếm',
    more: 'Tùy chọn',
    help: 'Hướng dẫn',
  }
  const links = (
    <>
      <button title="Cài đặt" aria-label="Cài đặt" onClick={() => show('settings')}>
        <Settings2 />
        <span>Cài đặt</span>
      </button>
      <button title="Trợ giúp" aria-label="Trợ giúp" onClick={() => show('help')}>
        <CircleHelp />
        <span>Trợ giúp</span>
      </button>
    </>
  )
  const list = (rows: Exam[]) =>
    rows.map((e) => (
      <button key={e.id} className="quick-result" onClick={() => openExam(e)}>
        <BookOpen size={17} />
        <span>
          <b>{e.name}</b>
          <small>
            {e.id} · {e.room} · {displayTime(e)} ngày {shortDate(e.date)}
          </small>
        </span>
        <ChevronRight size={15} />
      </button>
    ))
  const fail =
    (!semesters.data && semesters.error) ||
    catalog.error ||
    roomsQuery.error ||
    (!history.data && !editing && history.error) ||
    remove.error
  const reload = () => {
    remove.reset()
    qc.invalidateQueries()
  }
  const choose = (
    <div className="paper setup">
      <h2>Chưa chọn lịch thi</h2>
      <p>Tạo đợt xếp lịch hoặc chọn một lượt hợp lệ đã lưu.</p>
      <div className="actions">
        <button className="dark-btn" onClick={start}>
          Thiết lập đợt
        </button>
        <button className="soft-btn" onClick={() => go('history')}>
          Mở lịch sử
        </button>
      </div>
    </div>
  )
  const looking = page === 'schedule' || page === 'home' || page === 'usage'
  const currentError = looking && (progress.error || result.error)
  const content =
    page === 'new' || (!term && semesters.isSuccess) ? (
      <NewSemester change={switchTo} close={() => go('home')} />
    ) : !term || !catalog.data || !roomsQuery.data ? (
      <section className="paper">Đang tải danh mục…</section>
    ) : page === 'catalog' ? (
      <Catalog
        key={sid + '/' + term.catalogVersion}
        {...{ term, rooms: sourceRooms, courses, enrollments, setup: start, change: switchTo, notify }}
      />
    ) : page === 'create' ? (
      <div className="live-stack">
        <ol className="flow-steps" aria-label="Các bước xếp lịch">
          {['Dữ liệu môn thi', 'Ca và phòng', 'Thuật toán & RL'].map((name, i) => (
            <li key={name} aria-current={step === i + 1 ? 'step' : undefined}>
              <button disabled={step <= i + 1} onClick={() => jump(i + 1)}>
                <span>{step > i + 1 ? <Check size={16} /> : i + 1}</span>
                {name}
              </button>
            </li>
          ))}
        </ol>
        {step === 1 ? (
          <CourseIntake
            key={sid + '/' + term.catalogVersion}
            {...{ term, courses, enrollments }}
            protect={protect}
            next={() => jump(2)}
          />
        ) : step === 2 ? (
          <Catalog
            key={sid + '/' + term.catalogVersion}
            {...{
              term,
              rooms: sourceRooms,
              courses,
              enrollments,
              setup: () => jump(3),
              change: switchTo,
              notify,
            }}
            back={() => jump(1)}
          />
        ) : (
          <LiveSetup
            key={sid + '/' + term.catalogVersion}
            term={term}
            rooms={sourceRooms}
            courses={courses}
            follow={follow}
            catalog={() => jump(2)}
          />
        )}
      </div>
    ) : page === 'history' ? (
      <OnlineHistory
        items={items}
        open={(b) => follow(b.batchId)}
        more={history.hasNextPage ? () => history.fetchNextPage() : undefined}
        busy={history.isFetchingNextPage}
        remove={(b) => remove.mutate(b.batchId)}
      />
    ) : page === 'compare' ? (
      bid ? (
        <Compare query={progress} view={viewRun} create={start} current={selected.rid} />
      ) : (
        choose
      )
    ) : currentError ? (
      <div className="paper setup">
        {connectionError(currentError)}
        <button className="soft-btn" onClick={reload}>
          Đọc lại
        </button>
      </div>
    ) : page === 'rooms' ? (
      <Rooms liveRooms={rooms} {...{ exams, favs, star, open: openRoom }} />
    ) : (rid && result.isPending) || (!!bid && progress.isPending) || history.isPending ? (
      <div className="paper">Đang đọc kết quả…</div>
    ) : !view ? (
      page === 'home' ? (
        <Intro term={term} rooms={rooms} {...{ courses, enrollments, active, go }} />
      ) : (
        choose
      )
    ) : page === 'schedule' ? (
      <Schedule batch={view} filter={filter} open={openExam} extra={<Exports rid={rid} />} />
    ) : page === 'usage' ? (
      <Usage batch={view} open={openRoom} />
    ) : (
      <Overview
        key={rid}
        batch={view}
        {...{
          schedule,
          goRooms: () => go('rooms'),
          openRoom,
          openExam,
          stats: (i) => go(i === 2 ? 'usage' : 'schedule'),
        }}
      />
    )
  return (
    <div
      className={
        'shell online' + (compact ? ' compact' : '') + (intro ? ' intro' : '') + (less ? ' no-motion' : '')
      }
    >
      {intro && (
        <div className="splash" aria-hidden="true">
          <div>
            <Mark />
            <em>ExamDesk</em>
          </div>
        </div>
      )}
      <div className="workspace">
        <aside>
          <button className="brand" title="ExamDesk" aria-label="Về tổng quan" onClick={() => go('home')}>
            <Mark />
            <span>ExamDesk</span>
          </button>
          <nav className="rail" aria-label="Điều hướng">
            <div className="tabs-main" style={{ '--tab': Math.max(0, current) } as CSSProperties}>
              {current >= 0 && <i className="indicator" />}
              {pages.map(([k, s, Icon]) => (
                <button
                  key={k}
                  title={s}
                  aria-label={s}
                  aria-current={page === k ? 'page' : undefined}
                  className={page === k ? 'current' : ''}
                  onClick={() => go(k)}
                >
                  <Icon />
                  <span>{s}</span>
                </button>
              ))}
            </div>
            <div className="rail-foot">{links}</div>
            <button className="mobile-menu" aria-label="Tùy chọn" onClick={() => show('more')}>
              <Menu />
              <span>Thêm</span>
            </button>
          </nav>
          <button
            className="rail-toggle"
            title={compact ? 'Hiện tên mục' : 'Thu gọn thanh bên'}
            aria-label={compact ? 'Hiện tên mục' : 'Thu gọn thanh bên'}
            onClick={() => {
              setCompact(!compact)
              save('compact', String(!compact))
            }}
          >
            <PanelLeft size={17} />
            <span>Thu gọn</span>
          </button>
        </aside>
        <main>
          <header>
            <button className="mobile-brand" aria-label="Về tổng quan" onClick={() => go('home')}>
              <Mark />
            </button>
            <div className="greeting" key={page}>
              <h1>{title}</h1>
              <p>
                {term?.name || 'ExamDesk'}
                {view && looking
                  ? ' · ' + result.data?.run.algorithm + ' · Giá trị khởi tạo ' + result.data?.run.seed
                  : ''}
              </p>
            </div>
            <div className="header-actions">
              <button
                className="searchbtn"
                aria-label="Tìm kiếm"
                onClick={() => {
                  search('')
                  show('search')
                }}
              >
                <span>Tìm môn thi, phòng thi…</span>
                <i>
                  <Search />
                </i>
              </button>
              <button className="round" aria-label="Thông báo" onClick={() => show('alerts')}>
                <Bell />
                {active && <i />}
              </button>
              <button
                className="main-add dark-btn"
                aria-label={page === 'create' ? 'Về tổng quan' : active ? 'Theo dõi đợt' : 'Xếp lịch'}
                onClick={page === 'create' ? () => go('home') : start}
              >
                {page === 'create' ? <LayoutGrid /> : active ? <Clock3 /> : <Plus />}
                <span>{page === 'create' ? 'Tổng quan' : active ? 'Theo dõi đợt' : 'Xếp lịch'}</span>
              </button>
            </div>
          </header>
          <div className="term-controls">
            {term && (
              <label className="selectbox">
                Học kỳ
                <select aria-label="Học kỳ" value={sid} onChange={(e) => switchTo(e.target.value)}>
                  {semesters.data?.map((t) => (
                    <option key={t.semesterId} value={t.semesterId}>
                      {t.semesterId}
                    </option>
                  ))}
                </select>
              </label>
            )}
            <button className="textlink" onClick={() => go('new')}>
              + Học kỳ mới
            </button>
            {!editing && (
              <button
                title="Cập nhật từ máy chủ"
                className="refresh-link"
                aria-label="Cập nhật dữ liệu"
                onClick={refresh}
              >
                <RefreshCw size={15} />
              </button>
            )}
            {trackedId && !editing && (page !== 'compare' || trackedId !== bid) && (
              <button
                className={'soft-btn track' + (active ? ' tracking' : '')}
                onClick={() => follow(trackedId)}
              >
                {active
                  ? batch?.batchId === trackedId && ongoing(batch.status)
                    ? 'Đang xếp · ' + batch.runsFinished + '/' + batch.runsTotal
                    : 'Theo dõi đợt mới'
                  : 'So sánh lượt'}
                <ArrowUpRight />
              </button>
            )}
          </div>
          {((semesters.error && semesters.data) || (history.error && history.data)) && !editing && (
            <div className="data-note" role="status">
              Mất kết nối. Đang hiển thị dữ liệu lần đọc trước.
              <button className="textlink" onClick={refresh}>
                Thử lại
              </button>
            </div>
          )}
          {newer && !active && (looking || page === 'compare') && (
            <div className="data-note">
              Bạn đang xem đợt trước.
              <button className="textlink" onClick={() => follow(freshBatch)}>
                Mở đợt mới nhất <ChevronRight />
              </button>
            </div>
          )}
          {view &&
            result.data &&
            looking &&
            term &&
            result.data.run.snapshot.catalogVersion !== term.catalogVersion && (
              <div className="data-note">
                Danh mục đã thay đổi sau khi tạo lịch này.
                <button className="textlink" onClick={start}>
                  Xếp lại <ChevronRight />
                </button>
              </div>
            )}
          <div className="view" key={page + sid + revision}>
            {fail ? (
              <section className="paper setup">
                {connectionError(fail)}
                <p>
                  Mở ứng dụng qua máy chủ ExamDesk. Dữ liệu thử ngoại tuyến không được dùng trong chế độ
                  này.
                </p>
                <button className="dark-btn" onClick={reload}>
                  Kết nối lại
                </button>
              </section>
            ) : (
              content
            )}
          </div>
          <footer>
            <span>
              ExamDesk <i />
              {term ? 'Danh mục v' + term.catalogVersion : 'Quản lý kỳ thi'}
              {result.data && looking ? ' · Lịch v' + result.data.run.snapshot.catalogVersion : ''}
            </span>
            <button onClick={() => show('help')}>
              Hướng dẫn <ArrowUpRight size={13} />
            </button>
          </footer>
        </main>
      </div>
      {toast && (
        <div role="status" className="toast">
          <Check size={16} />
          {toast}
        </div>
      )}
      {popup && (
        <Modal key={popup} title={titles[popup]} close={() => show(null)}>
          {popup === 'room' && room && (
            <>
              <div className="room-large">
                <CampusArt variant={room.art} />
              </div>
              <div className="room-summary">
                <strong>
                  Tòa {room.block} · {room.seats} ghế
                </strong>
                <button className="soft-btn" onClick={() => star(id)}>
                  <Star fill={favs.includes(id) ? '#eec15e' : 'none'} />
                  Lưu phòng
                </button>
              </div>
              {list(occupied(exams, id))}
              {!occupied(exams, id).length && <p>Chưa có lịch cho phòng này.</p>}
            </>
          )}
          {popup === 'exam' && exam && (
            <>
              <div className="notice">
                <CalendarDays />
                {dateName(exam.date)} · {displayTime(exam)}
              </div>
              <Details
                items={[
                  ['Mã môn', exam.id],
                  ['Ca thi', exam.group],
                  ['Số sinh viên', exam.count],
                  ['Giảng viên', exam.lecturer || 'Chưa phân công'],
                  ['Thời lượng', exam.minutes ? exam.minutes + ' phút' : 'Theo ca'],
                  ...exam.allocations!.map(
                    (r) =>
                      [
                        'Phòng ' + r.roomId,
                        <button className="textlink" onClick={() => openRoom(r.roomId)}>
                          {r.allocated}/{r.capacity} ghế
                          <ArrowUpRight size={14} />
                        </button>,
                      ] as [string, React.ReactNode],
                  ),
                ]}
              />
              <Neighbors run={rid} exam={exam} />
              <div className="dialog-actions">
                <button className="dark-btn" onClick={() => schedule('date:' + exam.date + ':all')}>
                  Xem lịch cùng ngày
                </button>
              </div>
            </>
          )}
          {popup === 'search' && (
            <>
              <label className="find big">
                <Search size={16} />
                <input
                  type="search"
                  autoFocus
                  value={query}
                  placeholder="Tìm môn, mã ca hoặc phòng…"
                  onChange={(e) => search(e.target.value)}
                />
              </label>
              <div className="quick-list">
                <p className="cap">Phòng thi</p>
                <div className="choices">
                  {rooms
                    .filter((r) => normalize(r.id + ' tòa ' + r.block).includes(key))
                    .slice(0, 20)
                    .map((r) => (
                      <button className="soft-btn" key={r.id} onClick={() => openRoom(r.id)}>
                        {r.id}
                      </button>
                    ))}
                </div>
                <p className="cap">Môn thi</p>
                {view ? (
                  matches.length ? (
                    list(matches)
                  ) : (
                    <p>Không có kết quả phù hợp.</p>
                  )
                ) : (
                  courses
                    .filter((c) => normalize([c.name, c.courseId, c.lecturer].join(' ')).includes(key))
                    .map((c) => (
                      <button className="quick-result" key={c.courseId} onClick={() => go('catalog')}>
                        {c.courseId} · {c.name}
                      </button>
                    ))
                )}
              </div>
            </>
          )}
          {popup === 'alerts' && (
            <>
              {items.slice(0, 5).map((b) => (
                <button className="quick-result" key={b.batchId} onClick={() => follow(b.batchId)}>
                  <CalendarDays size={16} />
                  <span>
                    {created(b)}
                    <small>
                      {b.runsFinished}/{b.runsTotal} lượt
                    </small>
                  </span>
                  <ChevronRight size={16} />
                </button>
              ))}
              {!items.length && <p>Chưa có đợt xếp lịch.</p>}
            </>
          )}
          {popup === 'settings' && (
            <form
              className="setup"
              onSubmit={(e) => {
                e.preventDefault()
                const vals = new FormData(e.currentTarget)
                setCompact(vals.has('compact'))
                save('compact', String(vals.has('compact')))
                reduce(vals.has('less'))
                save('less', String(vals.has('less')))
                show(null)
              }}
            >
              <label className="check">
                <input name="compact" type="checkbox" defaultChecked={compact} />
                Thu gọn thanh bên trên máy tính
              </label>
              <label className="check">
                <input type="checkbox" name="less" defaultChecked={less} />
                Giảm hiệu ứng chuyển động
              </label>
              <button className="dark-btn">Lưu cài đặt</button>
            </form>
          )}
          {popup === 'more' && <div className="mobile-links">{links}</div>}
          {popup === 'help' && (
            <div className="help">
              <p>
                <b>1. Dữ liệu môn thi.</b> Chọn Xếp lịch để tải CSV, DIMACS hoặc nhập từng môn. Xem trước,
                bổ sung sĩ số rồi lưu. Bạn cũng có thể dùng lại danh mục đã lưu.
              </p>
              <p>
                <b>2. Xếp lịch.</b> Kiểm tra ca, phòng và số giám thị. Chọn thuật toán, bật hoặc tắt học
                tăng cường (RL), sau đó bấm Bắt đầu xếp lịch.
              </p>
              <p>
                <b>3. So sánh.</b> Mở lượt thành công sau khi đợt hoàn tất, kiểm tra ngày thi, số chỗ từng
                phòng và các môn có sinh viên chung. Tìm lại đợt cũ trong Lịch sử.
              </p>
              <p>
                <b>4. Xuất lịch.</b> Chọn theo môn hoặc theo phòng. Máy chủ xuất toàn bộ lịch của lượt đã
                chọn, kể cả khi bạn đang lọc trên màn hình.
              </p>
            </div>
          )}
        </Modal>
      )}
    </div>
  )
}
