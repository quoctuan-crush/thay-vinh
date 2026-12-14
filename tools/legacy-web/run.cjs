// Portable local launcher. Never reconfigures an existing external MongoDB.
const { spawn, spawnSync } = require('node:child_process')
const fs = require('node:fs')
const path = require('node:path')
const net = require('node:net')
const { randomUUID } = require('node:crypto')
const root = path.resolve(__dirname, '../..')
process.chdir(root)
const bin = process.platform === 'win32'
const env = { ...process.env }
const children = []
const sleep = (ms) => new Promise((resolve) => setTimeout(resolve, ms))
const apiPort = Number(env.API_PORT || 3000)
const solverPort = Number(env.SOLVER_PORT || 8000)
const dbPort = Number(env.MONGO_PORT || 27183)
const mongoHost = '127.0.0.1:' + dbPort
const state = path.resolve(env.EXAM_DATA || '.runtime')
const python =
  env.PYTHON ||
  (fs.existsSync('.venv/' + (bin ? 'Scripts/python.exe' : 'bin/python'))
    ? path.resolve('.venv/' + (bin ? 'Scripts/python.exe' : 'bin/python'))
    : 'python')
const machine =
  env.MONGOD_PATH ||
  ['9.0', '8.2', '8.0', '7.0']
    .map((v) => 'C:\\Program Files\\MongoDB\\Server\\' + v + '\\bin\\mongod.exe')
    .find((p) => bin && fs.existsSync(p)) ||
  'mongod'
env.MONGODB_URI =
  env.MONGODB_URI || 'mongodb://' + mongoHost + '/exam_timetabling?replicaSet=examrs&directConnection=true'
