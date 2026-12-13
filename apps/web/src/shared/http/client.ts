import { z } from 'zod'

const errorShape = z.object({
  code: z.string(),
  message: z.string(),
  traceId: z.string().optional(),
  retryable: z.boolean().optional(),
  details: z.unknown(),
})
export class ApiError extends Error {
  constructor(
    message: string,
    public status = 0,
    public code = '',
    public retryable = false,
    public retryAfter = 0,
    public details?: unknown,
  ) {
    super(message)
  }
}
export const message = (error: unknown) =>
  error instanceof Error ? error.message : 'Không thể hoàn tất yêu cầu.'
export const part = encodeURIComponent
export function requestId() {
  if (typeof crypto.randomUUID === 'function') return crypto.randomUUID()
  const bytes = crypto.getRandomValues(new Uint8Array(16))
  bytes[6] = (bytes[6] & 15) | 64
  bytes[8] = (bytes[8] & 63) | 128
  return [...bytes]
    .map((v, i) => ([4, 6, 8, 10].includes(i) ? '-' : '') + v.toString(16).padStart(2, '0'))
    .join('')
}
type Options = {
  method?: 'GET' | 'POST' | 'PUT' | 'PATCH' | 'DELETE'
  body?: unknown
  key?: string
  signal?: AbortSignal
  csv?: boolean
}
async function request<T>(path: string, options: Options, read: (response: Response) => Promise<T>) {
  const { method = 'GET', key, body, signal, csv } = options
  const headers = new Headers({ Accept: csv ? 'text/csv, application/json' : 'application/json' })
  if (key) headers.set('Idempotency-Key', key)
  const encoded = body === undefined ? undefined : JSON.stringify(body)
  if (encoded) {
    headers.set('Content-Type', 'application/json')
    if (new TextEncoder().encode(encoded).length > 16 * 1024 * 1024)
      throw new ApiError('Nội dung gửi vượt 16 MiB. Vui lòng giảm số dòng.')
  }
  const c = new AbortController()
  const abort = () => c.abort()
  if (signal?.aborted) abort()
  signal?.addEventListener('abort', abort, { once: true })
  const timer = setTimeout(abort, 20000)
  try {
    const res = await fetch('/api/v1/' + path, {
      method,
      headers,
      body: encoded,
      signal: c.signal,
      cache: 'no-store',
    })
    if (!res.ok) {
      const err = errorShape.safeParse((await res.json().catch(() => ({})))?.error)
      const data = err.success ? err.data : null
      const detail = data?.details as Record<string, unknown> | undefined
      const causes = Array.isArray(detail?.violations)
        ? detail.violations
        : Array.isArray(detail)
          ? detail
          : [detail]
      const examples = causes
        .slice(0, 3)
        .map((issue) =>
          [
            issue?.row ? 'Dòng ' + issue.row : '',
            issue?.field,
            issue?.message,
            issue?.courseIds?.join?.(' / '),
            issue?.slotId,
          ]
            .filter(Boolean)
            .join(' · '),
        )
        .filter(Boolean)
      const trace = data?.traceId || res.headers.get('X-Trace-Id')
      const desc = [
        data?.message || 'Máy chủ không thể xử lý yêu cầu.',
        ...examples,
        trace ? 'Mã tra cứu ' + trace : '',
      ]
        .filter(Boolean)
        .join(' · ')
      const retryAfter = res.headers.get('retry-after') || ''
      const wait = Number(retryAfter) * 1000 || Date.parse(retryAfter) - Date.now() || 0
      throw new ApiError(
        'HTTP ' + res.status + ' · ' + desc,
        res.status,
        data?.code,
        data?.retryable ?? [429, 502, 503, 504].includes(res.status),
        Math.max(0, wait),
        data?.details,
      )
    }
    return await read(res)
  } catch (e) {
    if (e instanceof ApiError || signal?.aborted) throw e
    if (e instanceof SyntaxError) throw new ApiError('Dữ liệu JSON trả về không hợp lệ. Hãy tải lại.')
    throw new ApiError(
      c.signal.aborted
        ? 'Hết thời gian chờ máy chủ.'
        : 'Không kết nối được API. Kiểm tra dịch vụ rồi thử lại.',
      0,
      'NETWORK',
      true,
    )
  } finally {
    signal?.removeEventListener('abort', abort)
    clearTimeout(timer)
  }
}
export const api = <T>(path: string, schema: z.ZodType<T, z.ZodTypeDef, any>, opts: Options = {}) =>
  request(path, opts, async (res) => {
    if (res.status === 204) return undefined as T
    if (!res.headers.get('content-type')?.includes('application/json'))
      throw new ApiError('Phản hồi không phải JSON. Hãy mở ứng dụng qua máy chủ ExamDesk.')
    const envelope = await res.json()
    const trace = envelope?.meta?.traceId || res.headers.get('X-Trace-Id')
    const value = schema.safeParse(envelope?.data)
    if (!value.success)
      throw new ApiError(
        'Dữ liệu không đúng hợp đồng tại ' +
          value.error.issues[0].path.join('.') +
          '. Hãy tải lại.' +
          (trace ? ' Mã tra cứu ' + trace : ''),
      )
    if (opts.key) {
      const id = (value.data as { batchId: string }).batchId
      const location = res.headers.get('location')
      if (res.status !== 202 || !location || location.split('/').pop() !== id)
        throw new ApiError('Không xác nhận được mã đợt. Đối chiếu lại cùng lệnh để tránh tạo trùng.')
    }
    return value.data
  })
export const downloadSchedule = (runId: string, group: 'course' | 'room') =>
  request('exports/runs/' + part(runId) + '?groupBy=' + group, { csv: true }, async (res) => {
    if (res.status !== 200 || !res.headers.get('content-type')?.startsWith('text/csv'))
      throw new ApiError('Tệp trả về không đúng định dạng CSV.')
    const blob = await res.blob()
    if (!blob.size) throw new ApiError('Tệp trả về rỗng.')
    const a = document.createElement('a')
    a.href = URL.createObjectURL(blob)
    a.download = 'schedule-by-' + group + '.csv'
    document.body.appendChild(a)
    a.click()
    a.remove()
    setTimeout(() => URL.revokeObjectURL(a.href), 5000)
  })
