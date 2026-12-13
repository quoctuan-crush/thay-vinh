import { useEffect, useRef, useState } from 'react'
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import {
  ArrowRight,
  Download,
  Check,
  RefreshCw,
  Trash2,
  ChevronLeft,
  ChevronRight,
  ChevronDown,
  Building2,
  SlidersHorizontal,
  Star,
  LibraryBig,
  Hourglass,
  CalendarDays,
} from 'lucide-react'
import {
  batchApi,
  type Plan,
  type Semester,
  type Course,
  type ExamRoom,
  type Summary,
} from '../../shared/contracts'
import { resourceIssue } from '../catalog/resourceCheck'
import { connectionError } from '../catalog/Catalog'
import { ApiError, downloadSchedule, requestId } from '../../shared/http/client'
import './live-batch.css'

const algorithms: Plan['algorithms'] = ['DSATUR', 'WP', 'FF', 'BF', 'EXACT', 'SA', 'TABU', 'GA', 'ACO']
const descriptions: Record<Plan['algorithms'][number], string> = {
  DSATUR: 'Ưu tiên môn có nhiều ca bị loại do các môn đã xếp.',
  WP: 'Ưu tiên môn xung đột với nhiều môn khác.',
  FF: 'Chọn ca phù hợp đầu tiên cho từng môn.',
  BF: 'Ưu tiên ca còn ít chỗ trống nhưng vẫn đủ sức chứa.',
  EXACT: 'Duyệt các cách xếp để tìm lịch hợp lệ, tối đa 16 môn.',
  SA: 'Thử cả bước kém hơn để tìm lịch có điểm phạt thấp.',
  TABU: 'Tránh lặp lại các thay đổi vừa thử.',
  GA: 'Kết hợp các lịch tốt để tạo phương án mới.',
  ACO: 'Ưu tiên cách gán ca từng cho kết quả tốt.',
}
const seconds = (ms: number) => (ms / 1000).toLocaleString('vi-VN')
const labels: Record<string, string> = {
  RL_APPLIED: 'Đã tối ưu',
  BASELINE_KEPT: 'Giữ lịch gốc',
  COMPLETED: 'Hoàn tất',
  RUNNING: 'Đang chạy',
  PENDING: 'Đang chờ',
  INITIALIZING: 'Khởi tạo',
  CANCEL_REQUESTED: 'Đang hủy',
  CANCELLED: 'Đã hủy',
  SUCCEEDED: 'Hợp lệ',
  FAILED: 'Thất bại',
  INTERRUPTED: 'Gián đoạn',
  SKIPPED: 'Đã bỏ qua',
  TIMEOUT: 'Hết giờ',
  USER_CANCELLED: 'Người dùng đã hủy đợt',
  LEASE_EXPIRED: 'Mất kết nối với tiến trình xếp lịch',
  SOLVER_UNAVAILABLE: 'Bộ giải tạm ngừng',
  INVALID_UPSTREAM_RESPONSE: 'Kết quả chưa qua kiểm định',
  EXACT_SIZE_LIMIT: 'Chỉ chạy EXACT với tối đa 16 môn',
  NO_SOLUTION_FOUND: 'Chưa tìm được lịch phù hợp',
  SNAPSHOT_INFEASIBLE: 'Dữ liệu không đáp ứng ràng buộc',
  INFEASIBLE: 'Không tồn tại lịch thỏa các điều kiện',
  DEADLINE_EXCEEDED: 'Đã hết thời gian của lượt',
  RL_DISABLED: 'Chưa bật tối ưu',
  RL_TIMEOUT: 'Tối ưu hết giờ',
  RL_INFERENCE_FAILED: 'Lỗi khi chạy mô hình',
  MODEL_VERSION_MISMATCH: 'Phiên bản mô hình đã thay đổi',
  MODEL_NOT_READY: 'Mô hình chưa sẵn sàng',
  MODEL_INVALID: 'Tệp mô hình không hợp lệ',
  NO_STRICT_IMPROVEMENT: 'Điểm phạt không giảm',
  INVALID_IMPROVEMENT: 'Phương án mới chưa đạt yêu cầu',
  STRICT_IMPROVEMENT: 'Điểm phạt đã giảm',
  BASELINE: 'Đã kiểm tra ràng buộc',
}
export const ongoing = (s: string) => ['INITIALIZING', 'RUNNING', 'CANCEL_REQUESTED'].includes(s)
const pretty = (s: string) => labels[s] ?? s
export const created = (b: Summary) => new Date(b.createdAt).toLocaleString('vi-VN')
const toggled = <T extends string>(a: T[], v: T) => (a.includes(v) ? a.filter((x) => x !== v) : [...a, v])

