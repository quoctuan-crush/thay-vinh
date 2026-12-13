import { useEffect, useState } from 'react'
import type { CSSProperties } from 'react'
import {
  CalendarDays,
  Ellipsis,
  ArrowUpRight,
  Users,
  Building2,
  BookOpen,
  ChevronDown,
  Clock3,
  MapPin,
  ChevronRight,
} from 'lucide-react'
import {
  attendees,
  day,
  daysLong,
  formatNum,
  morning,
  displayTime,
  examDate,
  categoryNames,
  allocations,
  hues,
  offset,
  rooms as demoRooms,
  shortDate,
  times,
  weekdays,
} from '../../shared/exams'
import type { Exam, Batch } from '../../shared/exams'
import CampusArt from '../rooms/CampusArt'

type Props = {
  batch: Batch
  openExam: (e: Exam) => void
  openRoom: (id: string) => void
  schedule: (filter?: string) => void
  goRooms: () => void
  stats: (n: number) => void
}
const ease = (i: number) => ({ '--i': i }) as CSSProperties
function Count({ n }: { n: number }) {
  const [value, setValue] = useState(n)
  useEffect(() => {
    if (matchMedia('(prefers-reduced-motion:reduce)').matches) {
      setValue(n)
      return
    }
    let frame = 0
    const t = performance.now() + (document.querySelector('.intro') ? 825 : 0)
    function tick() {
      const p = Math.max(0, Math.min(1, (performance.now() - t) / 660))
      setValue(Math.round(n * (1 - (1 - p) ** 3)))
      if (p < 1) frame = requestAnimationFrame(tick)
    }
    tick()
    return () => cancelAnimationFrame(frame)
  }, [n])
  return <>{formatNum(value)}</>
}
function Distribution({ batch, schedule }: Pick<Props, 'batch' | 'schedule'>) {
  const [shift, setShift] = useState('all')
  const [hover, setHover] = useState<number | null>(null)
  const [page, setPage] = useState(0)
  const bySlot = batch.dayCount === 1 && batch.liveSlots?.length ? batch.liveSlots : undefined
  const n = bySlot?.length ?? Math.min(7, batch.dayCount - page * 7)
  const items = Array.from({ length: n }, (_, i) => {
    const date = bySlot?.[i]?.date ?? examDate(batch, page * 7 + i)
    const exams = batch.exams.filter(
      (e) =>
        e.date === date &&
        (!bySlot || e.group === bySlot[i].slotId) &&
        (shift === 'all' || (shift === 'am' ? morning(e) : !morning(e))),
    )
    return { date, exams, cnt: exams.length, w: day(date).getDay() }
  })
  const max = Math.max(...items.map((x) => x.cnt))
  const ticks = bySlot && max < 3 ? max + 1 : 4
  const top = Math.max(ticks, Math.ceil((max + 1) / ticks) * ticks)
  const active = hover != null && items[hover] ? hover : items.findIndex((x) => x.cnt === max)
  const total = items.reduce((sum, d) => sum + d.cnt, 0)
  return (
    <section className="paper graph enter" style={ease(3)}>
      <div className="card-title">
        <div>
          <h2>{bySlot ? 'Môn thi theo ca' : 'Phân bố lịch thi'}</h2>
          <p>
            {total} môn thi · {shortDate(items[0].date)}
            {!bySlot && ' – ' + shortDate(items[n - 1].date)}
          </p>
        </div>
        {bySlot ? (
          <button className="textlink" onClick={() => schedule()}>
            Xem lịch <ArrowUpRight size={15} />
          </button>
        ) : (
          <div className="controls">
            {batch.dayCount > 7 && (
              <button
                className="selectbox swap"
                onClick={() => setPage((page + 1) % Math.ceil(batch.dayCount / 7))}
              >
                Tuần {page + 1}
                <ChevronRight size={14} />
              </button>
            )}
            <label className="selectbox">
              <CalendarDays size={15} />
              <select
                aria-label="Lọc lịch theo buổi"
                value={shift}
                onChange={(e) => setShift(e.target.value)}
              >
                <option value="all">Cả ngày</option>
                <option value="am">Buổi sáng</option>
                <option value="pm">Buổi chiều</option>
              </select>
              <ChevronDown size={15} />
            </label>
          </div>
        )}
      </div>
      <div className="plot">
        <div className="gridlines">
          {Array.from({ length: ticks + 1 }, (_, i) => ticks - i).map((k) => (
            <span key={k} style={{ top: ((ticks - k) * 100) / ticks + '%' }}>
              <i>{(top * k) / ticks}</i>
            </span>
          ))}
        </div>
        <div className="bars" onMouseLeave={() => setHover(null)}>
          {items.map(({ date, w, cnt, exams }, i) => {
            const show = i === active
            const title = bySlot
              ? bySlot[i].time + ' · ' + bySlot[i].slotId
              : daysLong[w] + ', ' + shortDate(date)
            return (
              <button
                key={bySlot?.[i].slotId ?? date}
                className={'column' + (show ? ' highlight' : '')}
                aria-label={title + ' · ' + cnt + ' môn. Xem lịch'}
                onMouseEnter={() => setHover(i)}
                onFocus={() => setHover(i)}
                onBlur={() => setHover(null)}
                onClick={() =>
                  schedule(
                    bySlot ? 'clock:' + bySlot[i].time.replace(':', '.') : 'date:' + date + ':' + shift,
                  )
                }
              >
                <span className="pillar" style={{ height: Math.max(1.2, (100 * cnt) / top) + '%' }}>
                  <span className="bar" style={{ '--b': i } as CSSProperties} />
                  {show && (
                    <span className={'pop ' + (i === 0 ? 'first' : i === n - 1 ? 'last' : '')}>
                      <strong>
                        <i />
                        {cnt} môn thi
                      </strong>
                      <small>
                        {bySlot?.[i].slotId ?? shortDate(date)} · {formatNum(attendees(exams))} lượt
                      </small>
                    </span>
                  )}
                </span>
                <span className="weekday">{bySlot?.[i].time ?? weekdays[w]}</span>
              </button>
            )
          })}
        </div>
      </div>
    </section>
  )
}
function Donut({ batch, schedule, stats }: Pick<Props, 'batch' | 'schedule' | 'stats'>) {
  const [active, focus] = useState(-1)
  const total = batch.exams.length
  const forms = categoryNames(batch)
  const segments = forms.map((_, i) => batch.exams.filter((e) => e.form === i).length)
  let prev = 0
  return (
    <section className="paper donut-card enter" style={ease(4)}>
      <div className="card-title">
        <h2>{batch.runId ? 'Số phòng mỗi môn' : 'Hình thức thi'}</h2>
        <button className="textlink" onClick={() => stats(3)}>
          Chi tiết <ArrowUpRight size={15} />
        </button>
      </div>
      <div className="donut-content" onMouseLeave={() => focus(-1)}>
        <div className="donut">
          <svg viewBox="0 0 200 200" className="pie" aria-hidden="true">
            {[0, 3, 2, 1].map((i, j) => {
              const frac = (segments[i] / total) * 100,
                start = prev
              prev += frac
              const gap = frac === 100 ? 0 : Math.min(1.15, frac * 0.35)
              const angle = ((start + frac / 2) * Math.PI) / 50 - Math.PI / 2
              const d = active === i ? 5 : 0
              return (
                <g
                  key={i}
                  style={{
                    transform: 'translate(' + Math.cos(angle) * d + 'px,' + Math.sin(angle) * d + 'px)',
                    opacity: active === -1 || active === i ? 1 : 0.55,
                  }}
                >
                  <circle
                    r="76"
                    cx="100"
                    cy="100"
                    fill="none"
                    stroke={hues[i]}
                    strokeWidth="33"
                    pathLength={100}
                    transform="rotate(-90 100 100)"
                    strokeDasharray={frac - gap + ' ' + (100 + gap - frac)}
                    strokeDashoffset={-start - gap / 2}
                    onMouseEnter={() => focus(i)}
                    onClick={() => schedule('form:' + i)}
                    style={ease(j)}
                  />
                </g>
              )
            })}
          </svg>
          <div className="center-value">
            <b>{active < 0 ? <Count n={total} /> : segments[active]}</b>
            <span>{active < 0 ? 'Môn thi' : Math.round((segments[active] / total) * 100) + '%'}</span>
          </div>
        </div>
        <div className="legend">
          {forms.map((f, i) => (
            <button
              key={f}
              onFocus={() => focus(i)}
              onBlur={() => focus(-1)}
              onMouseEnter={() => focus(i)}
              onClick={() => schedule('form:' + i)}
            >
              <i style={{ background: hues[i] }} />
              {f}
              <b>{segments[i]}</b>
            </button>
          ))}
        </div>
      </div>
    </section>
  )
}

