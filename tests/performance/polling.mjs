// Read-only check of the progress endpoint for a batch created by the test suite.
import { strict as assert } from 'node:assert'
import { performance } from 'node:perf_hooks'
const api = (process.env.API_BASE_URL || 'http://127.0.0.1:3000/api/v1').replace(/\/$/, '')
const base = new URL(api)
assert.ok(['127.0.0.1', 'localhost', '[::1]'].includes(base.hostname), 'Dùng máy chủ thử nghiệm cục bộ')
const semesterId = process.argv[2] || 'HK01'
const history = await (
  await fetch(api + '/schedule-batches?semesterId=' + encodeURIComponent(semesterId) + '&limit=1')
).json()
const id = history.data.items[0]?.batchId
assert.ok(id, 'Cần có ít nhất một đợt ở học kỳ này')
const timings = []
await Promise.all(
  Array.from({ length: 4 }, async () => {
    for (let i = 0; i < 10; i++) {
      const start = performance.now()
      const response = await fetch(api + '/schedule-batches/' + id, { signal: AbortSignal.timeout(10000) })
      assert.equal(response.status, 200)
      const { data } = await response.json()
      timings.push(performance.now() - start)
      assert.equal(data.batchId, id)
      assert.equal(data.runs.length, data.runsTotal)
      assert.equal(data.progress, Math.floor((data.runsFinished * 100) / data.runsTotal))
      assert.ok(data.runs.every((row) => !('schedule' in row) && !('snapshot' in row)))
    }
  }),
)
timings.sort((a, b) => a - b)
const percentile = (p) => Math.round(timings[Math.ceil(p * timings.length) - 1])
console.log(JSON.stringify({ requests: timings.length, p50Ms: percentile(0.5), p95Ms: percentile(0.95) }))
