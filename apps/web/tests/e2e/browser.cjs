// Use an isolated test database. Each run creates one uniquely named semester.
const { chromium } = require(process.env.PLAYWRIGHT_PATH || 'playwright')
const { readFile } = require('node:fs/promises')
const assert = require('node:assert/strict')
const { randomUUID } = require('node:crypto')
const { existsSync } = require('node:fs')
const host = process.env.WEB_URL || 'http://127.0.0.1:3000'
const chrome = 'C:/Program Files/Google/Chrome/Application/chrome.exe'
const semesterId = 'UITEST-' + randomUUID().slice(0, 8)
async function e2e() {
  const browser = await chromium.launch({
    headless: true,
    executablePath: process.env.CHROME_PATH || (existsSync(chrome) ? chrome : undefined),
  })
  const page = await browser.newPage({ viewport: { width: 1280, height: 800 }, reducedMotion: 'reduce' })
  const errors = []
  page.setDefaultTimeout(8000)
  page.on('pageerror', (e) => errors.push(e.message))
  page.on('response', (r) => {
    if (r.status() >= 400) console.log('HTTP', r.status(), r.url())
  })
  const click = (name) => page.getByRole('button', { name, exact: true }).first().click()
  const check = async (label) => {
    assert.equal(
      await page.evaluate(() => document.documentElement.scrollWidth > innerWidth),
      false,
      label + ' overflow',
    )
    assert.deepEqual(errors, [])
    assert.equal(await page.getByRole('alert').count(), 0, label + ' alert')
    console.log('PASS', label)
  }
  try {
    await page.goto(host)
    await page.getByRole('combobox', { name: 'Học kỳ' }).waitFor()
    await click('+ Học kỳ mới')
    await page.locator('input[name="semesterId"]').fill(semesterId)
    await page.locator('input[name="name"]').fill('Kiểm thử ' + semesterId)
    await click('Lưu học kỳ')
    await page.getByRole('heading', { name: 'Kiểm thử ' + semesterId }).waitFor()
    await click('Thêm phòng')
    await page.locator('input[name="roomId"]').fill('A101')
    await click('Lưu phòng')
    await page.getByRole('button', { name: 'Sửa A101' }).waitFor()
    await check('semester + room')
    await click('Xếp lịch')
    await click('Tải tệp DIMACS / CSV')
    const input = page.locator('#catalog-import input[type=file]')
    const upload = (raw) =>
      input.setInputFiles({ name: 'demo.csv', mimeType: 'text/csv', buffer: Buffer.from(raw) })
    await upload('ma_sv,ma_mon,ten_mon\nS1,M1,Toán\nS1,M1,Toán')
    await click('Xem trước dữ liệu')
    await page.getByRole('alert').filter({ hasText: 'Trùng đăng ký' }).waitFor()
    await upload('ma_sv,ma_mon,ten_mon\nS1,M1,Toán\nS2,M1,Toán\nS2,M2,Lập trình Web\nS3,M2,Lập trình Web')
    await click('Xem trước dữ liệu')
    await page.locator('#catalog-import').getByText('2 môn · 4 lượt đăng ký').waitFor()
    await click('Lưu và tiếp tục')
    await page.getByRole('button', { name: 'Tiếp tục chọn thuật toán' }).waitFor()
    await check('registration validation + import')
    await click('Tiếp tục chọn thuật toán')
    const post = page.waitForResponse(
      (r) => r.request().method() === 'POST' && r.url().endsWith('/schedule-batches'),
    )
    await click('Bắt đầu xếp lịch')
    const ack = await post
    assert.equal(ack.status(), 202)
    assert.equal(ack.request().postDataJSON().semesterId, semesterId)
    assert.match(ack.request().headers()['idempotency-key'], /^[0-9a-f-]{36}$/)
    const batch = (await ack.json()).data.batchId
    assert.ok(ack.headers().location.endsWith('/' + batch))
    await page.locator('.run-row .open-run').first().click({ timeout: 65000 })
    await page.locator('.exam-table button.line').first().waitFor()
    assert.equal(await page.locator('.exam-table button.line').count(), 2)
    await check('poll + select result')
    await click('Theo ca')
    assert.equal(await page.locator('.calendar-subject').count(), 2)
    await check('calendar')
    await click('Danh sách')
    for (const group of ['room', 'course']) {
      const dl = page.waitForEvent('download')
      await page.locator('.export-' + group).click()
      const file = await dl
      assert.equal(file.suggestedFilename(), 'schedule-by-' + group + '.csv')
      const text = await readFile(await file.path(), 'utf8')
      assert.equal(text.trim().split('\n').length, 3)
      for (const token of ['M1', 'M2', 'A101']) assert.ok(text.includes(token))
    }
    await check('download room and course CSV')
    await page.locator('.exam-table button.line').first().click()
    await page.getByText('1 SV', { exact: true }).waitFor()
    await page.keyboard.press('Escape')
    await check('conflict details')
    for (const width of [1280, 375]) {
      await page.setViewportSize({ width, height: 740 })
      for (const label of ['Tổng quan', 'Phòng thi', 'Thống kê', 'Lịch sử', 'Danh mục', 'Lịch thi']) {
        await click(label)
        await check(width + ' ' + label)
      }
    }
    await page.reload()
    await page.locator('.metric').first().waitFor()
    assert.equal(await page.getByRole('combobox', { name: 'Học kỳ' }).inputValue(), semesterId)
    await check('reload')
    await click('Xếp lịch')
    await click('Dùng danh mục đã lưu')
    await click('Tiếp tục chọn thuật toán')
    await page.getByPlaceholder('17, 31').fill(Array.from({ length: 100 }, (_, i) => i).join(','))
    await click('Bắt đầu xếp lịch')
    page.once('dialog', (d) => d.accept())
    await click('Hủy đợt')
    await page.getByRole('heading', { name: 'Đã hủy · 200/200 lượt' }).waitFor({ timeout: 15000 })
    await check('cancel active batch')
  } catch (e) {
    console.error('Test semester', semesterId, errors, (await page.locator('body').innerText()).slice(-750))
    throw e
  } finally {
    await browser.close()
  }
}
e2e().catch((e) => {
  console.error(e)
  process.exitCode = 1
})
