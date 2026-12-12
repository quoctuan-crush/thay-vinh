import { ArrowUpRight } from 'lucide-react'
import { attendees, formatNum, rooms, occupied } from '../../shared/exams'
import type { Batch } from '../../shared/exams'
export function Usage({ batch, open }: { batch: Batch; open: (id: string) => void }) {
  const total = batch.exams.length
  const blocks = ['A', 'B', 'C', 'D', 'E', 'F'].map((id, i) => {
    const records = batch.exams.filter((e) => e.room.startsWith(id))
    return {
      id,
      records,
      fill: records.length / total,
      color: ['#508267', '#9baec5', '#b4a6c9', '#dfc897', '#acc8b1', '#ceab99'][i],
    }
  })
  return (
    <>
      <section className="paper tools enter">
        <div className="card-title">
          <div>
            <h2>Phân bổ ca thi theo tòa</h2>
            <p>
              {formatNum(attendees(batch.exams))} lượt dự thi tại{' '}
              {new Set(batch.exams.map((e) => e.room)).size} phòng
            </p>
          </div>
          <strong>{total} ca thi</strong>
        </div>
        <div className="split">
          {blocks.map((b) => (
            <span key={b.id} style={{ background: b.color, width: b.fill * 100 + '%' }} />
          ))}
        </div>
        <div className="block-legend">
          {blocks.map((b) => (
            <span key={b.id} className="form-label">
              <i style={{ background: b.color }} />
              Tòa {b.id} · {b.records.length} ca
            </span>
          ))}
        </div>
      </section>
      <div className="usage-grid">
        {blocks.map((b, i) => (
          <article key={b.id} className="paper enter" style={{ animationDelay: i * 52 + 'ms' }}>
            <div className="card-title">
              <div>
                <h2>Tòa {b.id}</h2>
                <p>{formatNum(attendees(b.records))} lượt dự thi</p>
              </div>
              <b>{Math.round(b.fill * 100)}%</b>
            </div>
            {rooms
              .filter((r) => r.block === b.id)
              .map((r) => {
                const exams = occupied(b.records, r.id)
                const utilisation = exams.length
                  ? Math.round((attendees(exams) / (r.seats * exams.length)) * 100)
                  : 0
                return (
                  <button key={r.id} onClick={() => open(r.id)}>
                    <b>{r.id}</b>
                    <span>
                      <i style={{ background: b.color, width: utilisation + '%' }} />
                    </span>
                    {utilisation}%<ArrowUpRight size={14} />
                  </button>
                )
              })}
          </article>
        ))}
      </div>
      <p className="footnote">
        Tỉ lệ từng tòa tính theo số ca thi. Thanh ngang thể hiện tỉ lệ ghế đã xếp trong các ca sử dụng
        phòng.
      </p>
    </>
  )
}
