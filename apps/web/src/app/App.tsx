import { useEffect, useRef, useState } from 'react'
import type { CSSProperties, FormEvent, ReactNode } from 'react'
import {
  ArrowUpRight,
  ArrowRight,
  Bell,
  BellRing,
  BookOpen,
  Building2,
  CalendarDays,
  ChartNoAxesColumn,
  Check,
  ChevronRight,
  CircleHelp,
  Download,
  History as HistoryIcon,
  LayoutGrid,
  Menu,
  Plus,
  Search,
  Settings2,
  Star,
  X,
} from 'lucide-react'
import {
  formatNum,
  times,
  forms,
  normalize,
  demo,
  rooms,
  dateName,
  shortDate,
  occupied,
  csv,
  attendees,
  offset,
} from '../shared/exams'
import type { Batch, Exam } from '../shared/exams'
import Overview from '../features/overview/Overview'
import { Rooms } from '../features/rooms/Rooms'
import { Schedule } from '../features/timetable/Views'
import { Usage } from '../features/overview/Usage'
import { History } from '../features/history/History'
import CampusArt from '../features/rooms/CampusArt'
import Setup from '../features/batches/Setup'

const nav = [
  { id: 'home', title: 'Tổng quan', icon: LayoutGrid },
  { id: 'schedule', title: 'Lịch thi', icon: CalendarDays },
  { id: 'rooms', title: 'Phòng thi', icon: Building2 },
  { id: 'usage', title: 'Thống kê', icon: ChartNoAxesColumn },
  { id: 'history', title: 'Lịch sử', icon: HistoryIcon },
] as const
type Page = (typeof nav)[number]['id']
type Popup =
  | 'search'
  | 'settings'
  | 'alerts'
  | 'help'
  | 'create'
  | 'exam'
  | 'room'
  | 'stats'
  | 'more'
  | null
type Data = {
  batches: Batch[]
  current: number
  favs: string[]
  name: string
  lessMotion: boolean
  read: number
}
const storage = 'examdesk-local:1'
function loadData(): Data {
  try {
    const raw = localStorage.getItem(storage)
    if (raw) {
      const state = JSON.parse(raw)
      if (state.batches?.length && state.batches[0].exams?.length) return state
    }
  } catch {}
  return { batches: [demo()], current: 1, favs: [], name: 'Quốc Tuấn', lessMotion: false, read: 0 }
}
export function Mark() {
  return (
    <svg viewBox="0 0 56 56" className="mark" fill="currentColor" aria-hidden="true">
      {Array.from({ length: 24 }, (_, i) => (
        <path
          key={i}
          transform={'rotate(' + i * 15 + ' 28 28)'}
          d="M28.7 2c1.8 1 .8 11.9-.4 17.3-.45 2.05-1.4 3.6-2 3.6-1.2 0-.95-3.9-.55-8.8C26.14 9.7 27 2.45 28.7 2Z"
        />
      ))}
      <circle cx="28" cy="28" r="4" />
    </svg>
  )
}
export function Avatar() {
  return (
    <svg className="avatar" viewBox="0 0 48 48" xmlns="http://www.w3.org/2000/svg" aria-hidden="true">
      <circle cx="24" cy="24" r="24" fill="#cbdbdb" />
      <path d="M5 39Q8 33 18 32H30Q42 34 43 39Q24 58 5 39" fill="#245366" />
      <path d="M18 26v7q6 10 12 0v-7" fill="#ce956f" />
      <ellipse cx="24" cy="21" rx="10" ry="12" fill="#e2ae88" />
      <path fill="#2d2b2d" d="M14 24C12 17 10 12 15 10Q18 3 27 6C39 6 36 19 34 24L32 15Q25 20 17 15Z" />
      <path d="M19 33l5 6 5-6 5 1-5 8-5-3-5 3-5-8" fill="#f3f2eb" />
      <circle cx="20" cy="22" r="1" />
      <circle cx="28" cy="22" r="1" />
      <path d="M21.5 27q2.5 2 5 0" stroke="#894f3c" strokeLinecap="round" fill="none" />
    </svg>
  )
}
export function Modal({
  title,
  children,
  close,
}: {
  title: string
  children: ReactNode
  close: () => void
}) {
  const ref = useRef<HTMLDialogElement>(null)
  useEffect(() => {
    const el = ref.current!
    el.showModal()
    return () => el.close()
  }, [])
  return (
    <dialog
      ref={ref}
      aria-label={title}
      onCancel={(e) => {
        e.preventDefault()
        close()
      }}
      onClick={(e) => {
        if (e.target === ref.current) close()
      }}
    >
      <div className="modal-inner">
        <div className="dialog-title">
          <h2>{title}</h2>
          <button aria-label="Đóng" onClick={close}>
            <X size={19} />
          </button>
        </div>
        {children}
      </div>
    </dialog>
  )
}
export function Details({ items }: { items: Array<[string, ReactNode]> }) {
  return (
    <dl className="detail-list">
      {items.map(([name, value]) => (
        <div key={name}>
          <dt>{name}</dt>
          <dd>{value}</dd>
        </div>
      ))}
    </dl>
  )
}

