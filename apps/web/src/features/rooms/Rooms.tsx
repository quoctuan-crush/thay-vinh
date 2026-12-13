import { useState } from 'react'
import {
  Star,
  MapPin,
  Users,
  CalendarDays,
  ArrowUpRight,
  SlidersHorizontal,
  ChevronDown,
} from 'lucide-react'
import { rooms, occupied } from '../../shared/exams'
import type { Exam } from '../../shared/exams'
import CampusArt from './CampusArt'
export const roomFirst = Array.from({ length: 3 }, (_, j) => rooms.filter((_, i) => i % 3 === j)).flat()
export function Rooms({
  exams,
  open,
  favs,
  star,
  liveRooms,
}: {
  liveRooms?: typeof rooms
  exams: Exam[]
  open: (id: string) => void
  favs: string[]
  star: (id: string) => void
}) {
  const [type, setType] = useState(0)
  const [block, setBlock] = useState('')
  const [sort, setSort] = useState('a')
  const list = (liveRooms ?? roomFirst).filter(
    (r) =>
      (!block || r.block === block) &&
      (!type || (type === 1 ? !r.lab : type === 2 ? r.lab : favs.includes(r.id))),
  )
  if (sort === 'size') list.sort((a, b) => b.seats - a.seats)
  if (sort === 'used') list.sort((a, b) => occupied(exams, b.id).length - occupied(exams, a.id).length)
  return (
    <>
      <div className="paper tools enter">
        <div className="tabs">
          {['Tất cả', 'Phòng thường', 'Phòng máy', 'Đã lưu'].map((s, i) => (
            <button key={s} className={i === type ? 'on' : ''} onClick={() => setType(i)}>
              {s}
            </button>
          ))}
        </div>
        <div className="tools-row">
          <label className="selectbox">
            <MapPin size={15} />
            <select aria-label="Lọc tòa nhà" value={block} onChange={(e) => setBlock(e.target.value)}>
              <option value="">Tất cả tòa</option>
              {[...new Set((liveRooms ?? rooms).map((r) => r.block))].map((b) => (
                <option value={b} key={b}>
                  Tòa {b}
                </option>
              ))}
            </select>
            <ChevronDown size={14} />
          </label>
          <label className="selectbox">
            <SlidersHorizontal size={15} />
            <select aria-label="Sắp xếp phòng" value={sort} onChange={(e) => setSort(e.target.value)}>
              <option value="a">Mặc định</option>
              <option value="size">Nhiều chỗ nhất</option>
              <option value="used">Nhiều ca nhất</option>
            </select>
            <ChevronDown size={14} />
          </label>
          <span className="tail">{list.length} phòng</span>
        </div>
      </div>
      <div className="room-grid">
        {list.map((r, i) => (
          <article
            className="room-tile paper enter"
            key={r.id}
            style={{ animationDelay: Math.min(i * 52, 520) + 'ms' }}
          >
            <button className="tile-open" onClick={() => open(r.id)}>
              <span className="art">
                <CampusArt variant={r.art} />
                <span className="kind">{r.lab ? 'Phòng máy' : 'Phòng thi'}</span>
              </span>
              <span className="tile-body">
                <b>Phòng {r.id}</b>
                <small>
                  Tòa {r.block}
                  {!liveRooms && ' · Tầng ' + r.id[1]}
                </small>
                <span className="tile-meta">
                  <span className="inline">
                    <Users />
                    {r.seats} chỗ
                  </span>
                  <span className="inline">
                    <CalendarDays />
                    {occupied(exams, r.id).length} ca
                  </span>
                  <ArrowUpRight size={16} />
                </span>
              </span>
            </button>
            <button
              className="favorite"
              aria-pressed={favs.includes(r.id)}
              onClick={() => star(r.id)}
              aria-label={'Lưu phòng ' + r.id}
            >
              <Star size={15} fill={favs.includes(r.id) ? '#e7b146' : 'none'} />
            </button>
          </article>
        ))}
      </div>
      {!list.length && (
        <p className="empty paper">
          {type === 3 ? 'Chọn ngôi sao trên thẻ phòng để lưu phòng thi.' : 'Không có phòng phù hợp.'}
        </p>
      )}
    </>
  )
}