export function LiveSetup({
  term,
  rooms,
  courses,
  follow,
  catalog,
}: {
  term: Semester
  rooms: ExamRoom[]
  courses: Course[]
  follow: (id: string) => void
  catalog: () => void
}) {
  const [seeds, setSeeds] = useState('17, 31')
  const [picked, setPicked] = useState<Plan['algorithms']>(['DSATUR', 'WP'])
  const [selected, setRooms] = useState(rooms.map((r) => r.roomId))
  const [timeLimit, setTimeLimit] = useState('20')
  const limitMs = Math.round(Number(timeLimit) * 1000)
  const [enabled, enable] = useState(false)
  const [steps, setSteps] = useState(40)
  const [weights, setWeights] = useState([3, 1, 5, 2])
  const model = useQuery({ queryKey: ['model'], queryFn: ({ signal }) => batchApi.model(signal) })
  const client = useQueryClient()
  const storageKey = 'examdesk-live:pending:' + term.semesterId
  const pending = useRef<{ key: string; body: string }>()
  const busy = useRef(false)
  const numbers = seeds
    .trim()
    .split(/[,\s;]+/)
    .filter(Boolean)
  const parsed = numbers.map(Number)
  const n = picked.length * numbers.length
  const fault =
    !courses.length || !rooms.length
      ? 'Cần nhập môn và phòng thi trước khi xếp lịch.'
      : !selected.length
        ? 'Chọn ít nhất một phòng.'
        : !picked.length
          ? 'Chọn ít nhất một thuật toán.'
          : !numbers.length || numbers.some((v) => !/^\d+$/.test(v) || +v > 2147483647)
            ? 'Mỗi giá trị khởi tạo là một số nguyên từ 0 đến 2147483647.'
            : new Set(parsed).size !== parsed.length
              ? 'Các giá trị khởi tạo phải khác nhau.'
              : n > 240
                ? 'Mỗi đợt tối đa 240 lượt.'
                : enabled && !model.data?.ready
                  ? 'Mô hình chưa sẵn sàng. Hãy tắt RL hoặc thử lại.'
                  : resourceIssue(
                      courses,
                      rooms.filter((r) => selected.includes(r.roomId)),
                      term,
                    )
  const create = useMutation({
    mutationFn: (p: Plan) => {
      const body = JSON.stringify(p)
      if (!pending.current || pending.current.body !== body) {
        let key = requestId()
        try {
          const stored = JSON.parse(sessionStorage.getItem(storageKey) || 'null')
          if (stored?.body === body && typeof stored.key === 'string') key = stored.key
          sessionStorage.setItem(storageKey, JSON.stringify({ body, key }))
        } catch {
          /* Keep the in-memory key if browser storage is disabled. */
        }
        pending.current = { body, key }
      }
      return batchApi.start(p, pending.current.key)
    },
    onSuccess: async (data) => {
      pending.current = undefined
      try {
        sessionStorage.removeItem(storageKey)
      } catch {}
      follow(data.batchId)
      await client.invalidateQueries({ queryKey: ['history', term.semesterId] })
    },
    onSettled: () => {
      busy.current = false
    },
  })
  const broken = create.error instanceof ApiError && create.error.status === 409
  const extra = picked.filter((k) => k !== 'DSATUR' && k !== 'WP')
  const method = (k: Plan['algorithms'][number]) => {
    const chosen = picked.includes(k)
    const tooLarge = k === 'EXACT' && courses.length > 16
    return (
      <button
        key={k}
        type="button"
        aria-label={k}
        aria-describedby={'method-' + k}
        aria-pressed={chosen}
        className="batch-method"
        disabled={tooLarge && !chosen}
        onClick={() => setPicked(toggled(picked, k))}
      >
        <strong>
          {k}
          <span>{chosen && <Check size={13} strokeWidth={2.8} />}</span>
        </strong>
        <small id={'method-' + k}>{descriptions[k]}</small>
      </button>
    )
  }
  return (
    <form
      className="batch-setup"
      onSubmit={(e) => {
        e.preventDefault()
        if (fault || busy.current || term.activeBatchId) return
        busy.current = true
        create.mutate({
          semesterId: term.semesterId,
          catalogVersion: term.catalogVersion,
          roomIds: selected,
          algorithms: picked,
          seeds: parsed,
          limitMs,
          weights,
          enableRl: enabled && !!model.data?.ready,
          maxRlSteps: steps,
        })
      }}
    >
      <fieldset disabled={create.isPending} className="paper setup setup-fields batch-left">
        <div className="card-title">
          <h2>Thuật toán xếp lịch</h2>
          <small>
            Đã chọn {picked.length}/{algorithms.length}
          </small>
        </div>
        <div className="method-grid">{algorithms.slice(0, 2).map(method)}</div>
        <details className="batch-option">
          <summary>
            <span>Thêm 7 thuật toán</span>
            <small>{extra.length ? extra.join(', ') : 'Tùy chọn'}</small>
            <ChevronDown size={16} />
          </summary>
          <div className="method-grid">{algorithms.slice(2).map(method)}</div>
        </details>
        <div className="rl-choice">
          <div>
            <strong>Học tăng cường (RL)</strong>
            <small>
              {model.isPending
                ? 'Đang kiểm tra mô hình…'
                : model.data?.ready
                  ? 'Chỉ giữ lịch mới khi hợp lệ và ít điểm phạt hơn.'
                  : 'Mô hình chưa sẵn sàng. Bạn vẫn có thể xếp lịch khi tắt RL.'}
            </small>
          </div>
          <div className="rl-toggle" role="group" aria-label="Học tăng cường">
            <button type="button" aria-pressed={!enabled} onClick={() => enable(false)}>
              Không áp dụng
            </button>
            <button
              type="button"
              aria-pressed={enabled}
              disabled={!model.data?.ready}
              onClick={() => enable(true)}
            >
              Áp dụng RL
            </button>
          </div>
        </div>
        {model.isError && (
          <button type="button" className="textlink" onClick={() => model.refetch()}>
            Kiểm tra lại mô hình
          </button>
        )}
        <div className="live-fields two">
          <label>
            Giá trị khởi tạo (seed)
            <input value={seeds} onChange={(e) => setSeeds(e.target.value)} placeholder="17, 31" required />
          </label>
          <label>
            Thời gian tối đa mỗi lượt (giây)
            <input
              type="number"
              min="0.1"
              step="0.001"
              max="60"
              required
              value={timeLimit}
              onChange={(e) => setTimeLimit(e.target.value)}
            />
          </label>
        </div>
        <p className="hint">Mỗi thuật toán chạy một lượt cho mỗi số. Dùng dấu phẩy để tách các số.</p>
        <details className="batch-option">
          <summary>
            <SlidersHorizontal size={17} />
            <span>Điểm phạt và giới hạn tối ưu</span>
            <small>Nâng cao</small>
            <ChevronDown size={16} />
          </summary>
          <div className="setup">
            <p className="hint">
              Điểm càng cao, hệ thống càng ưu tiên tránh trường hợp đó. Một cặp môn thi liền ca trong cùng
              ngày sẽ tính cả hai khoản phạt.
            </p>
            <div className="live-fields two">
              {['Thi liền ca', 'Cùng ngày', 'Tách phòng', 'Tách tòa'].map((w, i) => (
                <label key={w}>
                  {w}
                  <input
                    type="number"
                    required
                    min={0}
                    max={1000000}
                    value={weights[i]}
                    onChange={(e) => setWeights(weights.map((k, n) => (i === n ? +e.target.value : k)))}
                  />
                </label>
              ))}
            </div>
            {enabled && model.data?.ready && (
              <label>
                Số bước RL tối đa
                <input
                  type="number"
                  value={steps}
                  required
                  min={1}
                  max={100}
                  onChange={(e) => setSteps(+e.target.value)}
                />
              </label>
            )}
          </div>
        </details>
      </fieldset>
      <section className="paper setup batch-right">
        <div className="card-title">
          <h2>Đợt thi {term.semesterId}</h2>
          <button type="button" className="textlink" onClick={catalog} disabled={create.isPending}>
            <LibraryBig size={15} /> Ca và phòng
          </button>
        </div>
        <p className="hint">
          {term.name} · Danh mục v{term.catalogVersion}
        </p>
        <div className="batch-facts">
          <span>
            <CalendarDays size={17} />
            {courses.length} môn thi
          </span>
          <span>
            <Hourglass size={16} />
            {term.slots.length} ca thi
          </span>
        </div>
        <details className="batch-option">
          <summary>
            <Building2 size={17} />
            <span>Phòng thi</span>
            <small>
              Đã chọn {selected.length}/{rooms.length}
            </small>
            <ChevronDown size={16} />
          </summary>
          <fieldset disabled={create.isPending} className="setup-fields">
            {rooms.length ? (
              <button
                type="button"
                className="textlink"
                onClick={() => setRooms(selected.length === rooms.length ? [] : rooms.map((r) => r.roomId))}
              >
                {selected.length === rooms.length ? 'Bỏ tất cả' : 'Chọn tất cả'}
              </button>
            ) : (
              <small>Chưa có phòng thi trong danh mục.</small>
            )}
            <div className="batch-rooms">
              {rooms.map((r) => (
                <label className="check" key={r.roomId}>
                  <input
                    type="checkbox"
                    checked={selected.includes(r.roomId)}
                    onChange={() => setRooms(toggled(selected, r.roomId))}
                  />
                  <span>
                    {r.roomId}
                    {r.lab ? ' · Phòng máy' : ''}
                  </span>
                  <small>
                    {r.capacity} ghế · {r.availableSlotIds.length} ca
                  </small>
                </label>
              ))}
            </div>
          </fieldset>
        </details>
        <div className="batch-count" aria-live="polite">
          <strong>{n} lượt xếp lịch</strong>
          <span>
            {picked.length} thuật toán × {numbers.length} giá trị khởi tạo · {enabled ? 'Bật RL' : 'Tắt RL'}
          </span>
        </div>
        {!!fault && (
          <div role="alert" className="fault">
            {fault}
          </div>
        )}
        {create.isError && connectionError(create.error)}
        {broken && (
          <button type="button" className="textlink" onClick={() => client.invalidateQueries()}>
            Cập nhật dữ liệu và trạng thái học kỳ
          </button>
        )}
        {term.activeBatchId ? (
          <button
            type="button"
            className="dark-btn batch-start"
            onClick={() => follow(term.activeBatchId!)}
          >
            Theo dõi đợt đang chạy <ArrowRight />
          </button>
        ) : (
          <button type="submit" className="dark-btn batch-start" disabled={!!fault || create.isPending}>
            {create.isPending ? 'Đang kiểm tra…' : create.isError ? 'Gửi lại yêu cầu' : 'Bắt đầu xếp lịch'}
            <ArrowRight />
          </button>
        )}
      </section>
    </form>
  )
}
export function Exports({ rid }: { rid: string }) {
  const op = useMutation({ mutationFn: (group: 'room' | 'course') => downloadSchedule(rid, group) })
  return (
    <div className="actions exports">
      <span>{op.isPending ? 'Đang tải…' : 'Xuất toàn bộ lịch'}</span>
      <button
        disabled={op.isPending}
        className="soft-btn export-course"
        onClick={() => op.mutate('course')}
      >
        <Download />
        Theo môn
      </button>
      <button disabled={op.isPending} className="dark-btn export-room" onClick={() => op.mutate('room')}>
        <Download />
        Theo phòng
      </button>
      {connectionError(op.error)}
    </div>
  )
}
export function useBatchPolling(sid: string, bid: string) {
  const client = useQueryClient()
  const q = useQuery({
    queryKey: ['batch', sid, bid],
    enabled: !!sid && !!bid,
    queryFn: async ({ signal }) => {
      const data = await batchApi.get(bid, signal)
      if (data.batchId !== bid || data.semesterId !== sid)
        throw new ApiError('Mã đợt hoặc học kỳ không khớp yêu cầu đọc.')
      return data
    },
    refetchInterval: (q) =>
      !q.state.error && q.state.data && ongoing(q.state.data.status)
        ? [450, 800, 1200][Math.min(2, Math.max(q.state.dataUpdateCount - 1, 0))]
        : false,
    retry: (count, e) => count < 5 && e instanceof ApiError && e.retryable,
    retryDelay: (n, e) => Math.max(e instanceof ApiError ? e.retryAfter : 0, Math.min(450 * 2 ** n, 7200)),
  })
  const state = q.data?.status
  useEffect(() => {
    if (!state) return
    client.invalidateQueries({ queryKey: ['semesters'] })
    client.invalidateQueries({ queryKey: ['history', sid] })
  }, [sid, bid, state, client])
  return q
}