export default function Overview({ batch, schedule, goRooms, openRoom, openExam, stats }: Props) {
  const exams = batch.exams
  const rooms = batch.liveRooms ?? demoRooms
  const now = Date.now()
  const upcoming = exams.filter((e) => Date.parse(e.date + 'T' + displayTime(e) + ':00+07:00') >= now)
  const preview = upcoming.length ? upcoming.slice(0, 3) : exams.slice(-3)
  const allocated = new Set(exams.flatMap((e) => allocations(e).map((r) => r.roomId))).size
  const metrics = [
    {
      icon: BookOpen,
      label: 'Môn thi',
      value: exams.length,
      badge: batch.runId ? new Set(exams.map((e) => e.group)).size + ' ca thi' : batch.dayCount + ' ngày',
      note: batch.runId ? 'trong ' + new Set(exams.map((e) => e.date)).size + ' ngày' : 'trong đợt này',
    },
    {
      icon: Users,
      label: 'Lượt dự thi',
      value: attendees(exams),
      badge: Math.round(attendees(exams) / exams.length) + ' lượt',
      note: 'mỗi môn (TB)',
    },
    {
      icon: Building2,
      label: batch.runId ? 'Phòng đã dùng' : 'Phòng thi',
      value: allocated,
      badge: Math.round((allocated / Math.max(1, rooms.length)) * 100) + '%',
      note: batch.runId ? 'trên ' + rooms.length + ' phòng' : 'số phòng đã dùng',
    },
  ]
  return (
    <div className="overview">
      {metrics.map(({ label, icon: Icon, value, badge, note }, i) => (
        <button
          className={'paper metric enter tint' + i}
          style={ease(i)}
          key={label}
          onClick={() => stats(i)}
          aria-label={'Chi tiết ' + label.toLowerCase()}
        >
          <span className="stat-heading">
            <span className="iconbox">
              <Icon size={20} />
            </span>
            {label}
            <span className="dots">
              {batch.runId ? <ArrowUpRight size={16} /> : <Ellipsis size={18} />}
            </span>
          </span>
          <span className="stat-value">
            <b>
              <Count n={value} />
            </b>
            <span className="stat-badge">{badge}</span>
            <span className="stat-note">{note}</span>
          </span>
        </button>
      ))}
      <Distribution key={batch.runId} batch={batch} schedule={schedule} />
      <Donut batch={batch} schedule={schedule} stats={stats} />
      <div className="bottom-row">
        <section className="paper upcoming enter" style={ease(5)}>
          <div className="card-title">
            <h2>{upcoming.length ? 'Lịch thi sắp tới' : 'Lịch thi đã qua'}</h2>
            <button className="textlink" onClick={() => schedule()}>
              Xem tất cả <ArrowUpRight size={15} />
            </button>
          </div>
          <div className="up-list">
            {preview.map((e) => (
              <button key={e.id} onClick={() => openExam(e)} className="exam">
                <span className="date-icon">
                  <b>{e.date.slice(8)}</b>
                  <small>Thg {Number(e.date.slice(5, 7))}</small>
                </span>
                <span className="exam-info">
                  <strong>{e.name}</strong>
                  <small>
                    {e.id} · {e.group}
                  </small>
                </span>
                <span className="inline">
                  <Clock3 />
                  {displayTime(e)}
                </span>
                <span className="inline place">
                  <MapPin />
                  {e.allocations?.length && e.allocations.length > 1
                    ? e.allocations.length + ' phòng'
                    : e.room}
                </span>
                <ChevronRight className="faded" size={16} />
              </button>
            ))}
          </div>
        </section>
        <section className="paper room-sample enter" style={ease(6)}>
          <div className="card-title">
            <h2>Phòng thi</h2>
            <button className="textlink" onClick={goRooms}>
              Xem tất cả <ArrowUpRight size={15} />
            </button>
          </div>
          <div className="quick-rooms">
            {(batch.liveRooms ? rooms.slice(0, 3) : [rooms[0], rooms[3], rooms[6]]).map((r) => (
              <button key={r.id} onClick={() => openRoom(r.id)}>
                <span className="art">
                  <CampusArt variant={r.art} />
                </span>
                <strong>{r.id}</strong>
                <small>{r.seats} chỗ ngồi</small>
              </button>
            ))}
          </div>
        </section>
      </div>
    </div>
  )
}
