// Use an isolated test database. Independent profiles share only the HTTP API.
const { chromium } = require(process.env.PLAYWRIGHT_PATH || 'playwright')
const { existsSync } = require('node:fs')
const { randomUUID } = require('node:crypto')
const assert = require('node:assert/strict')
const host = process.env.WEB_URL || 'http://127.0.0.1:3000'
const chrome = 'C:/Program Files/Google/Chrome/Application/chrome.exe'
const semesterId = 'SYNC-' + randomUUID().slice(0, 8)
const click = (page, name) => page.getByRole('button', { name, exact: true }).first().click()
const term = (page) => page.getByRole('combobox', { name: 'Học kỳ' })
const cancelled = (page) => page.getByRole('heading', { name: /Đã hủy.*200\s*\/\s*200/ })

async function prepare(page) {
  await page.goto(host)
  await term(page).waitFor()
  await click(page, '+ Học kỳ mới')
  await page.locator('input[name="semesterId"]').fill(semesterId)
  await page.locator('input[name="name"]').fill('Kiểm thử ' + semesterId)
  await click(page, 'Lưu học kỳ')
  await page.getByRole('heading', { name: 'Kiểm thử ' + semesterId }).waitFor()
  await click(page, 'Thêm phòng')
  await page.locator('input[name="roomId"]').fill('A101')
  // A non-trivial snapshot allows the second client to discover the running batch
  // before the workers complete every run, including on faster machines.
  const students = 3000
  await page.locator('input[name="capacity"]').fill(String(students))
  await click(page, 'Lưu phòng')
  await page.getByRole('button', { name: 'Sửa A101' }).waitFor()
  const rows = ['ma_sv,ma_mon,ten_mon']
  for (let i = 1; i <= students; i++) rows.push('S' + i + ',M1,Toán', 'S' + i + ',M2,Lập trình Web')
  await click(page, 'Xếp lịch')
  await click(page, 'Tải tệp DIMACS / CSV')
  await page.locator('#catalog-import input[type=file]').setInputFiles({
    name: 'parallel.csv',
    mimeType: 'text/csv',
    buffer: Buffer.from(rows.join('\n')),
  })
  await click(page, 'Xem trước dữ liệu')
  await page
    .locator('#catalog-import')
    .getByText(/2 môn.*lượt đăng ký/)
    .waitFor()
  await click(page, 'Lưu và tiếp tục')
  await page.getByRole('button', { name: 'Tiếp tục chọn thuật toán' }).waitFor()
  await click(page, 'Về tổng quan')
  assert.equal(await term(page).inputValue(), semesterId)
}

async function start(page, total) {
  await click(page, 'Xếp lịch')
  await click(page, 'Dùng danh mục đã lưu')
  await click(page, 'Tiếp tục chọn thuật toán')
  if (total === 200) {
    const seed = page.getByPlaceholder('17, 31')
    await seed.fill(Array.from({ length: 100 }, (_, i) => i).join(','))
  }
  const response = page.waitForResponse(
    (r) => r.request().method() === 'POST' && r.url().endsWith('/schedule-batches'),
  )
  await click(page, 'Bắt đầu xếp lịch')
  const ack = await response
  assert.equal(ack.status(), 202)
  assert.equal(ack.request().postDataJSON().semesterId, semesterId)
  const { data } = await ack.json()
  assert.equal(data.runsTotal, total)
  return data.batchId
}

async function parallel() {
  const browser = await chromium.launch({
    headless: true,
    executablePath: process.env.CHROME_PATH || (existsSync(chrome) ? chrome : undefined),
  })
  const pages = []
  const errors = []
  try {
    for (const label of ['A', 'B']) {
      const profile = await browser.newContext({
        viewport: { width: 1280, height: 800 },
        reducedMotion: 'reduce',
      })
      const page = await profile.newPage()
      page.setDefaultTimeout(15000)
      page.on('pageerror', (error) => errors.push(label + ' ' + error.message))
      pages.push(page)
    }
    const [a, b] = pages
    await prepare(a)
    await b.goto(host)
    await term(b).selectOption({ value: semesterId })
    await click(b, 'Lịch sử')
    await b
      .getByText(/chưa có đợt/i)
      .first()
      .waitFor()
    assert.equal(await term(b).inputValue(), semesterId)
    console.log('PASS two independent profiles · ' + semesterId)

    const first = await start(a, 200)
    const track = b.locator('.term-controls .track').first()
    await track.waitFor({ timeout: 15000 })
    await track.click()
    b.once('dialog', (dialog) => dialog.accept())
    const stopped = b.waitForResponse(
      (r) =>
        r.request().method() === 'PUT' && r.url().endsWith('/schedule-batches/' + first + '/cancellation'),
    )
    await click(b, 'Hủy đợt')
    assert.equal((await stopped).status(), 200)
    await Promise.all([cancelled(a).waitFor(), cancelled(b).waitFor()])
    console.log('PASS B discovered and cancelled A’s batch · ' + first)

    // Keep B on history before submitting a fast batch. No reload or navigation
    // on B is allowed between A’s POST and observation of the completed row.
    await click(b, 'Lịch sử')
    await b.getByText(first, { exact: true }).waitFor()
    const next = await start(a, 4)
    assert.notEqual(first, next)
    await a.getByRole('heading', { name: /Hoàn tất.*4\s*\/\s*4/ }).waitFor({ timeout: 60000 })
    await b
      .locator('.run-row')
      .filter({ hasText: next })
      .filter({ hasText: /Hoàn tất/ })
      .waitFor()
    assert.deepEqual(errors, [])
    console.log('PASS B received the next completed batch in history · ' + next)
  } catch (error) {
    console.error('Test semester', semesterId, errors)
    for (const page of pages) {
      console.error(
        (
          await page
            .locator('body')
            .innerText()
            .catch(() => '')
        ).slice(0, 750),
      )
    }
    throw error
  } finally {
    await browser.close()
  }
}

parallel().catch((error) => {
  console.error(error)
  process.exitCode = 1
})
