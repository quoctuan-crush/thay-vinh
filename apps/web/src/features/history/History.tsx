import { ArrowUpRight, CalendarDays, Check, Download } from 'lucide-react'
import { offset, fullDate, csv } from '../../shared/exams'
import type { Batch } from '../../shared/exams'
export function History({
  batches,
  current,
  pick,
}: {
  batches: Batch[]
  current: number
  pick: (b: Batch) => void
}) {
  return (
    <div className="history">
      {batches.map((b, i) => (
        <div key={b.id} className="paper enter" style={{ animationDelay: i * 45 + 'ms' }}>
          <div className="hist-icon">
            <CalendarDays />
          </div>
          <div>
            <h2>{b.name}</h2>
            <p>
              {fullDate(b.start)} – {fullDate(offset(b.start, b.dayCount - 1))} · {b.exams.length} môn · Tạo
              ngày {fullDate(b.made)}
            </p>
          </div>
          <div className="actions">
            {current === b.id ? (
              <span className="active-tag">
                <Check size={15} />
                Đang dùng
              </span>
            ) : null}
            <button className="soft-btn" onClick={() => csv(b.exams)}>
              <Download />
              CSV
            </button>
            <button className="dark-btn" onClick={() => pick(b)}>
              {current === b.id ? 'Mở lịch' : 'Dùng lịch này'}
              <ArrowUpRight />
            </button>
          </div>
        </div>
      ))}
    </div>
  )
}
