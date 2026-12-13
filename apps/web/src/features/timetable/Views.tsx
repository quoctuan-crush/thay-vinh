import { useState } from 'react'
import { ArrowUpRight, CalendarDays, ChevronDown, Clock3, Download, List, Search } from 'lucide-react'
import {
  day,
  shortDate,
  weekdays,
  normalize,
  daysLong,
  examDate,
  morning,
  displayTime,
  categoryNames,
  hues,
  csv,
  fullDate,
  attendees,
  formatNum,
} from '../../shared/exams'
import type { Batch, Exam } from '../../shared/exams'
import './calendar.css'

type Sitting = { time: string; code: string; exams: Exam[] }

// A day can have multiple start times in the same half-day, and simultaneous courses.
// Use the actual slot IDs from the chosen run instead of assuming fixed school hours.
function Calendar({ rows, shift, open }: { rows: Exam[]; shift: string; open: (e: Exam) => void }) {
  const days = new Map<string, { am: Map<string, Sitting>; pm: Map<string, Sitting> }>()
  for (const exam of rows) {
    const date = days.get(exam.date) ?? { am: new Map<string, Sitting>(), pm: new Map<string, Sitting>() }
    const slots = morning(exam) ? date.am : date.pm
    const slot = slots.get(exam.group) ?? { time: displayTime(exam), code: exam.group, exams: [] }
    slot.exams.push(exam)
    slots.set(exam.group, slot)
    days.set(exam.date, date)
  }
  const periods = (['am', 'pm'] as const).filter((p) => shift === 'all' || shift === p)
  const heading = { am: 'Buổi sáng', pm: 'Buổi chiều' }
  return (
    <div className={'exam-calendar' + (periods.length === 1 ? ' one-period' : '')}>
      <div className="calendar-head" aria-hidden="true">
        <span>Ngày thi</span>
        {periods.map((p) => (
          <span key={p}>{heading[p]}</span>
        ))}
      </div>
      {[...days].map(([date, slots]) => (
        <section key={date} className="calendar-day">
          <h3>
            {daysLong[day(date).getDay()]}
            <time dateTime={date}>{fullDate(date)}</time>
          </h3>
          {periods.map((p) => (
            <div key={p} className="calendar-period" aria-label={heading[p]} role="group">
              {slots[p].size === 0 && <span className="calendar-blank">—</span>}
              {[...slots[p].values()].map((slot) => (
                <div className="calendar-slot" key={slot.code}>
                  <div className="calendar-time">
                    <Clock3 size={15} />
                    <time>{slot.time}</time>
                    <span>{slot.code}</span>
                  </div>
                  {slot.exams.map((e) => (
                    <button
                      key={e.id}
                      className="calendar-subject"
                      onClick={() => open(e)}
                      aria-label={[
                        e.name,
                        e.id,
                        fullDate(date),
                        slot.time,
                        slot.code,
                        e.room,
                        e.count + ' sinh viên',
                      ].join(', ')}
                    >
                      <span>
                        <strong>{e.name}</strong>
                        <small>
                          {e.id} · {formatNum(e.count)} sinh viên
                        </small>
                      </span>
                      <span className="calendar-room" title={e.room}>
                        {e.room}
                      </span>
                      <ArrowUpRight size={15} />
                    </button>
                  ))}
                </div>
              ))}
            </div>
          ))}
        </section>
      ))}
    </div>
  )
}