type Run = NonNullable<Summary['runs']>[number]
const perPage = 10
function RunTable({
  runs,
  completed,
  view,
  current,
}: {
  runs: Run[]
  completed: boolean
  view: (id: string) => void
  current: string
}) {
  const [algorithm, setAlgorithm] = useState('')
  const [status, setStatus] = useState('')
  const [page, setPage] = useState(1)
  // The API already orders all results by validity, slot count, penalty and duration.
  // Keep the first successful run as the recommendation even when a filter hides it.
  const best = completed ? runs.find((r) => r.status === 'SUCCEEDED')?.runId : undefined
  const methods = [...new Set(runs.map((r) => r.algorithm))].sort()
  const states = [...new Set(runs.map((r) => r.status))].sort()
  const filtered = runs.filter(
    (r) => (!algorithm || r.algorithm === algorithm) && (!status || r.status === status),
  )
  const pages = Math.max(1, Math.ceil(filtered.length / perPage))
  const visiblePage = Math.min(page, pages)
  const offset = (visiblePage - 1) * perPage
  return (
    <div className="run-list">
      {(runs.length > perPage || states.length > 1 || !!algorithm || !!status) && (
        <div className="run-filter">
          <strong>
            {filtered.length}/{runs.length} lượt
          </strong>
          <select
            aria-label="Lọc theo thuật toán"
            value={algorithm}
            onChange={(e) => {
              setAlgorithm(e.target.value)
              setPage(1)
            }}
          >
            <option value="">Mọi thuật toán</option>
            {methods.map((m) => (
              <option key={m}>{m}</option>
            ))}
          </select>
          <select
            aria-label="Lọc theo trạng thái"
            value={status}
            onChange={(e) => {
              setStatus(e.target.value)
              setPage(1)
            }}
          >
            <option value="">Mọi trạng thái</option>
            {status && !states.includes(status) && <option value={status}>{pretty(status)}</option>}
            {states.map((s) => (
              <option key={s} value={s}>
                {pretty(s)}
              </option>
            ))}
          </select>
        </div>
      )}
      {!filtered.length && (
        <p className="hint">
          Không có lượt phù hợp.{' '}
          <button
            type="button"
            className="textlink"
            onClick={() => {
              setStatus('')
              setAlgorithm('')
              setPage(1)
            }}
          >
            Xóa bộ lọc
          </button>
        </p>
      )}
      {!!filtered.length && (
        <div className="run-table-head" aria-hidden="true">
          <span>Thuật toán</span>
          <span>Số ca</span>
          <span>Điểm phạt</span>
          <span>Thời gian</span>
          <span>Kết quả</span>
          <span />
        </div>
      )}
      {filtered.slice(offset, offset + perPage).map((r) => {
        const recommended = r.runId === best
        const valid = r.status === 'SUCCEEDED'
        const improvement = r.optimization === 'RL_APPLIED'
        return (
          <div className={'run-row run-entry' + (recommended ? ' recommended' : '')} key={r.runId}>
            <div className="run-method">
              <b>{r.algorithm}</b>
              <small>Giá trị khởi tạo {r.seed}</small>
            </div>
            <div className="run-stat">
              <small>Số ca</small>
              <b>{r.slotsUsed ?? '—'}</b>
            </div>
            <div className="run-stat">
              <small>Điểm phạt</small>
              <b>{r.finalPenalty ?? '—'}</b>
              {improvement && <small>Gốc {r.baselinePenalty}</small>}
            </div>
            <div className="run-stat">
              <small>Thời gian</small>
              {r.elapsedMs != null
                ? r.elapsedMs < 1000
                  ? r.elapsedMs + ' ms'
                  : seconds(r.elapsedMs) + ' s'
                : '—'}
            </div>
            <div className="run-result">
              {recommended ? (
                <strong className="best-run">
                  <Star size={13} fill="currentColor" /> Đề xuất
                </strong>
              ) : (
                <strong>{pretty(r.status)}</strong>
              )}
              {improvement && <small>{pretty(r.optimization!)}</small>}
              {r.reason &&
                !['BASELINE', 'RL_DISABLED', 'STRICT_IMPROVEMENT', 'USER_CANCELLED'].includes(r.reason) && (
                  <small title={r.reason}>{pretty(r.reason)}</small>
                )}
            </div>
            {completed && valid && (
              <button
                className={'open-run ' + (recommended ? 'dark-btn' : 'soft-btn')}
                aria-current={current === r.runId || undefined}
                onClick={() => view(r.runId)}
              >
                Xem lịch
                <ArrowRight />
              </button>
            )}
          </div>
        )
      })}
      {pages > 1 && (
        <nav className="actions run-pages" aria-label="Phân trang kết quả">
          <button
            className="soft-btn"
            aria-label="Trang trước"
            disabled={visiblePage === 1}
            onClick={() => setPage(visiblePage - 1)}
          >
            <ChevronLeft />
          </button>
          Trang {visiblePage}/{pages}
          <button
            className="soft-btn"
            aria-label="Trang sau"
            disabled={visiblePage === pages}
            onClick={() => setPage(visiblePage + 1)}
          >
            <ChevronRight />
          </button>
        </nav>
      )}
    </div>
  )
}

