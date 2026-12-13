import 'reflect-metadata'
import { NestFactory } from '@nestjs/core'
import { Module } from '@nestjs/common'
import type { NestExpressApplication } from '@nestjs/platform-express'
import { join, resolve } from 'node:path'
import { existsSync } from 'node:fs'
import express, { Request, Response, NextFunction } from 'express'
import {
  requestContext,
  SemesterGuard,
  EnvelopeInterceptor,
  ApiExceptionFilter,
  respondError,
} from './common/http'
import { SemestersController, BatchesController, ResultsController } from './controllers'
import { Database } from './database/mongo'
import { CatalogRepository } from './modules/catalog/catalog.repository'
import { SolverClient } from './integrations/scheduler-ai/client'
import { BatchService } from './modules/batches/batch.service'
import { Worker } from './jobs/batch-worker'
import { SwaggerModule } from '@nestjs/swagger'
import { contract } from './openapi'

@Module({
  controllers: [SemestersController, BatchesController, ResultsController],
  providers: [Database, CatalogRepository, SolverClient, BatchService, Worker, SemesterGuard],
})
class ApiModule {}
async function main() {
  const app = await NestFactory.create<NestExpressApplication>(ApiModule, {
    bodyParser: false,
    logger: ['error', 'warn'],
  })
  app.enableShutdownHooks()
  app.setGlobalPrefix('api/v1')
  app.disable('x-powered-by')
  app.use('/api/v1', requestContext, express.json({ limit: '16mb', strict: true }))
  app.use('/api/v1', (e: Error, _req: Request, res: Response, _next: NextFunction) => respondError(res, e))
  app.useGlobalGuards(app.get(SemesterGuard))
  app.useGlobalInterceptors(new EnvelopeInterceptor())
  app.useGlobalFilters(new ApiExceptionFilter())
  const web = process.env.WEB_DIR || resolve(__dirname, '../../web/dist')
  if (existsSync(join(web, 'index.html'))) app.useStaticAssets(web, { index: 'index.html', maxAge: 0 })
  SwaggerModule.setup('docs', app, contract(), { jsonDocumentUrl: 'api/openapi.json' })
  await app.listen(Number(process.env.API_PORT || 3000), process.env.API_HOST || '127.0.0.1')
  console.log('ExamDesk API ready')
}
main().catch((e) => {
  console.error(e.message)
  process.exit(1)
})
