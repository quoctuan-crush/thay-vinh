import { useEffect, useRef, useState } from 'react'
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { ArrowRight, Download, Check, RefreshCw, Trash2 } from 'lucide-react'
import { batchApi, type Plan, type Semester, type ExamRoom, type Summary } from '../../shared/contracts'
import { connectionError } from '../catalog/Catalog'
import { ApiError, downloadSchedule, requestId } from '../../shared/http/client'
const algorithms: Plan['algorithms'] = ['DSATUR', 'WP', 'FF', 'BF', 'EXACT', 'SA', 'TABU', 'GA', 'ACO']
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
  courses: number
  follow: (id: string) => void
  catalog: () => void
}) {
  const [seeds, setSeeds] = useState('17, 31')
  const [picked, setPicked] = useState<Plan['algorithms']>(['DSATUR', 'WP'])
  const [selected, setRooms] = useState(rooms.map((r) => r.roomId))
  const [limitMs, limit] = useState(20000)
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
    !courses || !rooms.length
      ? 'Cần nhập môn thi, đăng ký và phòng thi trước khi xếp lịch.'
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
                : ''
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
  return (
    <form
      className="paper setup"
      onSubmit={(e) => {
        e.preventDefault()
        if (fault || busy.current) return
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
      <div className="card-title">
        <div>
          <h2>Tạo đợt xếp lịch</h2>
          <p>
            {term.semesterId} · Phiên bản {term.catalogVersion} · {courses} môn · {term.slots.length} ca
          </p>
        </div>
        <button type="button" className="soft-btn" onClick={catalog}>
          Danh mục
        </button>
      </div>
      <fieldset disabled={create.isPending} className="setup setup-fields">
        <strong>Thuật toán xếp ca</strong>
        <div className="actions algo-list">
          {algorithms.map((k) => (
            <button
              key={k}
              type="button"
              aria-pressed={picked.includes(k)}
              className={picked.includes(k) ? 'dark-btn' : 'soft-btn'}
              onClick={() => setPicked(toggled(picked, k))}
            >
              {picked.includes(k) && <Check />}
              {k}
            </button>
          ))}
        </div>
        <div className="live-fields two">
          <label>
            Giá trị khởi tạo (seed)
            <input value={seeds} onChange={(e) => setSeeds(e.target.value)} placeholder="17, 31" required />
          </label>
          <label>
            Thời gian tối đa mỗi lượt (ms)
            <input
              type="number"
              min="100"
              max="60000"
              required
              value={limitMs || ''}
              onChange={(e) => limit(+e.target.value)}
            />
          </label>
        </div>
        <details className="select-details">
          <summary>
            Phòng thi · Đã chọn {selected.length}/{rooms.length}
          </summary>
          <div className="actions">
            <button
              type="button"
              className="textlink"
              onClick={() => setRooms(selected.length === rooms.length ? [] : rooms.map((r) => r.roomId))}
            >
              {selected.length === rooms.length ? 'Bỏ tất cả' : 'Chọn tất cả'}
            </button>
            {rooms.map((r) => (
              <label className="check" key={r.roomId}>
                <input
                  type="checkbox"
                  checked={selected.includes(r.roomId)}
                  onChange={() => setRooms(toggled(selected, r.roomId))}
                />
                {r.roomId} · {r.capacity} ghế
              </label>
            ))}
          </div>
        </details>
        <details className="select-details">
          <summary>Điểm phạt và tối ưu lịch</summary>
          <div className="setup">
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
            <label className="check">
              <input
                type="checkbox"
                disabled={!model.data?.ready}
                checked={enabled && !!model.data?.ready}
                onChange={(e) => enable(e.target.checked)}
              />
              Dùng học tăng cường{' '}
              {model.data?.ready ? '· ' + model.data.version : '· Chưa có mô hình sẵn sàng'}
            </label>
            {model.error && connectionError(model.error)}
            {enabled && model.data?.ready && (
              <label>
                Số bước tối đa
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
      {!!fault && (
        <div role="alert" className="fault">
          {fault}
        </div>
      )}
      {connectionError(create.error)}
      {broken && (
        <button type="button" className="textlink" onClick={() => client.invalidateQueries()}>
          Cập nhật dữ liệu và trạng thái học kỳ
        </button>
      )}
      <div className="actions">
        <div className="notice">
          {picked.length} thuật toán × {numbers.length} giá trị = {n} lượt
        </div>
        <button type="submit" className="dark-btn" disabled={!!fault || create.isPending}>
          {create.isPending ? 'Đang kiểm tra…' : create.isError ? 'Gửi lại yêu cầu' : 'Bắt đầu xếp lịch'}
          <ArrowRight />
        </button>
      </div>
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
  return (
    <section className="paper setup">
      <div className="card-title">
        <div>
          <h2>
            {pretty(b.status)} · {b.runsFinished}/{b.runsTotal} lượt
          </h2>
          <p>
            {created(b)} · {b.semesterId}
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
      <progress className="batch-meter" max={b.runsTotal} value={b.runsFinished} />
      {connectionError(cancel.error)}
      <p className="hint">
        Ưu tiên ít ca thi, sau đó đến điểm phạt thấp và thời gian chạy ngắn. Chỉ chọn lịch hợp lệ khi đợt đã
        hoàn tất.
      </p>
      {runs.map((r, i) => (
        <div className="run-row" key={r.runId}>
          <div>
            <b>
              {i + 1}. {r.algorithm}
            </b>
            <small>
              Khởi tạo {r.seed} · {pretty(r.status)}
            </small>
          </div>
          <div>
            {r.status === 'SUCCEEDED' ? (
              <>
                <b>
                  {r.slotsUsed} ca · {r.finalPenalty} điểm
                </b>
                <small>
                  Gốc {r.baselinePenalty} điểm · {r.elapsedMs ?? '—'} ms
                </small>
              </>
            ) : (
              <small>{r.elapsedMs ?? '—'} ms</small>
            )}
          </div>
          <small>
            {pretty(r.optimization || '')}
            {r.reason && <small title={r.reason}>{pretty(r.reason)}</small>}
          </small>
          {b.status === 'COMPLETED' && r.status === 'SUCCEEDED' && (
            <button
              className={'open-run ' + (current === r.runId ? 'soft-btn' : 'dark-btn')}
              onClick={() => view(r.runId)}
            >
              Xem lịch
              <ArrowRight />
            </button>
          )}
        </div>
      ))}
      <details className="select-details">
        <summary>Cấu hình và mã đợt</summary>
        {b.config && (
          <div className="setup">
            <p>
              {b.config.algorithms.join(', ')} · Tối đa {b.config.limitMs} ms mỗi lượt · Danh mục v
              {b.config.catalogVersion}
            </p>
            <p>Phòng thi · {b.config.roomIds.join(', ')}</p>
            <p>Giá trị khởi tạo · {b.config.seeds.join(', ')}</p>
            <p>
              Trọng số phạt · {b.config.weights.join(' / ')} ·{' '}
              {b.config.enableRl ? 'Đã yêu cầu tối ưu bằng mô hình' : 'Không dùng mô hình'}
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