export function Schedule({
  batch,
  filter,
  open,
  extra,
}: {
  batch: Batch
  filter: string
  extra?: React.ReactNode
  open: (e: Exam) => void
}) {
  const forms = categoryNames(batch)
  const [tag, v, w] = filter.split(':')
  const [date, setDate] = useState(tag === 'date' ? v : '')
  const [form, setForm] = useState(tag === 'form' ? v : '')
  const [shift, setShift] = useState(w || 'all')
  const [query, setQuery] = useState(tag === 'clock' ? v.replace('.', ':') : '')
  const [calendar, setCalendar] = useState(false)
  const search = normalize(query)
  const dates = Array.from({ length: batch.dayCount }, (_, i) => examDate(batch, i))
  const rows = batch.exams.filter(
    (e) =>
      (!date || e.date === date) &&
      (!form || String(e.form) === form) &&
      (shift === 'all' || (shift === 'am' ? morning(e) : !morning(e))) &&
      (!search ||
        normalize(
          [e.name, e.id, e.group, e.room, e.lecturer, batch.runId ? displayTime(e) : ''].join(' '),
        ).includes(search)),
  )
  const clear = () => {
    setDate('')
    setForm('')
    setShift('all')
    setQuery('')
  }
  return (
    <section className="paper table-card enter">
      <div className="card-title">
        <div>
          <h2>{batch.name}</h2>
          <p aria-live="polite">
            {rows.length}
            {batch.runId && rows.length !== batch.exams.length ? '/' + batch.exams.length : ''} môn ·{' '}
            {formatNum(attendees(rows))} lượt dự thi
          </p>
        </div>
        {extra ?? (
          <button className="dark-btn" disabled={!rows.length} onClick={() => csv(rows)}>
            <Download />
            Xuất CSV
          </button>
        )}
      </div>
      <div className="days-strip">
        <button onClick={() => setDate('')} className={!date ? 'on' : ''} aria-pressed={!date}>
          Tất cả
        </button>
        {dates.map((d) => (
          <button
            key={d}
            className={date === d ? 'on' : ''}
            aria-pressed={date === d}
            onClick={() => setDate(d)}
          >
            <small>{weekdays[day(d).getDay()]}</small>
            <strong>{shortDate(d)}</strong>
          </button>
        ))}
      </div>
      <div className="tools-row filters">
        <label className="find">
          <Search size={16} />
          <input
            aria-label="Tìm trong lịch"
            placeholder="Môn, ca hoặc phòng"
            type="search"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
          />
        </label>
        <label className="selectbox">
          <select
            aria-label={batch.runId ? 'Số phòng' : 'Hình thức thi'}
            value={form}
            onChange={(e) => setForm(e.target.value)}
          >
            <option value="">{batch.runId ? 'Mọi số phòng' : 'Mọi hình thức'}</option>
            {forms.map((s, i) => (
              <option value={i} key={s}>
                {s}
              </option>
            ))}
          </select>
          <ChevronDown size={14} />
        </label>
        <label className="selectbox">
          <select aria-label="Lọc buổi thi" value={shift} onChange={(e) => setShift(e.target.value)}>
            <option value="all">Cả ngày</option>
            <option value="am">Buổi sáng</option>
            <option value="pm">Buổi chiều</option>
          </select>
          <ChevronDown size={14} />
        </label>
        {(date || form || query || shift !== 'all') && (
          <button className="textlink" onClick={clear}>
            Bỏ lọc
          </button>
        )}
        {batch.runId && (
          <div className="calendar-switch" role="group" aria-label="Kiểu hiển thị lịch">
            <button aria-pressed={!calendar} onClick={() => setCalendar(false)}>
              <List size={16} /> Danh sách
            </button>
            <button aria-pressed={calendar} onClick={() => setCalendar(true)}>
              <CalendarDays size={16} /> Theo ca
            </button>
          </div>
        )}
      </div>
      {batch.runId && calendar ? (
        rows.length > 0 && <Calendar rows={rows} shift={shift} open={open} />
      ) : (
        <div className="exam-table">
          <div className="line heading">
            <span>Môn thi</span>
            <span>Ngày thi</span>
            <span>Giờ thi</span>
            <span>Phòng</span>
            <span>Sĩ số</span>
            <span>{batch.runId ? 'Số phòng' : 'Hình thức'}</span>
            <span />
          </div>
          {rows.map((e) => (
            <button className="line" key={e.id} onClick={() => open(e)}>
              <span className="exam-info">
                <strong>{e.name}</strong>
                <small>
                  {e.id} · {e.group}
                  {e.lecturer ? ' · ' + e.lecturer : ''}
                </small>
              </span>
              <span>{fullDate(e.date)}</span>
              <span>{displayTime(e)}</span>
              <span className="room-code" title={e.room}>
                {e.allocations && e.allocations.length > 1
                  ? e.allocations[0].roomId + ' +' + (e.allocations.length - 1)
                  : e.room}
              </span>
              <span>{e.count}</span>
              <span className="form-label">
                <i style={{ background: hues[e.form] }} />
                {forms[e.form]}
              </span>
              <ArrowUpRight size={15} />
            </button>
          ))}
        </div>
      )}
      {!rows.length && (
        <p className="empty">
          Không có môn thi phù hợp.{' '}
          <button onClick={clear} className="textlink">
            Xem toàn bộ lịch
          </button>
        </p>
      )}
    </section>
  )
}