export function Compare({
  query,
  view,
  create,
  current,
}: {
  query: ReturnType<typeof useBatchPolling>
  view: (id: string) => void
  create: () => void
  current: string
}) {
  const b = query.data
  const cancel = useMutation({
    mutationFn: () => batchApi.cancel(b!.batchId),
    onSettled: () => {
      query.refetch()
    },
  })
  if (query.error)
    return (
      <div className="paper setup">
        {connectionError(query.error)}
        <button className="soft-btn" onClick={() => query.refetch()}>
          Đọc lại tiến độ
        </button>
      </div>
    )
  if (!b) return <div className="paper">Đang tải tiến độ…</div>
  const active = ongoing(b.status)
  const runs = b.runs
  const succeeded = runs.filter((r) => r.status === 'SUCCEEDED').length
  return (
    <section className="paper setup comparison">
      <div className="card-title">
        <div>
          <h2 aria-live="polite">
            {pretty(b.status)} · {b.runsFinished}/{b.runsTotal} lượt
          </h2>
          <p>
            {b.semesterId} · {created(b)} · {succeeded} lượt hợp lệ
          </p>
        </div>
        {active ? (
          <button
            className="soft-btn"
            disabled={cancel.isPending || b.status === 'CANCEL_REQUESTED'}
            onClick={() => {
              if (confirm('Yêu cầu hủy đợt đang chạy? Các lượt chưa chốt sẽ dừng.')) cancel.mutate()
            }}
          >
            Hủy đợt
          </button>
        ) : (
          <button className="soft-btn" onClick={create}>
            Tạo đợt mới
          </button>
        )}
      </div>
      {active && (
        <progress
          className="batch-meter"
          aria-label="Tiến độ xếp lịch"
          max={b.runsTotal}
          value={b.runsFinished}
        />
      )}
      {connectionError(cancel.error)}
      <p className="hint">
        {active
          ? 'Bạn có thể theo dõi tiến độ trong Lịch sử. Khi đợt hoàn tất, hãy chọn một lịch hợp lệ.'
          : b.status === 'CANCELLED'
            ? 'Đã dừng các lượt chưa hoàn tất. Bạn có thể tạo đợt mới để xuất lịch.'
            : b.status === 'FAILED'
              ? 'Chưa có lịch hợp lệ. Xem lý do từng lượt, kiểm tra ca, phòng và thời gian chạy.'
              : 'Ưu tiên lịch dùng ít ca nhất. Nếu bằng nhau, chọn lịch có điểm phạt thấp hơn, rồi đến thời gian chạy ngắn hơn.'}
      </p>
      <RunTable
        key={b.batchId}
        runs={runs}
        completed={b.status === 'COMPLETED'}
        view={view}
        current={current}
      />
      <details className="select-details">
        <summary>Cấu hình và mã đợt</summary>
        {b.config && (
          <div className="setup">
            <p>
              {b.config.algorithms.join(', ')} · Tối đa {seconds(b.config.limitMs)} giây mỗi lượt · Danh mục
              v{b.config.catalogVersion}
            </p>
            <p>Phòng thi · {b.config.roomIds.join(', ')}</p>
            <p>Giá trị khởi tạo · {b.config.seeds.join(', ')}</p>
            <p>
              Trọng số phạt · {b.config.weights.join(' / ')} ·{' '}
              {b.config.enableRl ? 'Đã bật học tăng cường (RL)' : 'Đã tắt RL'}
            </p>
          </div>
        )}
        <small>Mã đợt · {b.batchId}</small>
      </details>
    </section>
  )
}
export function OnlineHistory({
  items,
  open,
  more,
  remove,
  busy,
}: {
  items: Summary[]
  open: (b: Summary) => void
  more?: () => void
  remove: (b: Summary) => void
  busy: boolean
}) {
  return (
    <section className="paper setup">
      <h2>Các đợt đã gửi</h2>
      {!items.length && <p>Học kỳ chưa có đợt xếp lịch.</p>}
      {items.map((b) => (
        <div className="run-row" key={b.batchId}>
          <div>
            <b>{created(b)}</b>
            <small>{b.batchId}</small>
          </div>
          <span>{pretty(b.status)}</span>
          <span>
            {b.runsFinished}/{b.runsTotal} lượt
          </span>
          <div className="actions">
            <button className="soft-btn" onClick={() => open(b)}>
              {ongoing(b.status) ? 'Theo dõi' : 'So sánh lượt'}
            </button>
            {!ongoing(b.status) && (
              <button
                className="textlink"
                aria-label="Xóa đợt"
                onClick={() => {
                  if (confirm('Xóa đợt ' + created(b) + ' và toàn bộ kết quả?')) remove(b)
                }}
              >
                <Trash2 size={16} />
              </button>
            )}
          </div>
        </div>
      ))}
      {more && (
        <button className="soft-btn" disabled={busy} onClick={more}>
          <RefreshCw />
          Tải thêm
        </button>
      )}
    </section>
  )
}
