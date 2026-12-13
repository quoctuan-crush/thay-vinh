import { useState } from 'react'
import { ArrowUpRight, Download, Search, ChevronDown } from 'lucide-react'
import {
  day,
  shortDate,
  weekdays,
  offset,
  normalize,
  times,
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
  const [query, setQuery] = useState('')
  const dates = Array.from({ length: batch.dayCount }, (_, i) => examDate(batch, i))
  const rows = batch.exams.filter(
    (e) =>
      (!date || e.date === date) &&
      (!form || String(e.form) === form) &&
      (shift === 'all' || (shift === 'am' ? morning(e) : !morning(e))) &&
      normalize([e.name, e.id, e.group, e.room].join(' ')).includes(normalize(query)),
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
          <p>
            {rows.length} môn · {formatNum(attendees(rows))} lượt dự thi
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
        <button onClick={() => setDate('')} className={!date ? 'on' : ''}>
          Tất cả
        </button>
        {dates.map((d) => (
          <button key={d} className={date === d ? 'on' : ''} onClick={() => setDate(d)}>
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
      </div>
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
