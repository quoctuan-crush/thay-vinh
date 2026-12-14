import { Injectable, OnModuleDestroy, OnModuleInit } from '@nestjs/common'
import { createConnection, mongo } from 'mongoose'
import type { Semester, Course, Room, Enrollment, Batch, Run, Snapshot } from '../domain'
import { createHash } from 'node:crypto'
export type Session = mongo.ClientSession
export const hash = (data: unknown) => createHash('sha256').update(JSON.stringify(data)).digest('hex')
export const makeId = () => new mongo.ObjectId().toHexString()
export const defaultURI =
  'mongodb://127.0.0.1:27183/exam_timetabling?replicaSet=examrs&directConnection=true'
type Child<T> = T & { semesterId: string }
@Injectable()
export class Database implements OnModuleInit, OnModuleDestroy {
  readonly conn = createConnection()
  get db() {
    return this.conn.db!
  }
  get semesters() {
    return this.db.collection<Semester>('semesters')
  }
  get courses() {
    return this.db.collection<Child<Course>>('courses')
  }
  get rooms() {
    return this.db.collection<Child<Room>>('exam_rooms')
  }
  get enrollments() {
    return this.db.collection<Child<Enrollment>>('enrollments')
  }
  get batches() {
    return this.db.collection<Batch>('batches')
  }
  get runs() {
    return this.db.collection<Run>('solver_runs')
  }
  get snapshots() {
    return this.db.collection<{ _id: string; snapshot: Snapshot }>('dataset_snapshots')
  }
  get models() {
    return this.db.collection<{ _id: string; sha256: string; seenAt: Date }>('model_versions')
  }
  async onModuleInit() {
    await this.conn.openUri(process.env.MONGODB_URI || defaultURI, {
      serverSelectionTimeoutMS: 5000,
      bufferCommands: false,
      maxPoolSize: 24,
    })
    const hello = await this.db.admin().command({ hello: 1 })
    if (!hello.setName) throw Error('Cần MongoDB replica set để có giao dịch. Hãy khởi động bằng tools/legacy-web/run.cjs.')
    await Promise.all([
      this.semesters.createIndex({ semesterId: 1 }, { unique: true }),
      this.courses.createIndex({ semesterId: 1, courseId: 1 }, { unique: true }),
      this.rooms.createIndex({ semesterId: 1, roomId: 1 }, { unique: true }),
      this.enrollments.createIndex({ semesterId: 1, studentId: 1, courseId: 1 }, { unique: true }),
      this.batches.createIndex({ semesterId: 1, key: 1 }, { unique: true }),
      this.batches.createIndex({ semesterId: 1, createdAt: -1, _id: -1 }),
      this.batches.createIndex({ snapshotId: 1 }),
      this.runs.createIndex({ batchId: 1, algorithm: 1, seed: 1 }, { unique: true }),
      this.runs.createIndex({ status: 1, leaseExpiresAt: 1 }),
      this.runs.createIndex({ batchId: 1, status: 1 }),
      this.snapshots.createIndex({ 'snapshot.semesterId': 1 }),
      this.models.createIndex({ sha256: 1 }),
    ])
    if (process.env.SEED_DEMO !== '0' && !(await this.semesters.findOne({}))) await this.seed()
  }
  async onModuleDestroy() {
    await this.conn.close()
  }
  async transaction<T>(fn: (s: Session) => Promise<T>) {
    const s = await this.conn.startSession()
    try {
      return await s.withTransaction(() => fn(s), {
        readConcern: { level: 'snapshot' },
        writeConcern: { w: 'majority' },
        readPreference: 'primary',
        maxCommitTimeMS: 8000,
      })
    } finally {
      await s.endSession()
    }
  }
  private async seed() {
    const semesterId = 'HK01'
    const ids = ['C1', 'C2']
    await this.transaction(async (session) => {
      if (await this.semesters.findOne({ semesterId }, { session })) return
      await this.semesters.insertOne(
        {
          semesterId,
          name: 'Học kỳ I · 2026–2027',
          slots: ids.map((slotId, i) => ({
            slotId,
            date: '2026-12-21',
            time: i ? '13:30' : '07:30',
            invigilators: 2,
            maxRooms: 1,
          })),
          invigilatorsPerRoom: 2,
          catalogVersion: 7,
          activeBatchId: null,
        },
        { session },
      )
      await this.rooms.insertMany(
        ['A101', 'A102', 'B201'].map((roomId) => ({
          roomId,
          semesterId,
          building: roomId[0],
          capacity: 50,
          availableSlotIds: ids,
          lab: roomId === 'B201',
        })),
        { session },
      )
      await this.courses.insertMany(
        ['MATH', 'WEB'].map((courseId, i) => ({
          semesterId,
          courseId,
          name: i ? 'Lập trình Web' : 'Toán',
          allowedSlotIds: ids,
          requireLab: false,
          enrolled: 3,
        })),
        { session },
      )
      await this.enrollments.insertMany(
        [1, 2, 3, 2, 4, 5].map((n, i) => ({
          studentId: 'SV0' + n,
          semesterId,
          courseId: i < 3 ? 'MATH' : 'WEB',
        })),
        { session },
      )
    })
  }
}
