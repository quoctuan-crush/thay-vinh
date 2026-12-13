import {
  ArgumentMetadata,
  CanActivate,
  Catch,
  ArgumentsHost,
  BadRequestException,
  CallHandler,
  ExecutionContext,
  ExceptionFilter,
  HttpException,
  Injectable,
  NestInterceptor,
  PipeTransform,
  RequestTimeoutException,
  SetMetadata,
} from '@nestjs/common'
import { Reflector } from '@nestjs/core'
import { Request, Response, NextFunction } from 'express'
import { randomUUID } from 'node:crypto'
import { map, timeout } from 'rxjs'
import { z } from 'zod'
import { Database } from '../database/mongo'
import { code } from '../domain'

export class Fault extends Error {
  constructor(
    readonly status: number,
    readonly code: string,
    message: string,
    readonly details?: unknown,
  ) {
    super(message)
  }
}
export function problem(status: number, code: string, message: string, details?: unknown): never {
  throw new Fault(status, code, message, details)
}
export function invalid(message: string, details?: unknown): never {
  return problem(422, 'IMPORT_INVALID', message, details)
}
export function busy(): never {
  return problem(409, 'SEMESTER_BUSY', 'Học kỳ đang có đợt xếp lịch. Hãy chờ hoặc hủy đợt đó.')
}
export function changed(): never {
  return problem(409, 'CATALOG_CHANGED', 'Danh mục vừa thay đổi. Hãy đọc lại dữ liệu trước khi gửi.')
}
// Bound write traffic in a single local API process. Reads and polling are unaffected.
const writes = new Map<string, { count: number; until: number }>()
const limit = Math.max(1, Number(process.env.WRITE_LIMIT_PER_MINUTE) || 120)
export function requestContext(req: Request, res: Response, next: NextFunction) {
  res.locals.traceId = randomUUID()
  res.setHeader('X-Trace-Id', res.locals.traceId)
  res.setHeader('Cache-Control', 'no-store')
  if (['POST', 'PATCH', 'PUT', 'DELETE'].includes(req.method)) {
    const now = Date.now()
    const ip = req.ip || req.socket.remoteAddress || 'local'
    for (const [k, v] of writes) if (v.until <= now) writes.delete(k)
    const window = writes.get(ip) || { count: 0, until: now + 60000 }
    writes.set(ip, window)
    if (++window.count > limit) {
      res.setHeader('Retry-After', String(Math.ceil((window.until - now) / 1000)))
      return respondError(res, new Fault(429, 'RATE_LIMITED', 'Có quá nhiều yêu cầu ghi. Hãy thử lại sau.'))
    }
  }
  if (
    ['POST', 'PATCH', 'PUT'].includes(req.method) &&
    (Number(req.headers['content-length']) > 0 || req.headers['transfer-encoding']) &&
    !req.is('application/json')
  ) {
    return respondError(res, new Fault(415, 'UNSUPPORTED_MEDIA_TYPE', 'Chỉ nhận dữ liệu application/json.'))
  }
  next()
}
function classify(err: any): Fault {
  if (err instanceof Fault) return err
  if (err?.type === 'entity.too.large' || err?.code === 10334)
    return new Fault(413, 'PAYLOAD_TOO_LARGE', 'Dữ liệu vượt dung lượng cho phép.')
  if (err?.type === 'entity.parse.failed' || err?.type === 'request.aborted')
    return new Fault(400, 'INVALID_JSON', 'Không đọc được nội dung JSON.')
  if (err?.status === 415) return new Fault(415, 'UNSUPPORTED_MEDIA_TYPE', 'Định dạng không được hỗ trợ.')
  if (err?.code === 11000) return new Fault(409, 'DUPLICATE_RECORD', 'Mã này đã tồn tại trong danh mục.')
  if (err?.name?.startsWith('Mongo'))
    return new Fault(503, 'DATABASE_UNAVAILABLE', 'Chưa thể xác nhận thao tác với cơ sở dữ liệu.')
  if (err instanceof RequestTimeoutException)
    return new Fault(
      504,
      'REQUEST_TIMEOUT',
      'Yêu cầu đã hết thời gian chờ. Kiểm tra trạng thái trước khi gửi lại.',
    )
  if (err instanceof BadRequestException) return new Fault(400, 'VALIDATION_ERROR', 'Dữ liệu không hợp lệ.')
  if (err instanceof HttpException)
    return new Fault(
      err.getStatus(),
      err.getStatus() === 404 ? 'NOT_FOUND' : 'HTTP_ERROR',
      'Không thể xử lý yêu cầu này.',
    )
  return new Fault(500, 'INTERNAL_ERROR', 'Máy chủ gặp sự cố. Hãy dùng mã tra cứu để kiểm tra.')
}
export function respondError(res: Response, err: unknown) {
  if (res.headersSent) {
    if (!res.writableEnded) res.destroy()
    return
  }
  const { status, code, message, details } = classify(err)
  const traceId = res.locals.traceId || randomUUID()
  if (status >= 500) console.error('fault', traceId, code, (err as Error)?.name)
  res
    .status(status)
    .json({
      error: { status, code, message, traceId, retryable: [429, 502, 503, 504].includes(status), details },
    })
}
@Catch()
export class ApiExceptionFilter implements ExceptionFilter {
  catch(err: unknown, host: ArgumentsHost) {
    respondError(host.switchToHttp().getResponse<Response>(), err)
  }
}
export class StrictPipe implements PipeTransform {
  constructor(private schema: z.ZodType) {}
  transform(value: unknown, meta: ArgumentMetadata) {
    const parsed = this.schema.safeParse(value)
    if (!parsed.success) {
      const issue = parsed.error.issues[0]
      const field = issue.path.join('.') || meta.data || meta.type
      const row = typeof issue.path[1] === 'number' ? issue.path[1] + 1 : undefined
      problem(400, 'VALIDATION_ERROR', 'Kiểm tra lại trường ' + field + '.', {
        field,
        row,
        rule: issue.code,
        issues: parsed.error.issues.slice(0, 8).map((i) => ({ field: i.path.join('.'), rule: i.code })),
      })
    }
    return parsed.data
  }
}
export const Editing = () => SetMetadata('editing', true)
@Injectable()
export class SemesterGuard implements CanActivate {
  constructor(
    private storage: Database,
    private reflector: Reflector,
  ) {}
  async canActivate(ctx: ExecutionContext) {
    if (!this.reflector.get('editing', ctx.getHandler())) return true
    const id = ctx.switchToHttp().getRequest<Request>().params.id
    if (
      code.safeParse(id).success &&
      (await this.storage.semesters.findOne(
        { semesterId: String(id), activeBatchId: { $ne: null } },
        { projection: { _id: 1 } },
      ))
    )
      busy()
    return true
  }
}
@Injectable()
export class EnvelopeInterceptor implements NestInterceptor {
  intercept(context: ExecutionContext, next: CallHandler) {
    const res = context.switchToHttp().getResponse<Response>()
    return next.handle().pipe(
      timeout({
        first: 20000,
        with: () => {
          throw new RequestTimeoutException()
        },
      }),
      map((data) => {
        if (res.headersSent || res.statusCode === 204) return data
        return { data, meta: { traceId: res.locals.traceId, apiVersion: 'v1' } }
      }),
    )
  }
}
