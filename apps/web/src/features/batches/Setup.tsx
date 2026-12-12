import { useState } from 'react'
import { ArrowRight, Check, FileUp, CalendarDays } from 'lucide-react'
import {
  arrange,
  attendees,
  forms,
  formatNum,
  fullDate,
  localISO,
  normalize,
  offset,
  shortDate,
  times,
} from '../../shared/exams'
import type { Batch, Exam } from '../../shared/exams'

const example =
  'ma_mon,ten_mon,lop,si_so,hinh_thuc,so_phut\r\nMA101,Toán cao cấp,CNTT01,60,Tự luận,90\r\nIT302,Lập trình Web,CNTT01,60,Thực hành,90\r\nEN204,Tiếng Anh,QTKD01,50,Trắc nghiệm,60'
function readClassList(raw: string): Exam[] {
  const lines = raw
    .replace(/^\uFEFF/, '')
    .trim()
    .split(/\r?\n/)
  const delimiter = lines[0].includes(';') ? ';' : ','
  const split = (line: string) => {
    let part = '',
      inside = false
    const out: string[] = []
    for (let i = 0; i < line.length; i++) {
      const c = line[i]
      if (c === '"') {
        if (inside && line[i + 1] === '"') {
          part += '"'
          i++
        } else inside = !inside
      } else if (c === delimiter && !inside) {
        out.push(part.trim())
        part = ''
      } else part += c
    }
    if (inside) throw Error('Có dấu ngoặc kép chưa đóng trong CSV.')
    return [...out, part.trim()]
  }
  if (split(lines[0]).join(',') !== example.split('\r')[0])
    throw Error('Tên cột chưa đúng. Tải tệp mẫu để xem định dạng CSV.')
  if (lines.length < 2 || lines.length > 301) throw Error('Tệp cần từ 1 đến 300 dòng môn thi.')
  const codes = new Set<string>()
  return lines.slice(1).map((line, i) => {
    const fields = split(line)
    const [id0, name, g, size, type, minutes] = fields
    const id = id0.toUpperCase()
    const form = forms.findIndex((f) => normalize(f) === normalize(type ?? ''))
    const valid = (v: string) => /^[\p{L}0-9][\p{L}0-9 _.\/-]{0,20}$/u.test(v)
    if (
      fields.length !== 6 ||
      !valid(id) ||
      !valid(g) ||
      !name ||
      name.length > 90 ||
      /^[=+@-]/.test(name) ||
      form < 0 ||
      !/^\d+$/.test(size) ||
      Number(size) < 1 ||
      Number(size) > (form === 2 ? 100 : 120) ||
      !/^\d+$/.test(minutes) ||
      Number(minutes) < 15 ||
      Number(minutes) > 120
    )
      throw Error('Dòng ' + (i + 2) + ' chưa hợp lệ. Kiểm tra mã, lớp, sĩ số, hình thức và số phút.')
    if (codes.has(id)) throw Error('Dòng ' + (i + 2) + ' trùng mã môn ' + id + '.')
    codes.add(id)
    return {
      id,
      name,
      group: g.toUpperCase(),
      count: Number(size),
      form,
      minutes: Number(minutes),
      date: '',
      room: '',
      slot: 0,
    }
  })
}
export default function Setup({ batch, save }: { batch: Batch; save: (b: Batch) => void }) {
  const [name, setName] = useState('Đợt thi ' + shortDate(batch.start))
  const [date, setDate] = useState(batch.start)
  const [days, setDays] = useState(7)
  const [slots, setSlots] = useState(4)
  const [error, report] = useState('')
  const [input, setInput] = useState<Exam[] | null>(batch.exams)
  const [file, setFile] = useState('')
  const [reading, setReading] = useState(false)
  const [draft, setDraft] = useState<Batch | null>(null)
  async function upload(f: File) {
    report('')
    setInput(null)
    setFile(f.name)
    setReading(true)
    try {
      if (f.size > 500000) throw Error('Tệp vượt 500 KB. Hãy dùng tệp mẫu và tối đa 300 môn.')
      setInput(readClassList(await f.text()))
    } catch (e) {
      report((e as Error).message)
    } finally {
      setReading(false)
    }
  }
  function compute() {
    if (!input || !name.trim() || !date) {
      report('Hãy điền đủ tên đợt, ngày và nguồn dữ liệu.')
      return
    }
    try {
      const result = arrange(input, date, days, slots)
      setDraft({
        name: name.trim(),
        start: date,
        dayCount: days,
        slots,
        exams: result,
        made: localISO(new Date()),
        id: Date.now(),
      })
    } catch (e) {
      report((e as Error).message)
    }
  }
  if (draft)
    return (
      <>
        <div className="notice success">
          <Check />
          {draft.exams.length} môn đã có phòng và ca thi, không trùng phòng hoặc lớp trong cùng ca.
        </div>
        <div className="summary">
          <b>{draft.name}</b>
          <p>
            {fullDate(date)} – {fullDate(offset(date, days - 1))} · {formatNum(attendees(draft.exams))} lượt
            dự thi
          </p>
        </div>
        <div className="draft">
          {draft.exams.map((e) => (
            <div key={e.id}>
              <b>{e.name}</b>
              <span>
                {shortDate(e.date)} · {times[e.slot]} · {e.room}
              </span>
            </div>
          ))}
        </div>
        <div className="dialog-actions">
          <button className="soft-btn" onClick={() => setDraft(null)}>
            Chỉnh lại
          </button>
          <button className="dark-btn" onClick={() => save(draft)}>
            Lưu và xem lịch
            <ArrowRight />
          </button>
        </div>
      </>
    )
  return (
    <form
      className="setup"
      onSubmit={(e) => {
        e.preventDefault()
        compute()
      }}
    >
      <label>
        Tên đợt thi
        <input type="text" value={name} onChange={(e) => setName(e.target.value)} required maxLength={60} />
      </label>
      <div className="input-row">
        <label>
          Ngày bắt đầu
          <input
            type="date"
            value={date}
            required
            min="2000-01-01"
            max="2099-12-15"
            onChange={(e) => setDate(e.target.value)}
          />
        </label>
        <label>
          Số ngày
          <select value={days} onChange={(e) => setDays(+e.target.value)}>
            {Array.from({ length: 14 }, (_, i) => (
              <option value={i + 1} key={i}>
                {i + 1} ngày
              </option>
            ))}
          </select>
        </label>
        <label>
          Ca mỗi ngày
          <select value={slots} onChange={(e) => setSlots(+e.target.value)}>
            {[2, 3, 4].map((s) => (
              <option key={s} value={s}>
                {s} ca
              </option>
            ))}
          </select>
        </label>
      </div>
      <div className="notice">
        <CalendarDays />
        Giờ bắt đầu từng ca · {times.slice(0, slots).join(' / ')}
      </div>
      <div className="source">
        <strong>{file || 'Danh sách môn hiện tại'}</strong>
        <p>
          {input
            ? input.length + ' môn · ' + formatNum(attendees(input)) + ' lượt dự thi'
            : reading
              ? 'Đang đọc tệp…'
              : 'Kiểm tra tệp trước khi xếp lịch.'}
        </p>
        <div className="actions">
          <label className="soft-btn">
            <FileUp />
            Chọn CSV
            <input
              className="file-field"
              type="file"
              accept=".csv,text/csv"
              disabled={reading}
              onChange={(e) => {
                const f = e.target.files?.[0]
                if (f) upload(f)
                e.target.value = ''
              }}
            />
          </label>
          <a
            download="mau-mon-thi.csv"
            href={'data:text/csv;charset=utf-8,' + encodeURIComponent('\uFEFF' + example)}
          >
            Tải tệp mẫu
          </a>
          {file && (
            <button
              type="button"
              className="textlink"
              disabled={reading}
              onClick={() => {
                setFile('')
                setInput(batch.exams)
                report('')
              }}
            >
              Dùng lại danh sách cũ
            </button>
          )}
        </div>
      </div>
      <p className="hint">
        Bản thử xếp theo lớp, sức chứa và phòng máy. Dùng một mã riêng cho mỗi môn. Sĩ số tối đa 120, thực
        hành tối đa 100. Thời lượng từ 15 đến 120 phút.
      </p>
      {error && (
        <p className="fault" role="alert">
          {error}
        </p>
      )}
      <div className="dialog-actions">
        <button type="submit" disabled={!input || reading} className="dark-btn">
          Xếp lịch thử
          <ArrowRight />
        </button>
      </div>
    </form>
  )
}