env.INTERNAL_TOKEN = env.INTERNAL_TOKEN || randomUUID()
env.SCHEDULER_AI_INTERNAL_URL = env.SCHEDULER_AI_INTERNAL_URL || 'http://127.0.0.1:' + solverPort
env.SOLVER_PORT = String(solverPort)
env.PYTHONDONTWRITEBYTECODE = '1'
let ending = false
const file = path.join(state, 'session.json')
let localMongo
async function stop(code = 0) {
  if (ending) return
  ending = true
  for (const p of [...children].reverse()) if (p !== localMongo && p.exitCode === null) p.kill('SIGTERM')
  // MongoDB on Windows needs an explicit shutdown to flush its journal.
  if (localMongo && localMongo.exitCode === null && localMongo.pid) {
    if (bin) {
      const { mongo } = require(path.join(root, 'apps/api/node_modules/mongoose'))
      const client = new mongo.MongoClient('mongodb://' + mongoHost + '/?directConnection=true', {
        serverSelectionTimeoutMS: 1200,
        socketTimeoutMS: 8000,
      })
      try {
        const admin = client.db('admin')
        const status = await admin.command({ serverStatus: 1 })
        if (status.pid === localMongo.pid) await admin.command({ shutdown: 1, force: true, timeoutSecs: 2 })
      } catch {
        /* A successful shutdown closes the connection. */
      } finally {
        await client.close()
      }
      for (let i = 0; i < 60 && localMongo.exitCode === null; i++) await sleep(150)
    }
    if (localMongo.exitCode === null) localMongo.kill('SIGTERM')
  }
  try {
    if (JSON.parse(fs.readFileSync(file)).pid === process.pid) fs.unlinkSync(file)
  } catch {}
  process.exitCode = code
}
function run(program, args) {
  const child = spawn(program, args, { cwd: root, stdio: 'inherit', env, windowsHide: true })
  children.push(child)
  child.once('error', (e) => {
    console.error(e.message)
    stop(1)
  })
  child.once('exit', (code) => {
    if (!ending) {
      console.error(program + ' đã dừng (' + code + ').')
      stop(1)
    }
  })
  return child
}
async function retry(label, fn, ms = 45000) {
  const deadline = Date.now() + ms
  while (!ending) {
    try {
      if (await fn()) return
    } catch (e) {
      if (Date.now() > deadline) throw e
    }
    if (Date.now() > deadline) break
    await sleep(450)
  }
  throw Error('Không khởi động được ' + label)
}
async function idle(port) {
  const srv = net.createServer()
  await new Promise((resolve, reject) => {
    srv.once('error', () =>
      reject(Error('Cổng ' + port + ' đang bận. Hãy dừng bản cũ hoặc chọn cổng khác.')),
    )
    srv.listen(port, '127.0.0.1', () => srv.close(resolve))
  })
}
async function localDatabase() {
  await idle(dbPort)
  const dbdir = path.join(state, 'mongo-' + dbPort)
  fs.mkdirSync(dbdir, { recursive: true })
  localMongo = run(machine, [
    '--dbpath',
    dbdir,
    '--replSet',
    'examrs',
    '--port',
    String(dbPort),
    '--bind_ip',
    '127.0.0.1',
    '--oplogSize',
    '128',
    '--wiredTigerCacheSizeGB',
    '0.25',
    '--logpath',
    path.join(state, 'mongo-' + dbPort + '.log'),
    '--logappend',
  ])
  const { mongo } = require(path.join(root, 'apps/api/node_modules/mongoose'))
  await retry('MongoDB', async () => {
    const conn = new mongo.MongoClient('mongodb://' + mongoHost + '/?directConnection=true', {
      serverSelectionTimeoutMS: 1000,
    })
    try {
      await conn.connect()
      const admin = conn.db('admin')
      const h = await admin.command({ hello: 1 })
      if (h.isreplicaset && !h.setName) {
        await admin.command({
          replSetInitiate: { _id: 'examrs', members: [{ _id: 0, host: 'localhost:' + dbPort }] },
        })
        return false
      }
      return h.setName === 'examrs' && h.isWritablePrimary
    } finally {
      await conn.close()
    }
  })
}
function npm(cwd, ...args) {
  const p = spawnSync(bin ? 'npm.cmd' : 'npm', args, {
    cwd,
    stdio: 'inherit',
    shell: bin,
    windowsHide: true,
    env,
  })
  if (p.status !== 0) throw Error('Lỗi npm trong ' + cwd + '. Kiểm tra Node.js và npm.')
}
async function main() {
  if (process.argv.includes('--stop')) {
    if (!fs.existsSync(file)) {
      console.log('Không có phiên cục bộ.')
      return
    }
    const info = JSON.parse(fs.readFileSync(file))
    fs.writeFileSync(path.join(state, 'stop-' + info.token), 'stop')
    return
  }
  await idle(apiPort)
  if (!process.env.SCHEDULER_AI_INTERNAL_URL) await idle(solverPort)
  if (!process.env.SCHEDULER_AI_INTERNAL_URL) {
    const p = spawnSync(python, ['-B', '-c', 'import fastapi,uvicorn,numpy,pydantic'], {
      env,
      windowsHide: true,
    })
    if (p.status !== 0) throw Error('Cần Python với FastAPI, uvicorn, numpy và pydantic. Xem README.md.')
  }
  for (const app of ['apps/api', 'apps/web']) {
    if (!fs.existsSync(app + '/node_modules/.package-lock.json')) npm(app, 'ci', '--no-audit', '--no-fund')
    if (
      !fs.existsSync(app + (app === 'apps/api' ? '/dist/main.js' : '/dist/index.html')) ||
      process.argv.includes('--build')
    )
      npm(app, 'run', 'build')
  }
  fs.mkdirSync(state, { recursive: true })
  if (!process.env.MONGODB_URI) await localDatabase()
  if (ending) return
  if (!process.env.SCHEDULER_AI_INTERNAL_URL) run(python, ['-B', 'apps/scheduler-ai/run.py'])
  await retry(
    'dịch vụ xếp lịch',
    async () =>
      (await fetch(env.SCHEDULER_AI_INTERNAL_URL + '/health', { signal: AbortSignal.timeout(2000) })).ok,
  )
  if (ending) return
  run(process.execPath, ['apps/api/dist/main.js'])
  await retry(
    'API',
    async () =>
      (
        await (
          await fetch('http://127.0.0.1:' + apiPort + '/api/v1/health', {
            signal: AbortSignal.timeout(3000),
          })
        ).json()
      ).data?.solver === true,
  )
  console.log('ExamDesk đang chạy tại http://127.0.0.1:' + apiPort + ' · Ctrl+C để dừng.')
  const token = randomUUID()
  fs.writeFileSync(file, JSON.stringify({ pid: process.pid, token, apiPort }))
  const timer = setInterval(() => {
    const flag = path.join(state, 'stop-' + token)
    if (fs.existsSync(flag)) {
      fs.unlinkSync(flag)
      stop()
    }
    if (ending) clearInterval(timer)
  }, 800)
}
process.on('SIGINT', () => stop())
process.on('SIGTERM', () => stop())
main().catch((err) => {
  console.error(err.message)
  stop(1)
})
