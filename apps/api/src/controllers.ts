import {
  Body,
  Controller,
  Delete,
  Get,
  Headers,
  HttpCode,
  Param,
  Patch,
  Post,
  Put,
  Query,
  Res,
} from '@nestjs/common'
import { Response } from 'express'
import { z } from 'zod'
import {
  code,
  objectId,
  semesterInput,
  roomInput,
  batchInput,
  catalogInput,
  editRoom,
  editSemester,
  historyQuery,
  groupQuery,
  neighborQuery,
  Config,
  Catalog,
  Room,
} from './domain'
import { Editing, StrictPipe, problem } from './common/http'
import { CatalogRepository } from './modules/catalog/catalog.repository'
import { BatchService } from './modules/batches/batch.service'
import { SolverClient } from './integrations/scheduler-ai/client'
import { Database } from './database/mongo'
import { toCsv } from './modules/exports/csv-writer'

const Id = () => Param('id', new StrictPipe(code))
const Uid = () => Param('id', new StrictPipe(objectId))
const RoomId = () => Param('roomId', new StrictPipe(code))
@Controller('semesters')
export class SemestersController {
  constructor(private readonly repo: CatalogRepository) {}
  @Get() all() {
    return this.repo.all()
  }
  @Post() create(@Body(new StrictPipe(semesterInput)) body: z.infer<typeof semesterInput>) {
    return this.repo.create(body)
  }
  @Get(':id') one(@Id() id: string) {
    return this.repo.semester(id)
  }
  @Editing() @Patch(':id') edit(
    @Id() id: string,
    @Body(new StrictPipe(editSemester)) body: z.infer<typeof editSemester>,
  ) {
    return this.repo.update(id, body)
  }
  @Editing() @Delete(':id') @HttpCode(204) remove(@Id() id: string) {
    return this.repo.remove(id)
  }
  @Get(':id/rooms') rooms(@Id() id: string) {
    return this.repo.getRooms(id)
  }
  @Editing() @Post(':id/rooms') addRoom(@Id() id: string, @Body(new StrictPipe(roomInput)) body: Room) {
    return this.repo.changeRoom(id, undefined, body)
  }
  @Editing() @Patch(':id/rooms/:roomId') editRoom(
    @Id() id: string,
    @RoomId() roomId: string,
    @Body(new StrictPipe(editRoom)) body: z.infer<typeof editRoom>,
  ) {
    return this.repo.changeRoom(id, roomId, body)
  }
  @Editing() @Delete(':id/rooms/:roomId') @HttpCode(204) removeRoom(
    @Id() id: string,
    @RoomId() roomId: string,
  ) {
    return this.repo.changeRoom(id, roomId)
  }
  @Get(':id/courses') courses(@Id() id: string) {
    return this.repo.getCatalog(id)
  }
  @Editing()
  @Post(':id/enrollments/import')
  @HttpCode(200)
  submit(@Id() id: string, @Body(new StrictPipe(catalogInput)) body: Catalog) {
    return this.repo.import(id, body)
  }
}
@Controller('schedule-batches')
export class BatchesController {
  constructor(private readonly service: BatchService) {}
  @Post()
  @HttpCode(202)
  async start(
    @Body(new StrictPipe(batchInput)) body: Config,
    @Headers('idempotency-key') key: string,
    @Res({ passthrough: true }) response: Response,
  ) {
    const ack = await this.service.start(body, key)
    response.setHeader('Location', '/api/v1/schedule-batches/' + ack.batchId)
    return ack
  }
  @Get() list(@Query(new StrictPipe(historyQuery)) q: z.infer<typeof historyQuery>) {
    return this.service.list(q)
  }
  @Get(':id') progress(@Uid() id: string) {
    return this.service.summary(id)
  }
  @Put(':id/cancellation') cancel(@Uid() id: string) {
    return this.service.cancel(id)
  }
  @Delete(':id') @HttpCode(204) remove(@Uid() id: string) {
    return this.service.remove(id)
  }
}
@Controller()
export class ResultsController {
  constructor(
    private readonly service: BatchService,
    private solver: SolverClient,
    private store: Database,
  ) {}
  @Get('solver-runs/:id') detail(@Uid() id: string) {
    return this.service.run(id)
  }
  @Get('solver-runs/:id/neighbors') neighbors(
    @Uid() id: string,
    @Query(new StrictPipe(neighborQuery)) query: z.infer<typeof neighborQuery>,
  ) {
    return this.service.neighbors(id, query.courseId)
  }
  @Get('exports/runs/:id')
  async export(
    @Uid() id: string,
    @Query(new StrictPipe(groupQuery)) query: z.infer<typeof groupQuery>,
    @Res() response: Response,
  ) {
    const { b, r, s } = await this.service.details(id)
    if (b.status !== 'COMPLETED' || r.status !== 'SUCCEEDED')
      problem(409, 'EXPORT_NOT_READY', 'Chỉ xuất lịch khi đợt hoàn tất và lượt thành công.')
    const text = toCsv(s, r, query.groupBy)
    response.setHeader(
      'Content-Disposition',
      'attachment; filename="schedule-by-' + query.groupBy + '.csv"',
    )
    response.type('text/csv; charset=utf-8').send(text)
  }
  @Get('models/status') model() {
    return this.solver.status()
  }
  @Get('health') async health() {
    await this.store.db.command({ ping: 1 })
    const model = await this.solver.status().catch(() => null)
    return { ok: true, database: true, solver: !!model, model }
  }
}