export default function App() {
  const [data, update] = useState(loadData)
  const [page, setPage] = useState<Page>('home')
  const [revision, navigate] = useState(0)
  const [filter, setFilter] = useState('')
  const [popup, setPopup] = useState<Popup>(null)
  const [id, setId] = useState('')
  const [query, setQuery] = useState('')
  const [metric, setMetric] = useState(0)
  const [toast, setToast] = useState('')
  const [failed, setFailed] = useState(false)
  const [intro, begin] = useState(
    !data.lessMotion && !matchMedia('(prefers-reduced-motion:reduce)').matches,
  )
  useEffect(() => {
    if (!intro) return
    const t = setTimeout(() => begin(false), 2280)
    return () => clearTimeout(t)
  }, [intro])
  useEffect(() => {
    try {
      localStorage.setItem(storage, JSON.stringify(data))
      setFailed(false)
    } catch {
      setFailed(true)
    }
  }, [data])
  useEffect(() => {
    if (!toast) return
    const t = setTimeout(() => setToast(''), 3000)
    return () => clearTimeout(t)
  }, [toast])
  useEffect(() => {
    const key = (e: KeyboardEvent) => {
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'k' && !popup) {
        e.preventDefault()
        setQuery('')
        setPopup('search')
      }
    }
    window.addEventListener('keydown', key)
    return () => window.removeEventListener('keydown', key)
  }, [popup])
  const batch = data.batches.find((b) => b.id === data.current) ?? data.batches[0]
  const exams = batch.exams
  const exam = exams.find((e) => e.id === id)
  const room = rooms.find((r) => r.id === id)
  const searchTerm = normalize(query)
  const matching = exams.filter((e) =>
    normalize([e.id, e.name, e.group, e.room].join(' ')).includes(searchTerm),
  )
  const matchRooms = rooms.filter((r) => normalize(r.id + ' tòa ' + r.block).includes(searchTerm))
  const index = nav.findIndex((n) => n.id === page)
  const go = (tab: Page, f = '') => {
    begin(false)
    setPopup(null)
    setPage(tab)
    setFilter(f)
    navigate((v) => v + 1)
    window.scrollTo({ top: 0, behavior: 'instant' })
  }
  const schedule = (f = '') => go('schedule', f)
  const openExam = (e: Exam) => {
    setId(e.id)
    setPopup('exam')
  }
  const openRoom = (roomId: string) => {
    setId(roomId)
    setPopup('room')
  }
  const stats = (i: number) => {
    setMetric(i)
    setPopup('stats')
  }
  const star = (key: string) =>
    update({
      ...data,
      favs: data.favs.includes(key) ? data.favs.filter((x) => x !== key) : [...data.favs, key],
    })
  const titles = {
    search: 'Tìm kiếm',
    alerts: 'Thông báo',
    settings: 'Cài đặt',
    help: 'Trợ giúp',
    exam: exam?.name || 'Môn thi',
    room: 'Phòng ' + id,
    create: 'Xếp lịch thi',
    stats: ['Môn thi', 'Lượt dự thi', 'Phòng thi', 'Hình thức thi'][metric],
    more: 'Tùy chọn',
  }
  const desc = {
    home:
      batch.name +
      ' · ' +
      shortDate(batch.start) +
      ' – ' +
      shortDate(offset(batch.start, batch.dayCount - 1)),
    schedule: exams.length + ' môn thi trong ' + batch.dayCount + ' ngày',
    rooms: rooms.length + ' phòng tại 6 tòa nhà',
    usage: 'Sức chứa và mức sử dụng phòng thi',
    history: data.batches.length + ' đợt thi trên trình duyệt này',
  }
  function savePrefs(e: FormEvent<HTMLFormElement>) {
    e.preventDefault()
    const vals = new FormData(e.currentTarget)
    update({
      ...data,
      name: String(vals.get('username')).trim() || data.name,
      lessMotion: vals.has('reduce'),
    })
    setPopup(null)
    setToast('Đã cập nhật cài đặt')
  }
  const links = (
    <>
      <button title="Cài đặt" aria-label="Cài đặt" onClick={() => setPopup('settings')}>
        <Settings2 />
        <span>Cài đặt</span>
      </button>
      <button title="Trợ giúp" aria-label="Trợ giúp" onClick={() => setPopup('help')}>
        <CircleHelp />
        <span>Trợ giúp</span>
      </button>
    </>
  )
  const showSearch = () => {
    setQuery('')
    setPopup('search')
  }
  const listExams = (rows: Exam[]) =>
    rows.map((e) => (
      <button className="quick-result" key={e.id} onClick={() => openExam(e)}>
        <BookOpen size={17} />
        <span>
          <b>{e.name}</b>
          <small>
            {e.id} · {e.room} · {times[e.slot]} ngày {shortDate(e.date)}
          </small>
        </span>
        <ChevronRight size={16} />
      </button>
    ))
  const demoLabel = batch.id === 1
  const used = new Set(exams.map((e) => e.room)).size
  return (
    <div className={'shell' + (intro ? ' intro' : '') + (data.lessMotion ? ' no-motion' : '')}>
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
          <button
            className="brand"
            title="ExamDesk · Về tổng quan"
            aria-label="ExamDesk · Về tổng quan"
            onClick={() => go('home')}
          >
            <Mark />
          </button>
          <nav className="rail" aria-label="Điều hướng">
            <div className="tabs-main" style={{ '--tab': index } as CSSProperties}>
              <i className="indicator" />
              {nav.map(({ id, title, icon: Icon }) => (
                <button
                  key={id}
                  title={title}
                  aria-label={title}
                  className={id === page ? 'current' : ''}
                  aria-current={id === page ? 'page' : undefined}
                  onClick={() => go(id)}
                >
                  <Icon />
                  <span>{title}</span>
                </button>
              ))}
            </div>
            <div className="rail-foot">{links}</div>
            <button className="mobile-menu" aria-label="Tùy chọn" onClick={() => setPopup('more')}>
              <Menu />
              <span>Thêm</span>
            </button>
          </nav>
          <button
            className="profile"
            title={data.name + ' · Cài đặt'}
            aria-label="Hồ sơ"
            onClick={() => setPopup('settings')}
          >
            <Avatar />
          </button>
        </aside>
        <main>
          <header>
            <button
              className="mobile-brand"
              title="ExamDesk"
              aria-label="Về tổng quan"
              onClick={() => go('home')}
            >
              <Mark />
            </button>
            <div className="greeting" key={page}>
              <h1>{page === 'home' ? 'Xin chào, ' + data.name + '!' : nav[index].title}</h1>
              <p>{desc[page]}</p>
            </div>
            <div className="header-actions">
              <button className="searchbtn" aria-label="Tìm kiếm" onClick={showSearch}>
                <span>Tìm môn thi, phòng thi...</span>
                <i>
                  <Search />
                </i>
              </button>
              <button
                title="Thông báo"
                aria-label="Thông báo"
                className="round"
                onClick={() => {
                  update({ ...data, read: batch.id })
                  setPopup('alerts')
                }}
              >
                <Bell />
                {data.read !== batch.id && <i />}
              </button>
              <button
                className="main-add dark-btn"
                onClick={() => setPopup('create')}
                aria-label="Xếp lịch"
              >
                <Plus />
                <span>Xếp lịch</span>
              </button>
            </div>
          </header>
          <div className="offline-link">
            <span>Bản thử ngoại tuyến</span>
            <a href="http://127.0.0.1:3000/">
              Mở ExamDesk để nhập môn, tải DIMACS và dùng RL <ArrowUpRight size={14} />
            </a>
          </div>
          <div className="view" key={page + batch.id + filter + revision}>
            {page === 'home' && (
              <Overview {...{ batch, schedule, openRoom, openExam, stats }} goRooms={() => go('rooms')} />
            )}
            {page === 'schedule' && <Schedule batch={batch} filter={filter} open={openExam} />}
            {page === 'rooms' && <Rooms exams={exams} open={openRoom} favs={data.favs} star={star} />}
            {page === 'usage' && <Usage batch={batch} open={openRoom} />}
            {page === 'history' && (
              <History
                batches={data.batches}
                current={batch.id}
                pick={(b) => {
                  update({ ...data, current: b.id })
                  schedule()
                }}
              />
            )}
          </div>
          <footer>
            <span>
              ExamDesk <i /> {demoLabel ? 'Ngoại tuyến · Dữ liệu mẫu' : 'Ngoại tuyến · Lịch thử'}
            </span>
            <button onClick={() => setPopup('help')}>
              Hướng dẫn <ArrowUpRight size={13} />
            </button>
          </footer>
          {failed && (
            <div role="alert" className="fault">
              Trình duyệt không lưu được dữ liệu. Hãy xuất CSV trước khi đóng trang.
            </div>
          )}
        </main>
      </div>
      {toast && (
        <div role="status" className="toast">
          <Check size={17} />
          {toast}
        </div>
      )}
      {popup && (
        <Modal key={popup} title={titles[popup]} close={() => setPopup(null)}>
          {popup === 'create' && (
            <Setup
              batch={batch}
              save={(b) => {
                update({ ...data, current: b.id, batches: [b, ...data.batches] })
                schedule()
                setToast('Đã thêm đợt thi vào lịch sử')
              }}
            />
          )}
          {popup === 'search' && (
            <>
              <label className="find big">
                <Search size={18} />
                <input
                  autoFocus
                  type="search"
                  value={query}
                  onChange={(e) => setQuery(e.target.value)}
                  placeholder="Nhập tên môn, mã lớp, phòng thi…"
                  aria-label="Từ khóa"
                />
              </label>
              <div className="quick-list">
                {matchRooms.length > 0 && (
                  <>
                    <p className="cap">Phòng thi</p>
                    <div className="choices">
                      {matchRooms.slice(0, query ? 18 : 5).map((r) => (
                        <button className="soft-btn" onClick={() => openRoom(r.id)} key={r.id}>
                          {r.id}
                        </button>
                      ))}
                    </div>
                  </>
                )}
                {!!matching.length && (
                  <p className="cap">{query ? 'Kết quả tìm kiếm' : 'Các môn trong đợt'}</p>
                )}
                {listExams(matching.slice(0, query ? matching.length : 5))}
                {!matching.length && !matchRooms.length && (
                  <p className="empty">Không tìm thấy môn hay phòng thi phù hợp.</p>
                )}
              </div>
            </>
          )}
          {popup === 'exam' && exam && (
            <>
              <div className="notice">
                <CalendarDays />
                {dateName(exam.date)} · {times[exam.slot]}
              </div>
              <Details
                items={[
                  ['Mã môn', exam.id],
                  ['Lớp', exam.group],
                  [
                    'Phòng thi',
                    <button className="textlink" onClick={() => openRoom(exam.room)}>
                      {exam.room}
                      <ArrowUpRight size={15} />
                    </button>,
                  ],
                  ['Sĩ số', exam.count + ' sinh viên'],
                  ['Hình thức', forms[exam.form]],
                  ['Thời lượng', exam.minutes + ' phút'],
                ]}
              />
              <div className="dialog-actions">
                <button className="soft-btn" onClick={() => csv([exam], exam.id)}>
                  <Download />
                  CSV
                </button>
                <button className="dark-btn" onClick={() => schedule('date:' + exam.date + ':all')}>
                  Xem lịch cùng ngày
                  <ArrowRight />
                </button>
              </div>
            </>
          )}
          {popup === 'room' && room && (
            <>
              <div className="room-large">
                <CampusArt variant={room.art} />
              </div>
              <div className="room-summary">
                <strong>
                  {room.lab ? 'Phòng máy' : 'Phòng thường'} · {room.seats} chỗ
                </strong>
                <button className="soft-btn" onClick={() => star(room.id)}>
                  <Star fill={data.favs.includes(room.id) ? '#eec15e' : 'none'} />
                  {data.favs.includes(room.id) ? 'Đã lưu' : 'Lưu phòng'}
                </button>
              </div>
              <p className="cap">Lịch thi tại {room.id}</p>
              <div className="quick-list">
                {listExams(occupied(exams, room.id))}
                {!occupied(exams, room.id).length && <p className="empty">Phòng chưa có ca thi.</p>}
              </div>
            </>
          )}
          {popup === 'stats' && (
            <>
              <div className="notice">
                <ChartNoAxesColumn />
                {batch.name}
              </div>
              {metric === 0 ? (
                <Details
                  items={Array.from({ length: batch.dayCount }, (_, i) => {
                    const d = offset(batch.start, i)
                    return [
                      dateName(d),
                      <button className="textlink" onClick={() => schedule('date:' + d + ':all')}>
                        {exams.filter((e) => e.date === d).length} môn
                        <ChevronRight size={14} />
                      </button>,
                    ]
                  })}
                />
              ) : metric === 2 ? (
                <Details
                  items={[
                    ['Phòng được sử dụng', used + ' / ' + rooms.length],
                    ['Phòng máy', rooms.filter((r) => r.lab).length],
                    ['Tòa nhà', '6'],
                    ['Tổng sức chứa', formatNum(rooms.reduce((s, r) => s + r.seats, 0)) + ' chỗ'],
                  ]}
                />
              ) : (
                <Details
                  items={forms.map((f, i) => {
                    const es = exams.filter((e) => e.form === i)
                    return [
                      f,
                      <button className="textlink" onClick={() => schedule('form:' + i)}>
                        {metric === 1 ? formatNum(attendees(es)) + ' lượt' : es.length + ' môn'}
                        <ChevronRight size={14} />
                      </button>,
                    ]
                  })}
                />
              )}
              <div className="dialog-actions">
                <button className="dark-btn" onClick={() => go(metric === 2 ? 'usage' : 'schedule')}>
                  {metric === 2 ? 'Thống kê phòng' : 'Xem lịch thi'}
                  <ArrowRight />
                </button>
              </div>
            </>
          )}
          {popup === 'settings' && (
            <form className="setup" onSubmit={savePrefs}>
              <label>
                Tên hiển thị
                <input name="username" defaultValue={data.name} maxLength={28} required />
              </label>
              <label className="check">
                <input type="checkbox" name="reduce" defaultChecked={data.lessMotion} />
                Giảm hiệu ứng chuyển động
              </label>
              <p className="hint">
                Tên hiển thị, phòng đã lưu và các đợt thi được lưu cục bộ trong trình duyệt này.
              </p>
              <div className="dialog-actions">
                <button className="dark-btn">Lưu cài đặt</button>
              </div>
            </form>
          )}
          {popup === 'alerts' && (
            <>
              <div className="notice">
                <BellRing />
                Hoạt động gần đây
              </div>
              {data.batches.slice(0, 5).map((b) => (
                <button key={b.id} className="quick-result" onClick={() => go('history')}>
                  <CalendarDays size={17} />
                  <span>
                    <b>{b.name}</b>
                    <small>
                      {b.exams.length} môn đã có lịch · {shortDate(b.made)}
                    </small>
                  </span>
                  <ChevronRight size={16} />
                </button>
              ))}
            </>
          )}
          {popup === 'more' && <div className="mobile-links">{links}</div>}
          {popup === 'help' && (
            <div className="help">
              <p>
                <b>Xem lịch.</b> Bấm cột ngày thi hoặc một phần biểu đồ vòng để mở danh sách tương ứng. Dùng
                Ctrl + K để tìm nhanh môn, lớp và phòng.
              </p>
              <p>
                <b>Xếp lịch thử.</b> Dùng danh sách hiện tại hoặc chọn tệp CSV theo mẫu. Mỗi mã lớp đại diện
                cho một nhóm sinh viên. Bản thử kiểm tra trùng lớp, trùng phòng, sức chứa và phòng máy.
              </p>
              <p>
                <b>Lưu và xuất.</b> Mở Lịch sử để chọn lại đợt cũ. Trong Lịch thi, nút Xuất CSV tải các dòng
                đang hiển thị.
              </p>
              <p className="hint">
                Bạn đang mở tệp ngoại tuyến. Chạy hệ thống theo hướng dẫn ở thư mục gốc rồi mở{' '}
                <a href="http://127.0.0.1:3000/">bản kết nối máy chủ</a> để kiểm tra đăng ký từng sinh viên
                và số giám thị. Chỉ dùng dữ liệu mẫu ở chế độ này.
              </p>
              <button
                className="soft-btn"
                onClick={() => {
                  setPopup(null)
                  go('home')
                  if (!data.lessMotion && !matchMedia('(prefers-reduced-motion:reduce)').matches)
                    begin(true)
                }}
              >
                Về tổng quan
              </button>
            </div>
          )}
        </Modal>
      )}
    </div>
  )
}
