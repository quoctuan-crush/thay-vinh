// Creates its own temporary database on the local test replica set only.
const assert = require('node:assert/strict')
const { randomUUID } = require('node:crypto')
const { Database, makeId } = require('../../apps/api/dist/database/mongo')
const { Worker } = require('../../apps/api/dist/jobs/batch-worker')
const dbName = 'examdesk_test_' + randomUUID().replaceAll('-', '')
const port = Number(process.env.MONGO_PORT || 27183)
assert.ok(Number.isInteger(port) && port > 0 && port < 65536)
process.env.MONGODB_URI =
  'mongodb://127.0.0.1:' + port + '/' + dbName + '?replicaSet=examrs&directConnection=true'
process.env.SEED_DEMO = '1'
const store = new Database()
const worker = new Worker(store, null)
const semesterId = 'HK01'
async function start() {
  const id = makeId()
  const run = { _id: makeId(), batchId: id, algorithm: 'WP', seed: 1, status: 'PENDING' }
  await store.semesters.updateOne({ semesterId, activeBatchId: null }, { $set: { activeBatchId: id } })
  await store.batches.insertOne({
    _id: id,
    semesterId,
    key: id,
    status: 'RUNNING',
    runsTotal: 1,
    runsFinished: 0,
    succeeded: 0,
    revision: 0,
  })
  await store.runs.insertOne(run)
  const claims = (await Promise.all([worker.claim(run), worker.claim(run)])).filter(Boolean)
  assert.equal(claims.length, 1)
  return claims[0].run
}
async function check(r, runState, batchState) {
  const task = await store.runs.findOne({ _id: r._id })
  const batch = await store.batches.findOne({ _id: r.batchId })
  assert.equal(task.status, runState)
  assert.equal(task.attemptToken, undefined)
  assert.equal(batch.status, batchState)
  assert.equal(batch.runsFinished, 1)
  assert.equal(batch.succeeded, Number(runState === 'SUCCEEDED'))
  assert.equal((await store.semesters.findOne({ semesterId })).activeBatchId, null)
}
async function main() {
  await store.onModuleInit()
  const win = (r) => worker.finish(r, { status: 'SUCCEEDED' }, false)
  const expired = await start()
  assert.equal(await worker.extend(expired), true)
  await win({ ...expired, attemptToken: 'wrong' })
  await store.runs.updateOne({ _id: expired._id }, { $set: { leaseExpiresAt: new Date(0) } })
  assert.equal(await worker.extend(expired), false)
  await win(expired)
  assert.equal((await store.runs.findOne({ _id: expired._id })).status, 'RUNNING')
  await Promise.all([worker.reconcile(), worker.reconcile()])
  await win(expired)
  await check(expired, 'INTERRUPTED', 'FAILED')
  const cancelled = await start()
  await store.batches.updateOne({ _id: cancelled.batchId }, { $set: { status: 'CANCEL_REQUESTED' } })
  await Promise.all([worker.reconcile(), win(cancelled)])
  await check(cancelled, 'CANCELLED', 'CANCELLED')
  const ok = await start()
  await Promise.all([win(ok), win(ok)])
  await check(ok, 'SUCCEEDED', 'COMPLETED')
  console.log('PASS · tranh chấp, hết hạn, hủy, kết quả đến muộn và mở khóa')
}
main()
  .finally(async () => {
    try {
      if (store.conn.db?.databaseName === dbName) await store.db.dropDatabase()
    } finally {
      await store.onModuleDestroy()
    }
  })
  .catch((err) => {
    console.error(err)
    process.exitCode = 1
  })
