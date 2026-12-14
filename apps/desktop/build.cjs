// Windows x64. Uses the C# compiler included with .NET Framework.
const fs = require('node:fs')
const path = require('node:path')
const crypto = require('node:crypto')
const { spawnSync, spawn } = require('node:child_process')
const root = path.resolve(__dirname, '../..')
const tmp = path.join(root, '.runtime', 'winbuild')
const sdk = path.join(tmp, 'sdk')
const output = path.join(root, '.runtime', 'desktop')
const exe = path.join(output, 'ExamDesk.exe')
const version = '1.0.2903.40'
const archiveHash = 'EF128016DD1E51C59178C827ED5B8AA3322C57AFA8675D930F8109505542AD74'
const versionFile = path.join(output, 'build.json')
const inputs = ['Program.cs', 'MainWindow.cs', 'LocalServer.cs', 'app.manifest', 'build.cjs']
const dlls = ['Microsoft.Web.WebView2.Core.dll', 'Microsoft.Web.WebView2.WinForms.dll']
const src = (name) => path.join(__dirname, name)
const dest = (name) => path.join(output, name)
function invoke(command, args, cwd = root) {
  const { status, error } = spawnSync(command, args, { cwd, stdio: 'inherit', windowsHide: true })
  if (error) throw error
  if (status !== 0) throw Error('Lệnh ' + command + ' không hoàn tất. Kiểm tra thông báo phía trên.')
}
function hash(file) {
  return crypto.createHash('sha256').update(fs.readFileSync(file)).digest('hex').toUpperCase()
}
function prepare() {
  const zip = path.join(tmp, 'wv.zip')
  fs.mkdirSync(tmp, { recursive: true })
  if (!fs.existsSync(zip) || hash(zip) !== archiveHash) {
    console.log('Đang tải thư viện WebView2 của Microsoft…')
    invoke('curl.exe', [
      '--proto',
      '=https',
      '--proto-redir',
      '=https',
      '-fsSL',
      '--retry',
      '2',
      '--max-time',
      '120',
      '-o',
      zip,
      'https://api.nuget.org/v3-flatcontainer/microsoft.web.webview2/' +
        version +
        '/microsoft.web.webview2.' +
        version +
        '.nupkg',
    ])
  }
  if (hash(zip) !== archiveHash) throw Error('Gói WebView2 không khớp mã SHA-256.')
  // Extract only the assets we use. Windows PowerShell and PowerShell 7 ship
  // different Expand-Archive modules on some Windows build hosts.
  fs.mkdirSync(sdk, { recursive: true })
  invoke(path.join(process.env.WINDIR, 'System32', 'tar.exe'), [
    '-xf',
    zip,
    '-C',
    sdk,
    ...dlls.map((dll) => 'lib/net462/' + dll),
    'runtimes/win-x64/native/WebView2Loader.dll',
    'LICENSE.txt',
    'NOTICE.txt',
  ])
  for (const dll of dlls) fs.copyFileSync(path.join(sdk, 'lib', 'net462', dll), dest(dll))
  fs.copyFileSync(
    path.join(sdk, 'runtimes', 'win-x64', 'native', 'WebView2Loader.dll'),
    dest('WebView2Loader.dll'),
  )
  for (const doc of ['LICENSE.txt', 'NOTICE.txt'])
    fs.copyFileSync(path.join(sdk, doc), dest('WebView2-' + doc))
}
function build(test = false) {
  const compiler = path.join(process.env.WINDIR, 'Microsoft.NET', 'Framework64', 'v4.0.30319', 'csc.exe')
  if (!fs.existsSync(compiler)) throw Error('Cần .NET Framework trên Windows x64.')
  fs.mkdirSync(output, { recursive: true })
  const fingerprint = inputs.map((file) => hash(src(file))).join('')
  const fresh =
    fs.existsSync(versionFile) &&
    JSON.parse(fs.readFileSync(versionFile, 'utf8')).hash === fingerprint &&
    [exe, ...dlls.map(dest), dest('WebView2Loader.dll')].every((name) => fs.existsSync(name))
  if (!fresh || process.argv.includes('--build')) {
    console.log('Đang biên dịch ExamDesk cho Windows…')
    prepare()
    compile(compiler, exe, 'winexe', inputs.filter((f) => f.endsWith('.cs')).map(src))
    fs.writeFileSync(versionFile, JSON.stringify({ hash: fingerprint }))
  }
  if (test) {
    const target = dest('DesktopSmoke.exe')
    compile(
      compiler,
      target,
      'exe',
      [
        ...inputs.filter((f) => f.endsWith('.cs')).map(src),
        path.join(root, 'tests', 'desktop', 'Smoke.cs'),
      ],
      '/main:ExamDesk.Smoke',
    )
    invoke(target, [])
  }
}
function compile(csc, out, kind, paths, entry) {
  invoke(csc, [
    '/nologo',
    '/codepage:65001',
    '/utf8output',
    '/optimize+',
    '/platform:x64',
    '/target:' + kind,
    '/win32manifest:' + src('app.manifest'),
    '/out:' + out,
    ...[
      'System.dll',
      'System.Core.dll',
      'System.Drawing.dll',
      'System.Net.Http.dll',
      'System.Windows.Forms.dll',
      'System.Web.Extensions.dll',
      ...dlls.map(dest),
    ].map((n) => '/reference:' + n),
    ...(entry ? [entry] : []),
    ...paths,
  ])
}
try {
  if (process.platform !== 'win32') throw Error('Dùng node tools/legacy-web/run.cjs cho bản web trên máy này.')
  if (process.argv.includes('--prepare')) {
    fs.mkdirSync(output, { recursive: true })
    prepare()
    process.exit(0)
  }
  const test = process.argv.includes('--test')
  build(test)
  if (!test && !process.argv.includes('--build')) {
    const app = spawn(exe, [], { cwd: root, detached: true, stdio: 'ignore' })
    app.once('error', (e) => {
      console.error(e.message)
      process.exitCode = 1
    })
    app.unref()
  }
} catch (e) {
  console.error(e.message)
  process.exitCode = 1
}
